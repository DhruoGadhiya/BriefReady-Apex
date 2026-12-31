import asyncio
import json
import time

import httpx
from config import INSTRUCTION, MODEL, gemini_key
from schemas.requests import Candidate

from providers.json_recovery import parse_json_payload


class ProviderError(Exception):
    def __init__(self, response):
        self.status_code = response.status_code
        super().__init__(response.text[:4096])


async def extract_gemini(text: str, model: str = MODEL):
    # Keep field length constraints in the local gate. Some Gemini models
    # reject JSON Schema string constraints before generation starts.
    schema = Candidate.model_json_schema()
    for field in schema["properties"].values():
        field.pop("minLength", None)
        field.pop("maxLength", None)
    started = time.monotonic()
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(50, connect=10)
            ) as client:
                response = await client.post(
                    "https://generativelanguage.googleapis.com/v1beta/interactions",
                    headers={
                        "x-goog-api-key": gemini_key(),
                        "Api-Revision": "2026-05-20",
                    },
                    json={
                        "model": model,
                        "system_instruction": INSTRUCTION,
                        "input": json.dumps(
                            {"untrusted_request": text}, ensure_ascii=False
                        ),
                        "store": False,
                        "generation_config": {
                            "thinking_level": "minimal"
                            if model == "gemini-3.5-flash-lite"
                            else "low"
                        },
                        "response_format": {
                            "type": "text",
                            "mime_type": "application/json",
                            "schema": {"type": "array", "items": schema},
                        },
                    },
                )
                if not response.is_success:
                    raise ProviderError(response)
                result = response.json()
                if result.get("status") != "completed":
                    raise ValueError("Incomplete response")
                payload = "".join(
                    part["text"]
                    for step in result.get("steps", [])
                    if step.get("type") == "model_output"
                    for part in step.get("content", [])
                    if part.get("type") == "text"
                ).strip()
                return parse_json_payload(payload)
        except ProviderError as exc:
            if (
                attempt == 0
                and exc.status_code in (502, 503)
                and time.monotonic() - started < 15
            ):
                await asyncio.sleep(1.0)
                continue
            raise
        except httpx.TransportError:
            if attempt == 0 and time.monotonic() - started < 15:
                await asyncio.sleep(1.0)
                continue
            raise

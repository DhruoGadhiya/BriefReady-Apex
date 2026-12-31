import json

import httpx
from config import GROQ_MODEL, INSTRUCTION, groq_key
from providers.gemini import ProviderError
from providers.json_recovery import parse_json_payload


async def extract_groq(text: str, model: str = GROQ_MODEL):
    prompt = (
        INSTRUCTION
        + ' Return a JSON object {"records": [...]} where each record has keys '
        "category, quote, prefix, suffix, statement. category must be one of "
        "Objective, Deliverables, Features, Content, Design, Timeline, Commercial, Acceptance."
    )
    async with httpx.AsyncClient(timeout=httpx.Timeout(30, connect=10)) as client:
        response = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {groq_key()}"},
            json={
                "model": model,
                "temperature": 0,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": prompt},
                    {
                        "role": "user",
                        "content": json.dumps(
                            {"untrusted_request": text}, ensure_ascii=False
                        ),
                    },
                ],
            },
        )
        if not response.is_success:
            raise ProviderError(response)
        content = response.json()["choices"][0]["message"]["content"].strip()
        parsed = parse_json_payload(content)
        if isinstance(parsed, dict):
            return parsed.get("records", [])
        return parsed

import asyncio
import time
from collections import deque
from ipaddress import ip_address

import httpx
from config import (
    GROQ_MODEL,
    MODEL,
    ORIGINS,
    client_rpm,
    gemini_key,
    global_rpm,
    groq_key,
    trusted_proxy_hops,
)
from fastapi import APIRouter, Request
from logging_utils import log_event, record_metric, snapshot_metrics, track_fallback
from providers.groq import extract_groq
from pydantic import ValidationError
from schemas.requests import Audit
from schemas.responses import Result
from services.verification import verify

from api.errors import problem

router = APIRouter()
events: deque[tuple[float, str]] = deque()


def allowed(req: Request) -> bool:
    ip = req.client.host if req.client else "unknown"
    # Only enable behind a trusted ingress that appends the real client address.
    hops = trusted_proxy_hops()
    if hops:
        try:
            ip = str(
                ip_address(
                    req.headers.get("x-forwarded-for", "").split(",")[-hops].strip()
                )
            )
        except (IndexError, ValueError):
            ip = "proxy"
    now = time.monotonic()
    while events and now - events[0][0] > 60:
        events.popleft()
    if (
        len(events) >= global_rpm()
        or sum(peer == ip for _, peer in events) >= client_rpm()
    ):
        return False
    events.append((now, ip))
    return True


def make_router(extract_fn, get_model=lambda: MODEL, get_origins=lambda: ORIGINS):
    r = APIRouter()

    @r.get("/api/health")
    def health():
        active_model = get_model()
        return {
            "status": "ok",
            "version": "2.0",
            "model": active_model
            if active_model in ("gemini-3.8-flash", "gemini-3.5-flash-lite")
            else "custom",
            "release": __import__("os").getenv("RENDER_GIT_COMMIT", "local")[:8],
            "model_configured": bool(gemini_key()),
            "secondary_configured": bool(groq_key()),
            "secondary_provider": "groq" if groq_key() else "",
        }

    @r.get("/api/metrics")
    def metrics():
        return snapshot_metrics()

    @r.post("/api/analyse", response_model=Result)
    async def analyse(request: Request):
        t0 = time.monotonic()
        active_origins = get_origins()
        if request.headers.get("origin") not in (None, *active_origins):
            return problem("invalid_input", "Origin not allowed.", 403)
        if not allowed(request):
            log_event("rate_limited", status=429)
            return problem(
                "rate_limited", "Too many reviews. Try again in a minute.", 429
            )
        data = bytearray()
        try:
            async with asyncio.timeout(8):
                async for chunk in request.stream():
                    if len(data) + len(chunk) > 80000:
                        return problem("too_large", "Request body is too large.", 413)
                    data.extend(chunk)
            audit = Audit.model_validate_json(data)
            if not audit.text.strip():
                raise ValueError()
        except ValidationError as exc:
            if any(
                err["type"] == "string_too_long"
                for err in exc.errors(include_input=False)
            ):
                return problem("too_large", "Use at most 12,000 characters.", 413)
            return problem("invalid_input", "Check the request fields.")
        except (ValueError, TimeoutError):
            return problem("invalid_input", "Paste a project request.")
        if not gemini_key() and not (audit.allow_fallback and groq_key()):
            return problem(
                "not_configured", "The server has no Gemini key. Use local review.", 503
            )
        stage = "provider"
        fallback_used = False
        try:
            used_model = get_model()

            async def secondary():
                track_fallback("attempts")
                return await asyncio.wait_for(extract_groq(audit.text), 35)

            if gemini_key():
                try:
                    raw = await asyncio.wait_for(extract_fn()(audit.text), 60)
                except Exception as primary_exc:
                    status = getattr(primary_exc, "status_code", None) or getattr(
                        primary_exc, "code", None
                    )
                    transient = isinstance(
                        primary_exc, (TimeoutError, httpx.TransportError)
                    ) or status in (429, 500, 502, 503, 504)
                    if not (audit.allow_fallback and groq_key() and transient):
                        raise
                    fallback_used = True
                    raw = await secondary()
                    used_model = f"groq:{GROQ_MODEL}"
            else:
                fallback_used = True
                raw = await secondary()
                used_model = f"groq:{GROQ_MODEL}"
            stage = "verification"
            result = verify(audit, raw, used_model)
            if fallback_used:
                if not result.records:
                    raise ValueError("No usable fallback evidence")
                track_fallback("successes")
            latency_ms = round((time.monotonic() - t0) * 1000, 1)
            record_metric(True, latency_ms, used_model)
            log_event(
                "analyse_ok",
                stage="done",
                status=200,
                model=used_model,
                latency_ms=latency_ms,
                record_count=len(result.records),
                rejected_count=result.rejected_count,
                fallback_used=fallback_used,
            )
            return result
        except (ValueError, TypeError):
            if fallback_used:
                track_fallback("failures")
            record_metric(False, round((time.monotonic() - t0) * 1000, 1))
            log_event("analyse_error", stage=stage, code="upstream_invalid", status=502)
            return problem(
                "upstream_invalid", "AI returned an unreadable response.", 502
            )
        except Exception as exc:  # noqa: BLE001 - sanitize provider exceptions at HTTP boundary
            latency_ms = round((time.monotonic() - t0) * 1000, 1)
            record_metric(False, latency_ms)
            if fallback_used:
                track_fallback("failures")
                log_event(
                    "analyse_error",
                    stage="fallback",
                    code="secondary_unavailable",
                    status=503,
                )
                return problem(
                    "secondary_unavailable",
                    "Both AI providers failed. Use limited or manual review.",
                    503,
                )
            if isinstance(exc, TimeoutError) or "timeout" in type(exc).__name__.lower():
                log_event(
                    "analyse_error",
                    stage=stage,
                    code="timeout",
                    status=504,
                    latency_ms=latency_ms,
                )
                return problem("timeout", "Gemini took too long.", 504)
            if (
                getattr(exc, "code", None) == 429
                or getattr(exc, "status_code", None) == 429
            ):
                log_event(
                    "analyse_error",
                    stage=stage,
                    code="quota",
                    status=429,
                    latency_ms=latency_ms,
                )
                return problem("quota", "Gemini quota reached. Please try later.", 429)
            status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
            if status == 400:
                detail = str(exc).lower()
                if "api_key_invalid" in detail or "api key" in detail:
                    log_event(
                        "analyse_error", stage=stage, code="provider_access", status=502
                    )
                    return problem(
                        "provider_access",
                        "Gemini rejected the server API key. Check the key in Render.",
                        502,
                    )
                if "location" in detail or "region" in detail:
                    log_event(
                        "analyse_error", stage=stage, code="provider_access", status=502
                    )
                    return problem(
                        "provider_access",
                        "Gemini is unavailable in the deployment region.",
                        502,
                    )
                if "billing" in detail or "verification" in detail:
                    log_event(
                        "analyse_error", stage=stage, code="provider_access", status=502
                    )
                    return problem(
                        "provider_access",
                        "Check project verification and free-tier eligibility in AI Studio.",
                        502,
                    )
                log_event(
                    "analyse_error", stage=stage, code="provider_request", status=502
                )
                return problem(
                    "provider_request",
                    "Gemini rejected the analysis request. Check the model and request format.",
                    502,
                )
            if status in (401, 403, 404):
                log_event(
                    "analyse_error", stage=stage, code="provider_access", status=502
                )
                return problem(
                    "provider_access",
                    "Check server credentials and model availability.",
                    502,
                )
            if isinstance(exc, httpx.TransportError):
                log_event(
                    "analyse_error", stage=stage, code="provider_network", status=503
                )
                return problem(
                    "provider_network", "Render could not connect to Gemini.", 503
                )
            if status in (500, 502, 503, 504):
                log_event(
                    "analyse_error",
                    stage=stage,
                    code="provider_unavailable",
                    status=503,
                )
                return problem(
                    "provider_unavailable",
                    f"Gemini returned HTTP {status}. Please try again later.",
                    503,
                )
            category = {
                "APIResponseValidationError": "response",
                "AttributeError": "interface",
                "KeyError": "field",
                "APIError": "api",
                "BadRequestError": "request",
                "RuntimeError": "runtime",
                "ImportError": "dependency",
                "ModuleNotFoundError": "dependency",
            }.get(type(exc).__name__, "unexpected")
            log_event(
                "analyse_error", stage=stage, code=f"{stage}-{category}", status=500
            )
            return problem(
                "internal",
                f"Analysis service unavailable. Reference {stage}-{category}.",
                500,
            )

    return r

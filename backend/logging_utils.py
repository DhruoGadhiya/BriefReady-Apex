"""Structured privacy-safe logging and aggregate in-memory latency metrics."""

import json
import logging
import math
import time
from collections import deque

logger = logging.getLogger("briefready")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(message)s"))
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False

_FALLBACK = {"attempts": 0, "successes": 0, "failures": 0}


def track_fallback(event: str) -> None:
    _FALLBACK[event] += 1


_STARTED = time.monotonic()
_LATENCIES: deque[float] = deque(maxlen=200)
_COUNTS = {"total": 0, "ok": 0, "error": 0, "last_model": ""}

ALLOWED_FIELDS = {
    "event",
    "stage",
    "status",
    "code",
    "model",
    "latency_ms",
    "record_count",
    "rejected_count",
    "attempt",
    "fallback_used",
}


def log_event(event: str, **fields) -> None:
    """Emit a structured JSON log containing only allowlisted non-sensitive fields."""
    payload = {"event": event}
    for key, value in fields.items():
        if key in ALLOWED_FIELDS and isinstance(value, (str, int, float, bool)):
            payload[key] = value
    logger.info(json.dumps(payload, separators=(",", ":")))


def record_metric(ok: bool, latency_ms: float, model: str = "") -> None:
    _COUNTS["total"] += 1
    if ok:
        _COUNTS["ok"] += 1
        _LATENCIES.append(latency_ms)
        if model:
            _COUNTS["last_model"] = model
    else:
        _COUNTS["error"] += 1


def snapshot_metrics() -> dict:
    samples = sorted(_LATENCIES)
    avg = round(sum(samples) / len(samples), 1) if samples else 0.0
    p95_idx = max(0, math.ceil(len(samples) * 0.95) - 1) if samples else 0
    p95 = round(samples[p95_idx], 1) if samples else 0.0
    return {
        "fallback": dict(_FALLBACK),
        "latency_sample_size": len(samples),
        "uptime_s": int(time.monotonic() - _STARTED),
        "total_requests": _COUNTS["total"],
        "ok_count": _COUNTS["ok"],
        "error_count": _COUNTS["error"],
        "avg_latency_ms": avg,
        "p95_latency_ms": p95,
        "last_model": _COUNTS["last_model"],
    }


def reset_metrics() -> None:
    _LATENCIES.clear()
    _FALLBACK.update(attempts=0, successes=0, failures=0)
    _COUNTS.update({"total": 0, "ok": 0, "error": 0, "last_model": ""})

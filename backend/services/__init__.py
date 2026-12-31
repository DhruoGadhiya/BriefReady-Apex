"""Verification, contradiction detection, and extraction orchestration."""

from services.conflicts import detect_conflicts
from services.verification import (
    inspect_candidate,
    sentence,
    topic,
    units,
    verify,
)

__all__ = [
    "detect_conflicts",
    "inspect_candidate",
    "sentence",
    "topic",
    "units",
    "verify",
]

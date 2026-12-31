"""Semantic contradiction and subject/object consistency checks."""

import re

from schemas.responses import Record

from services.meaning import compare

_ANDROID_ONLY = re.compile(r"\bandroid only\b", re.IGNORECASE)
_IOS_ONLY = re.compile(r"\bios only\b", re.IGNORECASE)
_IOS_MENTION = re.compile(r"\b(?:ios|iphone|ipad)\b", re.IGNORECASE)
_ANDROID_MENTION = re.compile(r"\bandroid\b", re.IGNORECASE)


def _conflict_reason(prev: Record, curr: Record) -> str:
    """Return a conflict group key if two records contradict each other, else ''."""
    # Platform exclusivity clashes even when topic keys differ.
    if (
        (
            _ANDROID_ONLY.search(prev.statement)
            and _IOS_MENTION.search(curr.statement)
            and not _IOS_ONLY.search(curr.statement)
            and curr.polarity == "include"
        )
        or (
            _ANDROID_ONLY.search(curr.statement)
            and _IOS_MENTION.search(prev.statement)
            and not _IOS_ONLY.search(prev.statement)
            and prev.polarity == "include"
        )
        or (
            _IOS_ONLY.search(prev.statement)
            and _ANDROID_MENTION.search(curr.statement)
            and not _ANDROID_ONLY.search(curr.statement)
            and curr.polarity == "include"
        )
        or (
            _IOS_ONLY.search(curr.statement)
            and _ANDROID_MENTION.search(prev.statement)
            and not _ANDROID_ONLY.search(prev.statement)
            and prev.polarity == "include"
        )
    ):
        return "platform"

    return compare(prev, curr)


def detect_conflicts(rows: list[Record]) -> list[Record]:
    for i, curr in enumerate(rows):
        for prev in rows[:i]:
            group = _conflict_reason(prev, curr)
            if group:
                prev.conflict_group = curr.conflict_group = group
                prev.status = curr.status = "unclear"
    return rows

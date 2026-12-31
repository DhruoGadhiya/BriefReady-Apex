"""Semantic contradiction and subject/object consistency checks."""

import re

from schemas.responses import Record

_LAUNCH_DATE = re.compile(r"\b(?:launch|go[ -]?live|deliver(?:y)?|deadline|due)\b", re.I)
_ANDROID_ONLY = re.compile(r"\bandroid only\b", re.I)
_IOS_ONLY = re.compile(r"\bios only\b", re.I)
_IOS_MENTION = re.compile(r"\b(?:ios|iphone|ipad)\b", re.I)
_ANDROID_MENTION = re.compile(r"\bandroid\b", re.I)


def _norm_amount(record: Record) -> str:
    return re.sub(r"[,\s]", "", record.quantity or "").lower()


def _conflict_reason(prev: Record, curr: Record) -> str:
    """Return a conflict group key if two records contradict each other, else ''."""
    # Platform exclusivity clashes even when topic keys differ.
    if (
        (_ANDROID_ONLY.search(prev.statement) and _IOS_MENTION.search(curr.statement) and not _IOS_ONLY.search(curr.statement) and curr.polarity == "include")
        or (_ANDROID_ONLY.search(curr.statement) and _IOS_MENTION.search(prev.statement) and not _IOS_ONLY.search(prev.statement) and prev.polarity == "include")
        or (_IOS_ONLY.search(prev.statement) and _ANDROID_MENTION.search(curr.statement) and not _ANDROID_ONLY.search(curr.statement) and curr.polarity == "include")
        or (_IOS_ONLY.search(curr.statement) and _ANDROID_MENTION.search(prev.statement) and not _ANDROID_ONLY.search(prev.statement) and prev.polarity == "include")
    ):
        return "platform"

    # Competing launch/delivery dates across timeline commitments.
    if (
        prev.dates
        and curr.dates
        and _LAUNCH_DATE.search(prev.statement)
        and _LAUNCH_DATE.search(curr.statement)
        and set(prev.dates) != set(curr.dates)
        and prev.polarity == curr.polarity == "include"
    ):
        return "deadline"

    if curr.decision_key != prev.decision_key:
        return ""

    opposite = prev.polarity != curr.polarity
    budgets = (
        curr.category == prev.category == "Commercial"
        and (
            (_norm_amount(prev) and _norm_amount(curr) and _norm_amount(prev) != _norm_amount(curr))
            or curr.statement != prev.statement
        )
    )
    different_owner = prev.actor != curr.actor and "unknown" not in (
        prev.actor,
        curr.actor,
    )
    if opposite or budgets or different_owner:
        return curr.decision_key
    return ""


def detect_conflicts(rows: list[Record]) -> list[Record]:
    for i, curr in enumerate(rows):
        for prev in rows[:i]:
            group = _conflict_reason(prev, curr)
            if group:
                prev.conflict_group = curr.conflict_group = group
                prev.status = curr.status = "unclear"
    return rows

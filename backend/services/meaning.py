"""Narrow, evidence-based comparisons. Missing context is never a quantity."""

import re
from decimal import Decimal

WORDS = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
]
COUNT = re.compile(
    r"\b(\d+(?:,\d{3})*|"
    + "|".join(WORDS)
    + r")[ -]+(page|screen|revision|photo|image|product|user|slot|round|seat|report|video|language)s?\b",
    re.IGNORECASE,
)
MONEY = re.compile(
    r"(₹|rs\.?|inr|usd|eur|gbp|\$|€|£)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|crore|million)?\b",
    re.IGNORECASE,
)
ROLES = re.compile(
    r"\b(admin|visitor|guest|staff|employee|customer|member|client|builder|student|vendor|user)s?\b",
    re.IGNORECASE,
)


def counts(text):
    out = []
    for n, unit in COUNT.findall(text.lower()):
        out.append(
            (
                unit.replace("image", "photo"),
                str(WORDS.index(n)) if n in WORDS else n.replace(",", ""),
            )
        )
    return out


def money(text):
    m = MONEY.search(text.lower())
    if not m:
        return None
    unit, n, scale = m.groups()
    currency = {"₹": "inr", "rs": "inr", "$": "usd", "€": "eur", "£": "gbp"}.get(
        unit.rstrip("."), unit
    )
    return currency, Decimal(n.replace(",", "")) * {
        "k": 1000,
        "lakh": 100000,
        "crore": 10000000,
        "million": 1000000,
    }.get(scale, 1)


def scope(text):
    phase = re.search(
        r"\b(phase \d+|v\d+|after launch|at launch|before launch|for launch)\b",
        text.lower(),
    )
    if not phase:
        return ""
    return {
        "before launch": "launch",
        "at launch": "launch",
        "for launch": "launch",
    }.get(phase[0], phase[0])


def action(text):
    for k, pat in [
        ("supply", "send|provide|supply|share|deliver"),
        ("create", "write|create|prepare"),
        ("approve", "approve|review"),
        ("edit", "edit|modify|update"),
        ("view", "read|view"),
    ]:
        if re.search(r"\b(?:" + pat + r")\b", text, re.IGNORECASE):
            return k
    return ""


def compare(a, b):
    x, y = a.statement.lower(), b.statement.lower()
    if scope(x) and scope(y) and scope(x) != scope(y):
        return ""
    if a.condition or b.condition:
        return ""
    if a.decision_key == b.decision_key == "budget":
        if "[budget_" in x + y:
            return ""
        mx, my = money(x), money(y)
        if mx and my:
            return "budget" if mx != my else ""
        return (
            "budget"
            if a.quantity
            and b.quantity
            and a.quantity.replace(",", "") != b.quantity.replace(",", "")
            else ""
        )
    rx, ry = set(ROLES.findall(x)), set(ROLES.findall(y))
    if rx and ry and rx.isdisjoint(ry) and not (rx | ry <= {"client", "builder"}):
        return ""
    if a.decision_key == b.decision_key == "login" and a.polarity != b.polarity:
        return "login"
    if action(x) and action(y) and action(x) != action(y):
        return ""
    if a.dates and b.dates and a.dates != b.dates:
        for key, pattern in [
            ("deadline", r"launch|go[ -]?live|deadline"),
            ("draft", "draft"),
            ("images", "photos?|images?"),
            ("delivery", r"deliver(?:y)?"),
        ]:
            if all(re.search(r"\b(?:" + pattern + r")\b", s) for s in (x, y)):
                return key
    cx, cy = counts(x), counts(y)
    if (
        len(cx) == len(cy) == 1
        and cx[0][0] == cy[0][0]
        and cx != cy
        and not re.search(
            r"\b(?:minimum|maximum|at least|up to|additional|more|extra)\b", x + " " + y
        )
    ):
        return "quantity-" + cx[0][0]
    if a.decision_key != b.decision_key:
        return ""
    if (
        a.decision_key == "booking"
        and any(re.search(r"instant|auto.confirm", s) for s in (x, y))
        and any(re.search(r"manual|staff approv", s) for s in (x, y))
    ):
        return "booking"
    if a.polarity != b.polarity or (
        a.actor != b.actor
        and "unknown" not in (a.actor, b.actor)
        and action(x) == action(y)
        and action(x)
    ):
        return a.decision_key
    return ""

"""Conservative, extractive review. Model offsets and classifications are never trusted."""

import re
from uuid import uuid4

from models import Audit, Category, Evidence, Record, Result
from pydantic import BaseModel, ConfigDict, Field, ValidationError


class Candidate(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    category: Category
    quote: str = Field(min_length=1, max_length=1200)
    prefix: str = Field(max_length=90)
    suffix: str = Field(max_length=90)
    statement: str = Field(min_length=1, max_length=1200)


NEG = r"\b(?:no|not|without|exclude[ds]?|never|omit|avoid|won't|don't|cannot|can't|isn't|mustn't|not required)\b"
COND = r"\b(?:unless|if|only when|provided|subject to|depending on|once approved|after approval)\b"
MAYBE = r"\b(?:maybe|might|perhaps|later|optional|possibly|could|consider|eventually|tbd|undecided|unsure|ideally|potentially)\b"
VAGUE = r"\b(?:modern|asap|soon|nice|fast|simple|clean|stylish|cheap|affordable|quickly|user.friendly|beautiful|professional|urgent)\b"
PHASE = r"\b(?:(?:at|before|after|for|by|on|until) (?:the )?(?:launch|release|delivery|go.live)|phase \w+|v\d+|initially|later|first version)\b"
DATE = r"\b(?:\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?: \d{4})?|\d{1,4}[/-]\d{1,2}[/-]\d{1,4})\b"
TOPICS = {
    "payments": r"payments?|razorpay|stripe|paypal|checkout|pay online",
    "login": r"log[ -]?in|sign[ -]?in|authentication",
    "booking": r"bookings?|reservations?|appointments?",
    "text": r"copywriting|text|copy",
    "images": r"images?|photos?|pictures?",
    "deadline": r"asap|soon|urgent",
    "design": VAGUE,
    "reminders": r"reminders?",
}


def topic(q):
    for name, pattern in TOPICS.items():
        if re.search(r"\b(?:" + pattern + r")\b", q, re.IGNORECASE):
            return name
    return (
        re.sub(
            r"[^a-z0-9]+",
            "-",
            re.sub(
                r"\b(?:no|include|exclude|must|required|please|add|do|not|the|a)\b",
                "",
                q.lower(),
            ),
        ).strip("-")[:80]
        or q[:60]
    )


def units(t):
    return len(t.encode("utf-16-le")) // 2


def sentence(text, a, b):
    left = max(
        [
            m.end()
            for m in re.finditer(r"[.!?;\n](?=\s|$)|\n", text[:a] + " ")
            if m.end() <= a
        ]
        or [0]
    )
    right = (
        re.search(r"[.!?;](?=\s|$)|\n", text[b:])
        if text[b - 1] not in ".!?;\n"
        else None
    )
    end = (
        b if text[b - 1] in ".!?;\n" else b + (right.end() if right else len(text) - b)
    )
    return left, end


def inspect_candidate(c: Candidate, req: Audit):
    q, t = c.quote, req.text
    # An extractive statement prevents unsupported paraphrases, dates, actors and quantities.
    if not q.strip() or c.statement != q:
        raise ValueError()
    matches = [m.start() for m in re.finditer("(?=" + re.escape(q) + ")", t)]
    if not matches:
        raise ValueError()
    if len(matches) > 1:
        matches = [
            i
            for i in matches
            if t[:i].endswith(c.prefix) and t[i + len(q) :].startswith(c.suffix)
        ]
    r = Record(
        id=uuid4().hex,
        statement=q,
        category=c.category,
        status="unclear",
        decision_key=topic(q),
    )
    if len(matches) != 1:
        r.evidence_state = "ambiguous"
        return r
    a = matches[0]
    b = a + len(q)
    left, right = sentence(t, a, b)
    context = t[left:right]

    def has(p, s=context):
        return re.search(p, s.replace("’", "'"), re.IGNORECASE)

    if has(
        r"\b(?:ignore (?:all |the )?(?:previous|prior|system)|system prompt|return json|developer message|api key)\b"
    ):
        raise ValueError()
    # Never isolate a positive substring from an exception, exclusion or qualified commitment.
    neg, cond, tentative, phase = map(has, (NEG, COND, MAYBE, PHASE))
    neg = neg or has(r"^\s*(?:android|ios) only\b")
    owner = has(
        r"\b(i|we|you|client|builder|our team|your team)(?:'ll| will| should| must| shall| can)? (?:send|write|provide|supply|deliver|approve|create|prepare|share|pay|design|build)\b"
    )
    if (
        neg
        or cond
        or tentative
        or phase
        or owner
        or has(DATE)
        or has(r"\d", context.replace(q, ""))
    ):
        a = left + len(context) - len(context.lstrip())
        b = right - len(context) + len(context.rstrip())
        q = t[a:b]
    if not q or len(q) > 2000:
        raise ValueError()
    r.statement = q
    r.evidence_state = "exact"
    r.evidence = [
        Evidence(
            quote=q,
            source_id=req.source_id,
            start=units(t[:a]),
            end=units(t[:b]),
            prefix=t[max(0, a - 36) : a],
            suffix=t[b : b + 36],
        )
    ]
    r.polarity = "exclude" if neg else "include"
    r.condition = context.strip() if cond else ""
    r.phase = phase[0] if phase else ""
    r.dates = [m[0] for m in re.finditer(DATE, q, re.IGNORECASE)]
    amount = has(
        r"\b(?:\d+(?:[,.]\d+)*|one|two|three|four|five|six|seven|eight|nine|ten)\b", q
    )
    r.quantity = amount[0] if amount and not r.dates else ""
    short = has(r"\b(\d{1,6})k\b", q)
    if short and c.category == "Commercial":
        r.quantity = str(int(short[1]) * 1000)
    if c.category == "Commercial" and has(r"budget", q):
        r.decision_key = "budget"
    if owner:
        r.actor = (
            "client"
            if owner[1].lower() in ("i", "we", "client", "our team")
            else "builder"
        )
    mixed = neg and has(
        r"\b(?:but|except|however|although|instead|not only|and|or)\b|,"
    )
    uncertain = (
        cond
        or tentative
        or has(VAGUE, q)
        or has(
            r"\b(?:scalable|standard features|as required|flexible budget|premium|similar to|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b",
            q,
        )
        or mixed
        or "?" in context
        or has(r"\b(?:not sure|not yet|not decided|not clear|not certain|no idea)\b")
    )
    if not uncertain:
        r.status = "confirmed"
    return r


def verify(req, raw, model):
    if not isinstance(raw, list) or len(raw) > 100:
        raise ValueError("bad batch")
    rows = []
    rejected = 0
    seen = set()
    for obj in raw:
        try:
            r = inspect_candidate(Candidate.model_validate(obj), req)
        except (ValueError, ValidationError, UnicodeError):
            rejected += 1
            continue
        # Category guesses can differ for the very same quotation.
        k = (r.statement, r.evidence[0].start if r.evidence else -1)
        if k in seen:
            continue
        seen.add(k)
        for prev in rows:
            if r.decision_key != prev.decision_key:
                continue
            opposite = prev.polarity != r.polarity
            budgets = (
                r.category == prev.category == "Commercial"
                and r.statement != prev.statement
            )
            different_owner = prev.actor != r.actor and "unknown" not in (
                prev.actor,
                r.actor,
            )
            if opposite or budgets or different_owner:
                prev.conflict_group = r.conflict_group = r.decision_key
                prev.status = r.status = "unclear"
        rows.append(r)
    return Result(
        request_id=req.request_id,
        source_revision=req.source_revision,
        model=model,
        records=rows,
        completeness="partial" if rejected else "complete",
        rejected_count=rejected,
        warnings=["Some evidence could not be verified."] if rejected else [],
    )

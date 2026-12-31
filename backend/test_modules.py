"""Tests for modular backend components: JSON recovery, privacy-safe logging, semantic conflicts, metrics, Hinglish and stress."""

import json
import logging
import time

import httpx
import logging_utils
import main
import pytest
from fastapi.testclient import TestClient
from gate import verify
from models import Audit
from providers.json_recovery import parse_json_payload
from services.conflicts import detect_conflicts


def req(text: str) -> Audit:
    return Audit(request_id="mod-1", source_id="original", source_revision=1, text=text)


def cand(q: str, cat: str = "Features"):
    return {"quote": q, "statement": q, "category": cat, "prefix": "", "suffix": ""}


def test_json_recovery_handles_fences_commentary_and_trailing_commas():
    assert parse_json_payload('```json\n[{"a": 1,}]\n```') == [{"a": 1}]
    assert parse_json_payload('Here is output:\n[{"quote": "x"}]\nDone.') == [
        {"quote": "x"}
    ]
    assert parse_json_payload('{"records": [{"quote": "y",}],}') == {
        "records": [{"quote": "y"}]
    }
    with pytest.raises(ValueError):
        parse_json_payload("not json at all")


def test_semantic_conflicts_platform_deadline_and_budget():
    text = "Android only. Build an iOS app."
    rows = verify(req(text), [cand("Android only.", "Design"), cand("Build an iOS app.", "Deliverables")], "mock").records
    assert len(rows) == 2
    assert all(r.conflict_group == "platform" and r.status == "unclear" for r in rows)

    t2 = "Launch by 12 May 2027. Launch by 20 June 2027."
    rows2 = verify(
        req(t2),
        [cand("Launch by 12 May 2027.", "Timeline"), cand("Launch by 20 June 2027.", "Timeline")],
        "mock",
    ).records
    assert all(r.conflict_group == "deadline" and r.status == "unclear" for r in rows2)

    t3 = "My budget is ₹30,000. My budget is ₹50,000."
    rows3 = verify(
        req(t3),
        [cand("My budget is ₹30,000.", "Commercial"), cand("My budget is ₹50,000.", "Commercial")],
        "mock",
    ).records
    assert all(r.conflict_group == "budget" and r.status == "unclear" for r in rows3)


def test_hinglish_and_iso_dates():
    text = "Mujhe salon ke liye modern website chahiye jaldi. Online payments abhi nahi chahiye. Launch 2027-03-15."
    rows = verify(
        req(text),
        [
            cand("modern", "Design"),
            cand("jaldi", "Timeline"),
            cand("Online payments abhi nahi chahiye.", "Features"),
            cand("Launch 2027-03-15.", "Timeline"),
        ],
        "mock",
    ).records
    assert rows[0].status == "unclear"
    assert rows[1].status == "unclear"
    assert rows[2].polarity == "exclude"
    assert rows[3].dates == ["2027-03-15"]


def test_structured_logging_excludes_sensitive_content(caplog, monkeypatch):
    main.events.clear()
    logging_utils.reset_metrics()
    monkeypatch.setenv("GEMINI_API_KEY", "super-secret-key-xyz")

    async def post(self, url, headers, json):
        return httpx.Response(
            200,
            json={
                "status": "completed",
                "steps": [
                    {
                        "type": "model_output",
                        "content": [
                            {"type": "text", "text": json_lib.dumps([cand("PRIVATE_CLIENT_TEXT")])}
                        ],
                    }
                ],
            },
        )

    import json as json_lib

    records = []

    class Capture(logging.Handler):
        def emit(self, record):
            records.append(record.getMessage())

    handler = Capture()
    logging_utils.logger.addHandler(handler)
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    try:
        client = TestClient(main.app)
        res = client.post(
            "/api/analyse", json=req("PRIVATE_CLIENT_TEXT").model_dump()
        )
        assert res.status_code == 200
        joined = "\n".join(records)
        assert "PRIVATE_CLIENT_TEXT" not in joined
        assert "super-secret-key-xyz" not in joined
        parsed = json.loads(records[-1])
        assert parsed["event"] == "analyse_ok"
        assert parsed["record_count"] == 1
        metrics = client.get("/api/metrics").json()
        assert metrics["total_requests"] == 1 and metrics["ok_count"] == 1
    finally:
        logging_utils.logger.removeHandler(handler)


def test_long_document_verification_is_fast():
    lines = [f"Deliver module {i} for the portal." for i in range(250)]
    text = " ".join(lines)
    assert len(text) > 7000
    cands = [cand(lines[0], "Deliverables"), cand(lines[200], "Deliverables")]
    start = time.monotonic()
    res = verify(req(text), cands, "mock")
    detect_conflicts(res.records)
    elapsed = time.monotonic() - start
    assert len(res.records) == 2
    assert elapsed < 1.0


def test_p95_metric_uses_upper_rank_for_small_samples():
    logging_utils.reset_metrics()
    logging_utils.record_metric(True, 1000.0, "gemini-3.5-flash-lite")
    logging_utils.record_metric(True, 4000.0, "gemini-3.5-flash-lite")
    snap = logging_utils.snapshot_metrics()
    assert snap["p95_latency_ms"] == 4000.0

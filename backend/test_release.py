import httpx
import logging_utils
import pytest
from api import routes
from gate import verify
from models import Audit


@pytest.fixture
def client(monkeypatch):
    import main
    from fastapi.testclient import TestClient

    main.events.clear()
    monkeypatch.setenv("GEMINI_API_KEY", "mock")
    return TestClient(main.app)


def inspect(*parts, category="Features"):
    req = Audit(
        request_id="test", source_revision=1, source_id="original", text=" ".join(parts)
    )
    return verify(
        req,
        [
            {
                "category": category,
                "quote": q,
                "statement": q,
                "prefix": "",
                "suffix": "",
            }
            for q in parts
        ],
        "mock",
    ).records


@pytest.mark.parametrize(
    "first,second,expected",
    [
        ("Build two pages.", "Build 5 pages.", "quantity-page"),
        ("Build 2 pages.", "Build two pages.", ""),
        ("Build 2 pages in phase 1.", "Build 5 pages in phase 2.", ""),
        ("Include 2 pages.", "Include 5 screens.", ""),
        ("I will send photos.", "You will provide photos.", "images"),
        ("I will send photos.", "You will approve photos.", ""),
        ("No payments at launch.", "Enable payments after launch.", ""),
        ("Bookings are instant.", "Bookings require staff approval.", "booking"),
        ("No login required.", "All visitors must sign in.", "login"),
        ("No payments for students.", "Enable payments for members.", ""),
    ],
)
def test_scope(first, second, expected):
    assert [r.conflict_group for r in inspect(first, second)] == [expected, expected]


def test_quantities():
    assert inspect("Deliver five screens by 15 March 2027.")[0].quantity == "5"
    assert inspect("Include 2 pages and 3 photos.")[0].status == "unclear"
    assert inspect("Budget [BUDGET_9].", category="Commercial")[0].quantity == ""
    assert not inspect("Budget INR 50k.", "Budget ₹50,000.", category="Commercial")[
        0
    ].conflict_group


@pytest.mark.parametrize(
    "status,consent,expected",
    [
        (429, True, 200),
        (503, False, 503),
        (403, True, 502),
        (503, True, 200),
        (504, True, 200),
    ],
)
def test_fallback_policy(client, monkeypatch, status, consent, expected):
    import main
    from providers.gemini import ProviderError

    monkeypatch.setenv("GROQ_API_KEY", "mock")

    async def primary(*args, **kwargs):
        raise ProviderError(httpx.Response(status, json={}))

    async def secondary(text):
        assert text == "Build 2 screens."
        return [
            {
                "category": "Features",
                "quote": text,
                "statement": text,
                "prefix": "",
                "suffix": "",
            }
        ]

    monkeypatch.setattr(main, "extract", primary)
    monkeypatch.setattr(routes, "extract_groq", secondary)
    logging_utils.reset_metrics()
    r = client.post(
        "/api/analyse",
        json={
            "request_id": "t",
            "source_revision": 1,
            "source_id": "original",
            "text": "Build 2 screens.",
            "allow_fallback": consent,
        },
    )
    assert r.status_code == expected
    m = logging_utils.snapshot_metrics()["fallback"]
    assert m["attempts"] == m["successes"] == int(expected == 200)
    if expected == 200:
        assert r.json()["records"][0]["quantity"] == "2"


def test_secondary_failure_is_visible_and_counted(client, monkeypatch):
    import main

    monkeypatch.setenv("GROQ_API_KEY", "mock")

    async def unavailable(text):
        raise TimeoutError()

    monkeypatch.setattr(main, "extract", unavailable)
    monkeypatch.setattr(routes, "extract_groq", unavailable)
    logging_utils.reset_metrics()
    r = client.post(
        "/api/analyse",
        json={
            "request_id": "t",
            "source_revision": 1,
            "source_id": "original",
            "text": "Build a page.",
            "allow_fallback": True,
        },
    )
    assert r.status_code == 503 and "secondary_unavailable" in r.text
    assert logging_utils.snapshot_metrics()["fallback"] == {
        "attempts": 1,
        "successes": 0,
        "failures": 1,
    }


@pytest.mark.skipif(
    __import__("os").getenv("RUN_GROQ_PROBE") != "1",
    reason="Explicit live provider probe only",
)
def test_real_secondary_with_simulated_primary_timeout(monkeypatch):
    import main
    from fastapi.testclient import TestClient

    if not main.groq_key():
        pytest.skip("No local Groq key configured")

    async def timeout(text):
        raise TimeoutError()

    monkeypatch.setenv("GEMINI_API_KEY", "simulated")
    monkeypatch.setattr(main, "extract", timeout)
    text = "Build a booking website. No online payments at launch."
    result = TestClient(main.app).post(
        "/api/analyse",
        json={
            "request_id": "probe",
            "source_revision": 1,
            "source_id": "original",
            "text": text,
            "allow_fallback": True,
        },
    )
    assert result.status_code == 200
    data = result.json()
    assert data["model"].startswith("groq:") and any(
        r["evidence_state"] == "exact" and r["statement"] in text
        for r in data["records"]
    )

import json
from pathlib import Path

from models import Audit, Result


def test_contract():
    pair = json.loads(
        (Path(__file__).parents[1] / "contracts/audit.json").read_text(encoding="utf8")
    )
    request = Audit.model_validate(pair["request"])
    reply = Result.model_validate(pair["response"])
    assert request.request_id == reply.request_id
    e = reply.records[0].evidence[0]
    assert (
        request.text.encode("utf-16-le")[2 * e.start : 2 * e.end].decode("utf-16-le")
        == e.quote
    )

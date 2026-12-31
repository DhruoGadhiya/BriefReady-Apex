from typing import Literal

from pydantic import BaseModel

Category = Literal[
    "Objective",
    "Deliverables",
    "Features",
    "Content",
    "Design",
    "Timeline",
    "Commercial",
    "Acceptance",
]


class Evidence(BaseModel):
    source_id: str
    quote: str
    prefix: str
    suffix: str
    start: int
    end: int


class Record(BaseModel):
    id: str
    category: Category
    statement: str
    status: Literal["confirmed", "unclear", "missing"]
    polarity: Literal["include", "exclude"] = "include"
    condition: str = ""
    actor: Literal["client", "builder", "unknown"] = "unknown"
    quantity: str = ""
    phase: str = ""
    dates: list[str] = []
    decision_key: str
    conflict_group: str = ""
    evidence: list[Evidence] = []
    evidence_state: Literal["exact", "ambiguous", "stale", "none"] = "none"
    approval: Literal["pending", "approved", "rejected"] = "pending"
    provenance: Literal["client_original", "client_reply", "builder"] = (
        "client_original"
    )
    edited_by_user: bool = False


class Result(BaseModel):
    request_id: str
    source_revision: int
    model: str
    mode: Literal["ai"] = "ai"
    completeness: Literal["complete", "partial"]
    rejected_count: int
    warnings: list[str]
    records: list[Record]

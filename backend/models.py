from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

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


class Audit(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    request_id: str = Field(pattern=r"^[\w-]{1,80}$")
    source_revision: int = Field(ge=0)
    source_id: str = Field(pattern=r"^[\w-]{1,80}$")
    text: str = Field(min_length=1, max_length=12000)
    allow_fallback: bool = False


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

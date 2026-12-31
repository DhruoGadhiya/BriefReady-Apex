from pydantic import BaseModel, ConfigDict, Field

from schemas.responses import Category


class Audit(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    request_id: str = Field(pattern=r"^[\w-]{1,80}$")
    source_revision: int = Field(ge=0)
    source_id: str = Field(pattern=r"^[\w-]{1,80}$")
    text: str = Field(min_length=1, max_length=12000)
    allow_fallback: bool = False


class Candidate(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    category: Category
    quote: str = Field(min_length=1, max_length=1200)
    prefix: str = Field(max_length=90)
    suffix: str = Field(max_length=90)
    statement: str = Field(min_length=1, max_length=1200)

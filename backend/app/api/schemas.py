from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Label = Literal["safe", "suspicious", "uncertain"]
ConfidenceLevel = Literal["high", "medium", "low", "unknown"]
AnalysisStatus = Literal["ok", "degraded"]
ComponentStatus = Literal["available", "unavailable"]


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=5000)

    @field_validator("message")
    @classmethod
    def message_must_contain_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("message must contain non-whitespace characters")
        return value


class AnalyzeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: str
    label: Label
    confidence: ConfidenceLevel
    classifier_score: float | None = None
    confidence_score: float | None = Field(default=None, ge=0, le=1)
    explanation: str = Field(min_length=1, max_length=2000)
    reply: str = Field(min_length=1, max_length=1000)
    indicators: list[str] = Field(default_factory=list)
    status: AnalysisStatus
    external_processing: bool = False


class HealthComponentDetails(BaseModel):
    available: bool
    guidance: str


class HealthDetails(BaseModel):
    classifier: HealthComponentDetails
    llm: HealthComponentDetails


class HealthResponse(BaseModel):
    status: Literal["healthy", "degraded"]
    classifier: ComponentStatus
    llm: ComponentStatus
    details: HealthDetails | None = None


class ErrorResponse(BaseModel):
    status: Literal["error"]
    detail: str
    request_id: str

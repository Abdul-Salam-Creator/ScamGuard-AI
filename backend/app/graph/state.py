from __future__ import annotations

from typing import TypedDict

from app.api.schemas import AnalysisStatus, ConfidenceLevel, Label
from app.services.classifier_client import ClassifierPrediction


class WorkflowState(TypedDict, total=False):
    request_id: str
    message: str
    prediction: ClassifierPrediction
    classifier_error: bool
    classifier_error_type: str
    classifier_error_code: str
    original_label: str
    classifier_score: float | None
    confidence_score: float | None
    confidence: ConfidenceLevel
    label: Label
    explanation: str
    reply: str
    indicators: list[str]
    status: AnalysisStatus
    external_processing: bool
    output: dict[str, object]

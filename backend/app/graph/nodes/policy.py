from __future__ import annotations

from typing import Any

from app.api.schemas import ConfidenceLevel
from app.services.classifier_client import normalize_model_label


def make_policy_node(low_threshold: float, high_threshold: float):
    def apply_policy(state: dict[str, Any]) -> dict[str, Any]:
        prediction = state["prediction"]
        score = prediction.confidence_score
        if score is None:
            level: ConfidenceLevel = "unknown"
        elif score >= high_threshold:
            level = "high"
        elif score >= low_threshold:
            level = "medium"
        else:
            level = "low"

        original_label = normalize_model_label(prediction.label)
        if level == "high" and original_label in {"safe", "suspicious"}:
            label = original_label
        else:
            label = "uncertain"

        return {
            "original_label": original_label,
            "classifier_score": prediction.score,
            "confidence_score": score,
            "confidence": level,
            "label": label,
            "indicators": prediction.signals,
            "status": "ok",
            "external_processing": prediction.external_processing,
        }

    return apply_policy

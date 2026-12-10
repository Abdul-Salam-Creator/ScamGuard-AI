from __future__ import annotations

from typing import Any

from app.api.schemas import AnalyzeResponse


def make_validate_output_node():
    def validate_output(state: dict[str, Any]) -> dict[str, Any]:
        response = AnalyzeResponse.model_validate(
            {
                "request_id": state["request_id"],
                "label": state["label"],
                "confidence": state["confidence"],
                "classifier_score": state["classifier_score"],
                "confidence_score": state.get("confidence_score"),
                "explanation": state["explanation"],
                "reply": state["reply"],
                "indicators": state["indicators"],
                "status": state["status"],
                "external_processing": state["external_processing"],
            }
        )
        return {"output": response.model_dump()}

    return validate_output

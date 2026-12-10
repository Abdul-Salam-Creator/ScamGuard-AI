from __future__ import annotations

from typing import Any


def classifier_failure_fallback(state: dict[str, Any]) -> dict[str, Any]:
    error_code = state.get("classifier_error_code")
    if error_code == "authentication":
        explanation = (
            "OpenAI rejected the configured API key. Update LLM_API_KEY in the "
            "backend environment and restart the API. This message was not classified."
        )
    elif error_code == "configuration":
        explanation = (
            "OpenAI classification is enabled, but LLM_API_KEY or LLM_MODEL is missing. "
            "Configure both and restart the API."
        )
    else:
        explanation = (
            "The classifier is unavailable, so this message could not be analyzed. "
            "Do not treat it as safe; verify it independently before taking action."
        )
    return {
        "original_label": "uncertain",
        "classifier_score": None,
        "confidence_score": None,
        "confidence": "unknown",
        "label": "uncertain",
        "explanation": explanation,
        "reply": (
            "I could not analyze this message right now. Please try again later, and "
            "verify unexpected requests independently."
        ),
        "indicators": [],
        "status": "degraded",
        "external_processing": state.get("external_processing") is True,
    }

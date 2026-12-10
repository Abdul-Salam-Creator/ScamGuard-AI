from __future__ import annotations

from typing import Any


def cautious_explanation(state: dict[str, Any]) -> dict[str, Any]:
    score = state.get("confidence_score")
    signals = state.get("indicators", [])
    if score is None:
        explanation = (
            "The classifier did not provide a usable confidence score, so this message "
            "cannot be confidently assessed. Verify it independently before taking action."
        )
    else:
        favored = state.get("original_label", "uncertain")
        explanation = (
            f"The classifier leaned {favored}, but its confidence did not meet the "
            "threshold for a definitive result. Treat this assessment as uncertain and "
            "verify independently before taking action."
        )
    if signals:
        listed = ", ".join(signal.replace("_", " ") for signal in signals[:5])
        explanation += f" Classifier indicators: {listed}."
    return {
        "explanation": explanation,
        "reply": (
            "I could not confidently assess this message. Please verify it independently "
            "before acting."
        ),
        "status": "ok",
        "external_processing": state.get("external_processing") is True,
    }

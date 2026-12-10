from __future__ import annotations

from typing import Any

from app.api.schemas import AnalyzeRequest


def validate_input(state: dict[str, Any], max_message_length: int) -> dict[str, Any]:
    request = AnalyzeRequest.model_validate(
        {"message": state.get("message", "")},
        context={"max_message_length": max_message_length},
    )
    if len(request.message) > max_message_length:
        raise ValueError("message exceeds the configured maximum length")
    return {"message": request.message}

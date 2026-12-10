from __future__ import annotations

import logging
import re
from typing import Any

from app.services.llm_client import LLMClient

logger = logging.getLogger("scamguard.graph")

SIMPLE_GREETINGS = {
    "good afternoon",
    "good evening",
    "good morning",
    "hello",
    "hello there",
    "hey",
    "hey there",
    "hi",
    "hi there",
}


def _is_simple_greeting(message: str) -> bool:
    normalized = re.sub(r"[.!?]+$", "", message.strip().casefold()).strip()
    return normalized in SIMPLE_GREETINGS


def _deterministic_explanation(label: str, signals: list[str]) -> str:
    if label == "safe":
        base = "The classifier found this message more consistent with a legitimate message than a scam."
    else:
        base = "The classifier identified this message as suspicious based on its learned patterns."
    if signals:
        listed = ", ".join(signal.replace("_", " ") for signal in signals[:5])
        base += f" Classifier indicators: {listed}."
    else:
        base += " No additional classifier indicators were provided."
    return f"{base} Verify unexpected requests using a trusted contact method."


def make_explain_node(llm: LLMClient):
    async def explain(state: dict[str, Any]) -> dict[str, Any]:
        if _is_simple_greeting(state["message"]):
            if state["label"] == "safe":
                explanation = (
                    "This is a simple greeting with no scam indicators in the text "
                    "provided. A greeting alone cannot verify who sent it."
                )
            else:
                explanation = (
                    f"The classifier marked this greeting as {state['label']}, but "
                    "this text alone provides little context. Verify the sender independently."
                )
            return {
                "explanation": explanation,
                "reply": "Hello! How can I help you today?",
            }
        if not llm.available:
            return {
                "explanation": _deterministic_explanation(state["label"], state["indicators"]),
                "reply": (
                    "I have analyzed the message. Review the assessment above and verify "
                    "unexpected requests independently."
                ),
            }
        try:
            draft = await llm.explain(
                original_label=state["original_label"],
                final_label=state["label"],
                confidence_score=state["confidence_score"],
                signals=state["indicators"],
                message=state["message"],
            )
            explanation = f"{draft.explanation.strip()} {draft.verification_advice.strip()}"
            return {
                "explanation": explanation[:2000],
                "reply": draft.reply.strip()[:1000],
                "external_processing": True,
            }
        except Exception as exc:
            logger.warning(
                "explanation agent failed; using deterministic explanation",
                extra={"error_type": type(exc).__name__},
            )
            return {
                "explanation": _deterministic_explanation(state["label"], state["indicators"]),
                "reply": (
                    "I have analyzed the message. Review the assessment above and verify "
                    "unexpected requests independently."
                ),
                "external_processing": True,
            }

    return explain

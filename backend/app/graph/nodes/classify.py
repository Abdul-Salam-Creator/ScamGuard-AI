from __future__ import annotations

import logging
from typing import Any

from app.services.classifier_client import (
    ClassifierProtocol,
    ClassifierUnavailableError,
)

logger = logging.getLogger("scamguard.graph")


def make_classify_node(classifier: ClassifierProtocol):
    async def classify(state: dict[str, Any]) -> dict[str, Any]:
        try:
            prediction = await classifier.classify(state["message"])
            return {"prediction": prediction, "classifier_error": False}
        except Exception as exc:
            error_code = (
                exc.code
                if isinstance(exc, ClassifierUnavailableError)
                else "unavailable"
            )
            logger.warning(
                "classifier node failed; using uncertain fallback",
                extra={"error_type": type(exc).__name__},
            )
            return {
                "classifier_error": True,
                "classifier_error_type": type(exc).__name__,
                "classifier_error_code": error_code,
                "external_processing": classifier.external_processing,
            }

    return classify

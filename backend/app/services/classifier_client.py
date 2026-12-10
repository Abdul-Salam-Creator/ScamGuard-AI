from __future__ import annotations

import asyncio
import logging
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

import joblib

logger = logging.getLogger("scamguard.classifier")


class ClassifierUnavailableError(RuntimeError):
    """Raised when a configured classifier cannot be loaded or used."""

    def __init__(self, message: str, *, code: str = "unavailable") -> None:
        super().__init__(message)
        self.code = code


class ClassifierProtocol(Protocol):
    external_processing: bool

    @property
    def available(self) -> bool: ...

    async def load(self) -> None: ...

    async def classify(self, message: str) -> ClassifierPrediction: ...


@dataclass(frozen=True)
class ClassifierPrediction:
    label: str
    score: float | None
    confidence_score: float | None
    signals: list[str]
    external_processing: bool = False


def normalize_model_label(value: Any) -> str:
    if isinstance(value, bytes):
        value = value.decode("utf-8", errors="replace")
    label = str(value).strip().lower().replace("-", "_").replace(" ", "_")
    if label in {"safe", "ham", "benign", "legitimate", "not_scam", "not_spam"}:
        return "safe"
    if label in {
        "suspicious",
        "scam",
        "fraud",
        "spam",
        "phishing",
        "malicious",
    }:
        return "suspicious"
    return "uncertain"


def _first_scalar(value: Any) -> Any:
    if hasattr(value, "tolist"):
        value = value.tolist()
    while isinstance(value, (list, tuple)) and value:
        value = value[0]
    return value


def _finite_number(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    number = float(value)
    return number if math.isfinite(number) else None


def _signal_list(value: Any) -> list[str]:
    if isinstance(value, str):
        return [value] if value.strip() else []
    if not isinstance(value, (list, tuple, set)):
        return []
    return [signal for signal in value if isinstance(signal, str) and signal.strip()]


class ClassifierClient:
    """Loads a joblib model implementing predict([message]) and optional predict_proba."""

    external_processing = False

    def __init__(self, model_path: Path | None, timeout_seconds: float = 10.0) -> None:
        self._model_path = model_path
        self._timeout_seconds = timeout_seconds
        self._model: Any | None = None
        self._load_error: str | None = None

    @property
    def available(self) -> bool:
        return self._model is not None

    async def load(self) -> None:
        if self._model_path is None:
            self._load_error = "no classifier path configured"
            logger.warning("classifier unavailable: no model path configured")
            return
        try:
            model = await asyncio.to_thread(joblib.load, self._model_path)
            if not callable(getattr(model, "predict", None)):
                raise TypeError("loaded model does not expose predict")
            self._model = model
            self._load_error = None
            logger.info("classifier loaded")
        except Exception as exc:
            self._model = None
            self._load_error = type(exc).__name__
            logger.error(
                "classifier could not be loaded",
                extra={"error_type": type(exc).__name__},
            )

    async def classify(self, message: str) -> ClassifierPrediction:
        if self._model is None:
            raise ClassifierUnavailableError(self._load_error or "classifier is unavailable")
        try:
            return await asyncio.wait_for(
                asyncio.to_thread(self._predict, message),
                timeout=self._timeout_seconds,
            )
        except TimeoutError as exc:
            logger.error("classifier inference timed out")
            raise ClassifierUnavailableError("classifier inference timed out") from exc
        except Exception as exc:
            logger.error(
                "classifier inference failed",
                extra={"error_type": type(exc).__name__},
            )
            raise ClassifierUnavailableError("classifier inference failed") from exc

    def _predict(self, message: str) -> ClassifierPrediction:
        model = self._model
        output = model.predict([message])
        predicted_value = _first_scalar(output)

        model_score: float | None = None
        confidence_score: float | None = None
        signals: list[str] = []
        explicit_label = None

        if isinstance(predicted_value, dict):
            output_data = predicted_value
            explicit_label = output_data.get("label", output_data.get("classification"))
            predicted_value = explicit_label
            model_score = _finite_number(
                output_data.get("score", output_data.get("classifier_score"))
            )
            supplied_confidence = _finite_number(
                output_data.get("confidence_score", output_data.get("confidence"))
            )
            if supplied_confidence is not None and 0 <= supplied_confidence <= 1:
                confidence_score = supplied_confidence
            signals = _signal_list(
                output_data.get("signals", output_data.get("indicators", []))
            )

        label = normalize_model_label(predicted_value)
        if callable(getattr(model, "predict_proba", None)):
            probabilities = model.predict_proba([message])
            row = _first_row(probabilities)
            class_labels = list(getattr(model, "classes_", []))
            if row is not None:
                class_index = _class_index(class_labels, predicted_value, label)
                if class_index is not None and class_index < len(row):
                    probability = _finite_number(row[class_index])
                    if probability is not None and 0 <= probability <= 1:
                        confidence_score = probability
                        if model_score is None:
                            model_score = probability

        return ClassifierPrediction(
            label=label,
            score=model_score,
            confidence_score=confidence_score,
            signals=signals,
        )


def _first_row(value: Any) -> list[Any] | None:
    if hasattr(value, "tolist"):
        value = value.tolist()
    if not isinstance(value, (list, tuple)) or not value:
        return None
    row = value[0]
    return list(row) if isinstance(row, (list, tuple)) else None


def _class_index(classes: list[Any], predicted_value: Any, normalized_label: str) -> int | None:
    if not classes:
        return None
    for index, class_value in enumerate(classes):
        if class_value == predicted_value:
            return index
    for index, class_value in enumerate(classes):
        if normalize_model_label(class_value) == normalized_label:
            return index
    return None

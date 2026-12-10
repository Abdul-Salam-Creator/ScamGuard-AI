from __future__ import annotations

import asyncio
import time

import joblib
import pytest

from app.services.classifier_client import (
    ClassifierClient,
    ClassifierUnavailableError,
)


class FakeModel:
    classes_ = ["safe", "suspicious"]

    def predict(self, messages):
        assert len(messages) == 1
        return ["suspicious"]

    def predict_proba(self, messages):
        return [[0.08, 0.92]]


def test_joblib_adapter_preserves_prediction_signals_and_probability():
    client = ClassifierClient(model_path=None)
    client._model = FakeModel()
    result = client._predict("A sample message")
    assert result.label == "suspicious"
    assert result.score == 0.92
    assert result.confidence_score == 0.92
    assert result.signals == []


def test_model_with_signal_payload_preserves_raw_score_and_signals():
    class SignalModel:
        def predict(self, messages):
            return [{
                "label": "safe",
                "score": -0.24,
                "confidence_score": 0.91,
                "signals": ["model_signal"],
            }]

        def predict_proba(self, messages):
            return [[0.07, 0.93]]

        classes_ = ["safe", "suspicious"]

    client = ClassifierClient(model_path=None)
    client._model = SignalModel()
    result = client._predict("A sample message")
    assert result.label == "safe"
    assert result.score == -0.24
    assert result.confidence_score == 0.07
    assert result.signals == ["model_signal"]


def test_classifier_loads_joblib_model_from_configured_path(tmp_path):
    model_path = tmp_path / "model.joblib"
    joblib.dump(FakeModel(), model_path)
    client = ClassifierClient(model_path=model_path)
    asyncio.run(client.load())
    assert client.available
    result = asyncio.run(client.classify("A sample message"))
    assert result.label == "suspicious"
    assert result.confidence_score == 0.92


def test_classifier_inference_timeout_is_a_failure_not_a_safe_result():
    class SlowModel:
        def predict(self, messages):
            time.sleep(0.03)
            return ["safe"]

    client = ClassifierClient(model_path=None, timeout_seconds=0.001)
    client._model = SlowModel()
    with pytest.raises(ClassifierUnavailableError, match="timed out"):
        asyncio.run(client.classify("A sample message"))

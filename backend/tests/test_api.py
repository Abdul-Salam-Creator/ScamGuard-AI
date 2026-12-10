from __future__ import annotations

from fastapi.testclient import TestClient

from app.services.classifier_client import ClassifierPrediction
from tests.conftest import FakeLLM


def test_analyze_returns_classifier_result_and_request_id(client_factory):
    prediction = ClassifierPrediction(
        label="suspicious",
        score=0.94,
        confidence_score=0.94,
        signals=["urgent_payment_request"],
    )
    with client_factory(prediction) as client:
        response = client.post(
            "/api/v1/analyze",
            json={"message": "Pay an unexpected delivery fee"},
            headers={"X-Request-ID": "req_0123456789abcdef0123456789abcdef"},
        )
    assert response.status_code == 200
    payload = response.json()
    assert payload["request_id"] == "req_0123456789abcdef0123456789abcdef"
    assert payload["label"] == "suspicious"
    assert payload["confidence"] == "high"
    assert payload["classifier_score"] == 0.94
    assert payload["indicators"] == ["urgent_payment_request"]
    assert payload["reply"] == (
        "I have analyzed the message. Review the assessment above and verify "
        "unexpected requests independently."
    )
    assert response.headers["x-request-id"] == "req_0123456789abcdef0123456789abcdef"


def test_analyze_rejects_empty_and_whitespace_messages(client_factory):
    with client_factory() as client:
        empty = client.post("/api/v1/analyze", json={"message": ""})
        whitespace = client.post("/api/v1/analyze", json={"message": "  \n "})
    assert empty.status_code == 422
    assert whitespace.status_code == 422


def test_analyze_returns_conversational_reply_for_hello(client_factory):
    prediction = ClassifierPrediction("safe", 0.95, 0.95, ["simple_greeting"])
    llm = FakeLLM(available=True)
    with client_factory(prediction, llm=llm) as client:
        response = client.post("/api/v1/analyze", json={"message": "hello"})

    assert response.status_code == 200
    assert response.json()["label"] == "safe"
    assert response.json()["reply"] == "Hello! How can I help you today?"
    assert llm.calls == 0


def test_analyze_rejects_oversized_message(client_factory):
    with client_factory() as client:
        response = client.post("/api/v1/analyze", json={"message": "x" * 5001})
    assert response.status_code == 422


def test_classifier_failure_is_cautious_not_safe(client_factory):
    with client_factory(classifier_failure=True) as client:
        response = client.post("/api/v1/analyze", json={"message": "Check this message"})
    assert response.status_code == 200
    assert response.json()["label"] == "uncertain"
    assert response.json()["status"] == "degraded"


def test_health_reports_actual_loaded_components(client_factory):
    prediction = ClassifierPrediction("safe", 0.91, 0.91, [])
    with client_factory(prediction, llm=FakeLLM(available=False)) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "classifier": "available",
        "llm": "unavailable",
    }


def test_health_is_degraded_when_classifier_is_missing(client_factory):
    with client_factory(classifier_failure=True) as client:
        response = client.get("/api/v1/health")
    assert response.json()["status"] == "degraded"
    assert response.json()["classifier"] == "unavailable"


def test_health_describes_external_classifier_configuration(client_factory):
    with client_factory(
        ClassifierPrediction("safe", 0.91, 0.91, []),
        classifier_external_processing=True,
        classifier_provider="openai",
    ) as client:
        response = client.get("/api/v1/health?include_details=true")
    assert response.status_code == 200
    assert response.json()["details"]["classifier"]["guidance"] == (
        "OpenAI classifier is configured; provider credentials are checked during analysis."
    )


def test_health_names_groq_classifier_provider(client_factory):
    with client_factory(
        ClassifierPrediction("safe", 0.91, 0.91, []),
        classifier_external_processing=True,
        classifier_provider="groq",
    ) as client:
        response = client.get("/api/v1/health?include_details=true")
    assert response.status_code == 200
    assert response.json()["details"]["classifier"]["guidance"] == (
        "Groq classifier is configured; provider credentials are checked during analysis."
    )


def test_health_includes_readiness_details_when_requested(client_factory):
    with client_factory(classifier_failure=True) as client:
        response = client.get("/api/v1/health?include_details=true")
    assert response.status_code == 200
    assert response.json()["details"] == {
        "classifier": {
            "available": False,
            "guidance": "Configure CLASSIFIER_PATH with a compatible trusted model.",
        },
        "llm": {
            "available": False,
            "guidance": "LLM explanations are optional; configure a provider to enable them.",
        },
    }


def test_rate_limit_returns_429_and_request_id(client_factory):
    with client_factory(
        ClassifierPrediction("safe", 0.91, 0.91, []),
        rate_limit=1,
    ) as client:
        first = client.post("/api/v1/analyze", json={"message": "First request"})
        second = client.post("/api/v1/analyze", json={"message": "Second request"})
    assert first.status_code == 200
    assert second.status_code == 429
    assert second.headers.get("x-request-id")
    assert second.headers["retry-after"] == "60"


def test_oversized_raw_request_body_is_rejected(client_factory, settings):
    from app.main import create_app
    from tests.conftest import FakeClassifier

    limited_settings = settings.model_copy(update={"max_request_bytes": 1024})
    app = create_app(
        limited_settings,
        classifier=FakeClassifier(
            prediction=ClassifierPrediction("safe", 0.91, 0.91, [])
        ),
    )
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze",
            content=b'{"message":"' + b"x" * 1500 + b'"}',
            headers={"content-type": "application/json"},
        )
    assert response.status_code == 413
    assert response.headers.get("x-request-id")


def test_llm_failure_falls_back_to_classifier_based_explanation(client_factory):
    class BrokenLLM(FakeLLM):
        async def explain(self, **kwargs):
            raise RuntimeError("provider unavailable")

    prediction = ClassifierPrediction("suspicious", 0.94, 0.94, ["link_present"])
    with client_factory(prediction, llm=BrokenLLM(available=True)) as client:
        response = client.post("/api/v1/analyze", json={"message": "A message"})
    assert response.status_code == 200
    assert response.json()["label"] == "suspicious"
    assert response.json()["external_processing"] is True
    assert "link present" in response.json()["explanation"]


def test_malformed_llm_response_falls_back_to_deterministic_explanation(client_factory):
    class MalformedLLM(FakeLLM):
        async def explain(self, **kwargs):
            return {"explanation": "Incomplete response"}

    prediction = ClassifierPrediction("safe", 0.94, 0.94, ["known_sender_pattern"])
    with client_factory(prediction, llm=MalformedLLM(available=True)) as client:
        response = client.post("/api/v1/analyze", json={"message": "A message"})
    assert response.status_code == 200
    assert response.json()["label"] == "safe"
    assert response.json()["external_processing"] is True
    assert "known sender pattern" in response.json()["explanation"]

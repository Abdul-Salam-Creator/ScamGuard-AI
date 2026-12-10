from __future__ import annotations

import asyncio

from app.graph.workflow import analyze, build_workflow
from app.graph.nodes.validate_output import make_validate_output_node
from app.services.classifier_client import ClassifierPrediction
from app.config.settings import Settings
from tests.conftest import FakeClassifier, FakeLLM


def test_graph_uses_llm_for_explanation_but_keeps_classifier_label():
    classifier = FakeClassifier(
        prediction=ClassifierPrediction(
            label="safe",
            score=0.93,
            confidence_score=0.93,
            signals=["known_sender_pattern"],
        )
    )
    llm = FakeLLM(available=True, label_override="suspicious")
    graph = build_workflow(Settings(_env_file=None), classifier, llm)
    result = asyncio.run(analyze(graph, request_id="req_test", message="A normal update"))
    assert result["label"] == "safe"
    assert result["confidence"] == "high"
    assert result["reply"] == "I reviewed the message for you."
    assert result["external_processing"] is True
    assert llm.calls == 1


def test_graph_gives_grounded_answer_for_greeting_without_llm_hallucination():
    class HallucinatingLLM(FakeLLM):
        async def explain(self, **kwargs):
            self.calls += 1
            from app.services.llm_client import ExplanationDraft

            return ExplanationDraft(
                explanation="The message includes an email address and is safe.",
                verification_advice="Trust the sender.",
                reply="A made-up conversational reply.",
            )

    classifier = FakeClassifier(
        prediction=ClassifierPrediction(
            label="safe",
            score=0.95,
            confidence_score=0.95,
            signals=["simple_greeting"],
        )
    )
    llm = HallucinatingLLM(available=True)
    graph = build_workflow(Settings(_env_file=None), classifier, llm)

    result = asyncio.run(analyze(graph, request_id="req_test", message="Hello!"))

    assert result["label"] == "safe"
    assert result["explanation"] == (
        "This is a simple greeting with no scam indicators in the text provided. "
        "A greeting alone cannot verify who sent it."
    )
    assert result["reply"] == "Hello! How can I help you today?"
    assert "email address" not in result["explanation"]
    assert llm.calls == 0


def test_graph_returns_uncertain_when_classifier_has_low_confidence():
    classifier = FakeClassifier(
        prediction=ClassifierPrediction(
            label="suspicious",
            score=0.54,
            confidence_score=0.54,
            signals=["link_present"],
        )
    )
    graph = build_workflow(Settings(_env_file=None), classifier, FakeLLM(available=True))
    result = asyncio.run(analyze(graph, request_id="req_test", message="Please review this"))
    assert result["label"] == "uncertain"
    assert result["confidence"] == "low"
    assert "could not confidently assess" in result["reply"]
    assert result["external_processing"] is False


def test_graph_classifier_failure_uses_explicit_uncertain_fallback():
    classifier = FakeClassifier(failure=True, external_processing=True)
    graph = build_workflow(Settings(_env_file=None), classifier, FakeLLM())
    result = asyncio.run(analyze(graph, request_id="req_test", message="Some text"))
    assert result["label"] == "uncertain"
    assert result["status"] == "degraded"
    assert "could not analyze" in result["reply"]
    assert result["classifier_score"] is None
    assert "could not be analyzed" in result["explanation"]
    assert result["external_processing"] is True


def test_output_validation_rejects_unknown_labels():
    validate = make_validate_output_node()
    invalid_state = {
        "request_id": "req_test",
        "label": "malicious",
        "confidence": "high",
        "classifier_score": 0.99,
        "confidence_score": 0.99,
        "explanation": "An explanation",
        "reply": "A reply",
        "indicators": [],
        "status": "ok",
        "external_processing": False,
    }
    try:
        validate(invalid_state)
    except Exception as exc:
        assert "label" in str(exc)
    else:
        raise AssertionError("invalid output label passed validation")

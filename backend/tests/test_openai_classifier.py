from __future__ import annotations

import asyncio

from app.config.settings import Settings
from app.services.classifier_client import ClassifierUnavailableError
from app.services.openai_classifier import (
    ClassificationDraft,
    OpenAIClassifierClient,
)


def test_openai_classifier_returns_prediction_and_redacts_message(monkeypatch):
    class FakeStructuredModel:
        messages = []

        async def ainvoke(self, messages):
            self.messages = messages
            return ClassificationDraft(
                label="suspicious",
                confidence_score=0.91,
                signals=["urgent payment request"],
            )

    structured_model = FakeStructuredModel()

    class FakeChatOpenAI:
        def __init__(self, **kwargs):
            self.kwargs = kwargs

        def with_structured_output(self, schema):
            assert schema is ClassificationDraft
            return structured_model

    monkeypatch.setattr(
        "app.services.chat_model.ChatOpenAI",
        FakeChatOpenAI,
    )
    settings = Settings(
        _env_file=None,
        classifier_provider="openai",
        llm_api_key="test-key",
        llm_model="gpt-4o-mini",
    )
    classifier = OpenAIClassifierClient(settings)

    prediction = asyncio.run(
        classifier.classify(
            "Pay now, email me at user@example.com, or visit https://example.com"
        )
    )

    assert prediction.label == "suspicious"
    assert prediction.confidence_score == 0.91
    assert prediction.signals == ["urgent payment request"]
    assert prediction.external_processing is True
    sent_messages = str(structured_model.messages)
    assert "user@example.com" not in sent_messages
    assert "https://example.com" not in sent_messages
    assert "[email omitted]" in sent_messages
    assert "[link omitted]" in sent_messages


def test_groq_classifier_uses_groq_api_endpoint(monkeypatch):
    class FakeStructuredModel:
        async def ainvoke(self, messages):
            return ClassificationDraft(
                label="uncertain",
                confidence_score=0.5,
                signals=[],
            )

    class FakeChatOpenAI:
        kwargs = None

        def __init__(self, **kwargs):
            self.kwargs = kwargs
            FakeChatOpenAI.kwargs = kwargs

        def with_structured_output(self, schema):
            assert schema is ClassificationDraft
            return FakeStructuredModel()

    monkeypatch.setattr("app.services.chat_model.ChatOpenAI", FakeChatOpenAI)
    settings = Settings(
        _env_file=None,
        classifier_provider="groq",
        llm_api_key="test-key",
        llm_model="openai/gpt-oss-20b",
    )

    classifier = OpenAIClassifierClient(settings)

    assert classifier.available is True
    assert FakeChatOpenAI.kwargs["base_url"] == "https://api.groq.com/openai/v1"


def test_openai_classifier_requires_configured_credentials():
    settings = Settings(_env_file=None, classifier_provider="openai")
    classifier = OpenAIClassifierClient(settings)

    assert classifier.available is False
    try:
        asyncio.run(classifier.classify("A message"))
    except ClassifierUnavailableError as exc:
        assert "API key or model is missing" in str(exc)
    else:
        raise AssertionError("an unconfigured classifier was used")


def test_openai_authentication_failure_marks_classifier_unavailable(monkeypatch):
    class OpenAIAuthenticationError(Exception):
        pass

    class FakeStructuredModel:
        async def ainvoke(self, messages):
            raise OpenAIAuthenticationError("rejected")

    class FakeChatOpenAI:
        def __init__(self, **kwargs):
            pass

        def with_structured_output(self, schema):
            return FakeStructuredModel()

    monkeypatch.setattr(
        "app.services.chat_model.ChatOpenAI",
        FakeChatOpenAI,
    )
    settings = Settings(
        _env_file=None,
        classifier_provider="openai",
        llm_api_key="test-key",
        llm_model="gpt-4o-mini",
    )
    classifier = OpenAIClassifierClient(settings)

    try:
        asyncio.run(classifier.classify("A message"))
    except ClassifierUnavailableError as exc:
        assert exc.code == "authentication"
        assert "provider rejected the configured API key" in str(exc)
    else:
        raise AssertionError("authentication failure was not surfaced")

    assert classifier.available is False

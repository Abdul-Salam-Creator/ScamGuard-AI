from __future__ import annotations

from app.config.settings import Settings
from app.services.llm_client import LLMClient
from app.services.llm_client import redact_for_external_processing


def test_groq_explanation_client_uses_groq_api_endpoint(monkeypatch):
    class FakeStructuredModel:
        pass

    class FakeChatOpenAI:
        kwargs = None

        def __init__(self, **kwargs):
            FakeChatOpenAI.kwargs = kwargs

        def with_structured_output(self, schema):
            return FakeStructuredModel()

    monkeypatch.setattr("app.services.chat_model.ChatOpenAI", FakeChatOpenAI)
    client = LLMClient(
        Settings(
            _env_file=None,
            llm_provider="groq",
            llm_api_key="test-key",
            llm_model="openai/gpt-oss-20b",
        )
    )

    assert client.available is True
    assert FakeChatOpenAI.kwargs["base_url"] == "https://api.groq.com/openai/v1"


def test_external_llm_redaction_removes_contact_details_and_urls():
    message = "Email me at person@example.com or call +1 (555) 123-4567, link https://example.com/a?q=secret"
    redacted = redact_for_external_processing(message)
    assert "person@example.com" not in redacted
    assert "555" not in redacted
    assert "https://" not in redacted
    assert "[email omitted]" in redacted
    assert "[phone omitted]" in redacted
    assert "[link omitted]" in redacted

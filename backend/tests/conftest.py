from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

import pytest
from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app
from app.services.classifier_client import ClassifierPrediction


@dataclass
class FakeClassifier:
    prediction: ClassifierPrediction | None = None
    failure: bool = False
    external_processing: bool = False

    @property
    def available(self) -> bool:
        return not self.failure

    async def load(self) -> None:
        return None

    async def classify(self, message: str) -> ClassifierPrediction:
        if self.failure:
            raise RuntimeError("test classifier failure")
        assert self.prediction is not None
        return self.prediction


class FakeLLM:
    def __init__(self, *, available: bool = False, label_override: str | None = None):
        self.available = available
        self.label_override = label_override
        self.calls = 0

    async def explain(self, **kwargs: Any):
        self.calls += 1
        from app.services.llm_client import ExplanationDraft

        return ExplanationDraft.model_validate(
            {
                "explanation": f"Explanation for {kwargs['final_label']}.",
                "verification_advice": "Verify through an independently trusted channel.",
                "reply": "I reviewed the message for you.",
                "label": self.label_override,
            }
        )


@pytest.fixture
def settings() -> Settings:
    return Settings(
        _env_file=None,
        cors_origins=["http://localhost:5173"],
        rate_limit_per_minute=30,
    )


@pytest.fixture
def client_factory(settings: Settings):
    def create(
        prediction: ClassifierPrediction | None = None,
        *,
        classifier_failure: bool = False,
        classifier_external_processing: bool = False,
        llm: FakeLLM | None = None,
        rate_limit: int | None = None,
        classifier_provider: Literal["local", "openai", "groq"] | None = None,
    ) -> TestClient:
        active_settings = settings.model_copy(
            update={
                "rate_limit_per_minute": rate_limit or settings.rate_limit_per_minute,
                **(
                    {"classifier_provider": classifier_provider}
                    if classifier_provider is not None
                    else {}
                ),
            }
        )
        classifier = FakeClassifier(
            prediction=prediction,
            failure=classifier_failure,
            external_processing=classifier_external_processing,
        )
        app = create_app(active_settings, classifier=classifier, llm=llm or FakeLLM())
        return TestClient(app)

    return create

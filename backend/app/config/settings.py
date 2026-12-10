from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: str = "development"
    api_host: str = "127.0.0.1"
    api_port: int = Field(default=8000, ge=1, le=65535)
    frontend_url: str = "http://localhost:5173"
    cors_origins: list[str] = Field(default_factory=list)

    llm_provider: Literal["", "openai", "groq"] = ""
    llm_api_key: str = ""
    llm_model: str = ""
    llm_timeout_seconds: float = Field(default=12.0, gt=0, le=60)

    classifier_provider: Literal["local", "openai", "groq"] = "local"
    classifier_path: str = ""
    classifier_timeout_seconds: float = Field(default=10.0, gt=0, le=120)
    low_confidence_threshold: float = Field(default=0.60, ge=0, le=1)
    high_confidence_threshold: float = Field(default=0.80, ge=0, le=1)

    max_message_length: int = Field(default=5000, ge=1, le=5000)
    max_request_bytes: int = Field(default=24_000, ge=1024, le=1_000_000)
    rate_limit_per_minute: int = Field(default=30, ge=1, le=10_000)

    @field_validator("cors_origins")
    @classmethod
    def normalize_cors_origins(cls, origins: list[str]) -> list[str]:
        normalized = [origin.strip().rstrip("/") for origin in origins if origin.strip()]
        if "*" in normalized:
            raise ValueError("wildcard CORS origins are not permitted")
        return normalized

    @model_validator(mode="after")
    def confidence_thresholds_must_be_ordered(self) -> Settings:
        if self.low_confidence_threshold > self.high_confidence_threshold:
            raise ValueError(
                "LOW_CONFIDENCE_THRESHOLD must be less than or equal to "
                "HIGH_CONFIDENCE_THRESHOLD"
            )
        if not self.cors_origins:
            self.cors_origins = [self.frontend_url.rstrip("/")]
            if self.frontend_url.rstrip("/") == "http://localhost:5173":
                self.cors_origins.append("http://127.0.0.1:5173")
        return self

    @property
    def resolved_classifier_path(self) -> Path | None:
        if not self.classifier_path.strip():
            return None
        path = Path(self.classifier_path).expanduser()
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        return path.resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()

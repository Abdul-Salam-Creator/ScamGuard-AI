from __future__ import annotations

from typing import Literal

from langchain_openai import ChatOpenAI

ChatProvider = Literal["openai", "groq"]

GROQ_BASE_URL = "https://api.groq.com/openai/v1"


def create_chat_model(
    *,
    provider: ChatProvider,
    api_key: str,
    model: str,
    timeout_seconds: float,
) -> ChatOpenAI:
    return ChatOpenAI(
        api_key=api_key,
        model=model,
        temperature=0,
        timeout=timeout_seconds,
        max_retries=1,
        base_url=GROQ_BASE_URL if provider == "groq" else None,
    )

from __future__ import annotations

import asyncio
import logging
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse, Response

from app.api.routes import router
from app.config.settings import Settings, get_settings
from app.graph.workflow import build_workflow
from app.services.classifier_client import ClassifierClient, ClassifierProtocol
from app.services.llm_client import LLMClient
from app.services.openai_classifier import OpenAIClassifierClient
from app.utils.logging import configure_logging, request_id_context

logger = configure_logging()


class RequestSecurityMiddleware:
    def __init__(self, app: Any, settings: Settings) -> None:
        self.app = app
        self.max_request_bytes = settings.max_request_bytes
        self.rate_limit = settings.rate_limit_per_minute
        self._requests: dict[str, deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = self._request_id(scope)
        token = request_id_context.set(request_id)
        scope.setdefault("state", {})["request_id"] = request_id
        started = time.monotonic()
        status_code = 500
        client = scope.get("client")
        client_key = client[0] if client else "unknown"

        async def send_with_context(message: dict[str, Any]) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
                headers = list(message.get("headers", []))
                headers.append((b"x-request-id", request_id.encode("ascii")))
                message["headers"] = headers
            await send(message)

        try:
            if scope.get("method") == "POST" and scope.get("path") == "/api/v1/analyze":
                if not await self._consume_rate_slot(client_key):
                    response = JSONResponse(
                        status_code=429,
                        content={"detail": "Rate limit exceeded. Please try again shortly."},
                        headers={"Retry-After": "60"},
                    )
                    await response(scope, receive, send_with_context)
                    return

                content_length = _header(scope, b"content-length")
                if content_length and _valid_length_exceeds(content_length, self.max_request_bytes):
                    await self._too_large(scope, receive, send_with_context, request_id)
                    return

                body = bytearray()
                more_body = True
                while more_body:
                    message = await receive()
                    if message["type"] == "http.disconnect":
                        return
                    body.extend(message.get("body", b""))
                    if len(body) > self.max_request_bytes:
                        await self._too_large(scope, receive, send_with_context, request_id)
                        return
                    more_body = message.get("more_body", False)
                replayed = False

                async def replay_body() -> dict[str, Any]:
                    nonlocal replayed
                    if replayed:
                        return {"type": "http.request", "body": b"", "more_body": False}
                    replayed = True
                    return {"type": "http.request", "body": bytes(body), "more_body": False}

                await self.app(scope, replay_body, send_with_context)
            else:
                await self.app(scope, receive, send_with_context)
        finally:
            duration_ms = round((time.monotonic() - started) * 1000, 2)
            logger.info(
                "http request completed",
                extra={
                    "method": scope.get("method"),
                    "path": scope.get("path"),
                    "status_code": status_code,
                    "duration_ms": duration_ms,
                },
            )
            request_id_context.reset(token)

    async def _consume_rate_slot(self, client_key: str) -> bool:
        now = time.monotonic()
        cutoff = now - 60
        async with self._lock:
            timestamps = self._requests[client_key]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= self.rate_limit:
                return False
            timestamps.append(now)
            if len(self._requests) > 10_000:
                for key in list(self._requests):
                    if not self._requests[key] or self._requests[key][0] <= cutoff:
                        self._requests.pop(key, None)
            return True

    @staticmethod
    async def _too_large(scope: dict[str, Any], receive: Any, send: Any, request_id: str) -> None:
        response = JSONResponse(
            status_code=413,
            content={"detail": "Request body exceeds the configured size limit."},
            headers={"X-Request-ID": request_id},
        )
        await response(scope, receive, send)

    @staticmethod
    def _request_id(scope: dict[str, Any]) -> str:
        incoming = _header(scope, b"x-request-id")
        if (
            incoming
            and len(incoming) == 36
            and incoming.startswith("req_")
            and all(character in "0123456789abcdef" for character in incoming[4:])
        ):
            return incoming
        return f"req_{uuid.uuid4().hex}"


def _header(scope: dict[str, Any], key: bytes) -> str | None:
    for name, value in scope.get("headers", []):
        if name.lower() == key:
            try:
                return value.decode("ascii")
            except UnicodeDecodeError:
                return None
    return None


def _valid_length_exceeds(value: str, maximum: int) -> bool:
    try:
        return int(value) > maximum
    except ValueError:
        return False


def create_app(
    settings: Settings | None = None,
    *,
    classifier: ClassifierProtocol | None = None,
    llm: LLMClient | None = None,
) -> FastAPI:
    app_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if classifier is not None:
            active_classifier = classifier
        elif app_settings.classifier_provider in {"openai", "groq"}:
            active_classifier = OpenAIClassifierClient(app_settings)
        else:
            active_classifier = ClassifierClient(
                app_settings.resolved_classifier_path,
                timeout_seconds=app_settings.classifier_timeout_seconds,
            )
        await active_classifier.load()
        active_llm = llm or LLMClient(app_settings)
        app.state.classifier = active_classifier
        app.state.classifier_provider = app_settings.classifier_provider
        app.state.llm = active_llm
        app.state.workflow = build_workflow(
            app_settings,
            active_classifier,
            active_llm,
        )
        yield

    application = FastAPI(
        title="ScamGuard API",
        description="Scam message classification and constrained explanations.",
        version="1.0.0",
        lifespan=lifespan,
    )
    application.add_middleware(RequestSecurityMiddleware, settings=app_settings)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )
    application.include_router(router)
    return application


app = create_app()

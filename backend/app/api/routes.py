from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.api.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    HealthComponentDetails,
    HealthDetails,
    HealthResponse,
)
from app.graph.workflow import analyze

logger = logging.getLogger("scamguard.api")
router = APIRouter(prefix="/api/v1")


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    responses={413: {"description": "Request body too large"}, 429: {"description": "Rate limit exceeded"}},
)
async def analyze_message(payload: AnalyzeRequest, request: Request) -> AnalyzeResponse:
    try:
        result = await analyze(
            request.app.state.workflow,
            request_id=request.state.request_id,
            message=payload.message,
        )
        response = AnalyzeResponse.model_validate(result)
        logger.info(
            "message analysis completed",
            extra={"label": response.label, "status_code": status.HTTP_200_OK},
        )
        return response
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(
            "analysis workflow failed",
            extra={"error_type": type(exc).__name__},
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Analysis could not be completed. Please try again.",
        ) from exc


@router.get("/health", response_model=HealthResponse, response_model_exclude_none=True)
async def health(
    request: Request,
    include_details: bool = Query(
        default=False,
        description="Include readiness guidance for the classifier and optional LLM.",
    ),
) -> HealthResponse:
    classifier_available = bool(request.app.state.classifier.available)
    external_classifier = request.app.state.classifier.external_processing
    llm_available = bool(request.app.state.llm.available)
    if external_classifier:
        classifier_provider = request.app.state.classifier_provider
        provider_name = "Groq" if classifier_provider == "groq" else "OpenAI"
        classifier_guidance = (
            f"{provider_name} classifier is configured; provider credentials are checked during analysis."
            if classifier_available
            else f"{provider_name} classifier is unavailable. Check LLM_API_KEY and LLM_MODEL."
        )
    else:
        classifier_guidance = (
            "A compatible local classifier model is loaded."
            if classifier_available
            else "Configure CLASSIFIER_PATH with a compatible trusted model."
        )
    return HealthResponse(
        status="healthy" if classifier_available else "degraded",
        classifier="available" if classifier_available else "unavailable",
        llm="available" if llm_available else "unavailable",
        details=(
            HealthDetails(
                classifier=HealthComponentDetails(
                    available=classifier_available,
                    guidance=classifier_guidance,
                ),
                llm=HealthComponentDetails(
                    available=llm_available,
                    guidance=(
                        "LLM explanations are configured."
                        if llm_available
                        else "LLM explanations are optional; configure a provider to enable them."
                    ),
                ),
            )
            if include_details
            else None
        ),
    )

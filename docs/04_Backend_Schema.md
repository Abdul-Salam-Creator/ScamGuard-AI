# ScamGuard - Backend Schema

This document describes the current HTTP and workflow data contracts. The backend does not use a persistent database; request and workflow state exists only while a request is processed.

## 1. Analyze request

`POST /api/v1/analyze`

```json
{
  "message": "Your parcel is held. Pay the fee at example.invalid"
}
```

| Field | Type | Constraints |
|---|---|---|
| `message` | string | Required, non-empty after trimming, maximum 5,000 characters. |

Unknown request fields are rejected. The request size middleware also enforces a configurable byte limit (24,000 bytes by default).

## 2. Analyze response

Successful and degraded classifier outcomes use HTTP 200 and this response shape:

```json
{
  "request_id": "req_0123456789abcdef0123456789abcdef",
  "label": "suspicious",
  "confidence": "high",
  "classifier_score": 0.94,
  "confidence_score": 0.94,
  "explanation": "The classifier identified suspicious indicators. Verify independently.",
  "reply": "Review the assessment and verify unexpected requests independently.",
  "indicators": ["urgent_payment_request"],
  "status": "ok",
  "external_processing": false
}
```

| Field | Type | Meaning |
|---|---|---|
| `request_id` | string | Request correlation ID, also returned as `X-Request-ID`. |
| `label` | enum | `safe`, `suspicious`, or `uncertain`; policy output, not raw model output. |
| `confidence` | enum | `high`, `medium`, `low`, or `unknown`. |
| `classifier_score` | number or null | Classifier score, when supplied. |
| `confidence_score` | number or null | Numeric confidence in the inclusive range 0 to 1. |
| `explanation` | string | Validated explanation, maximum 2,000 characters. |
| `reply` | string | User-facing conversational reply, maximum 1,000 characters. |
| `indicators` | string array | Classifier-provided evidence labels; may be empty. |
| `status` | enum | `ok` or `degraded`. |
| `external_processing` | boolean | Whether an external provider was used/attempted. |

## 3. Health response

`GET /api/v1/health` returns:

```json
{
  "status": "healthy",
  "classifier": "available",
  "llm": "available"
}
```

`status` is `healthy` or `degraded`; component states are `available` or `unavailable`. `?include_details=true` adds `details.classifier` and `details.llm`, each containing an `available` boolean and guidance string. For external providers, `available` means configured/initialized; provider credentials are exercised during analysis, not by health checks.

## 4. Error behavior

| HTTP status | Cause |
|---|---|
| 400 | Request rejected by an application validation rule, where applicable. |
| 413 | Request exceeds the configured body-size limit. |
| 422 | Invalid JSON/schema, blank message, or field validation failure. |
| 429 | Per-client rate limit exceeded; response includes `Retry-After`. |
| 500 | Unexpected workflow or response-validation failure. |

Errors include a request ID header. A classifier failure is normally returned as a validated `uncertain`/`degraded` response rather than a Safe label.

## 5. Workflow state

The LangGraph `WorkflowState` is an in-memory typed mapping. It may contain:

- Input: `request_id`, `message`.
- Classifier: `prediction`, `classifier_error`, `classifier_error_type`, `classifier_error_code`.
- Policy: `original_label`, `classifier_score`, `confidence_score`, `confidence`, `label`, `indicators`, `status`, `external_processing`.
- Explanation/output: `explanation`, `reply`, `output`.

The validated `AnalyzeResponse` schema is the final API boundary. No workflow state is written to a database.

## 6. Configuration data

Pydantic Settings reads environment values and `backend/.env`. Main setting groups include API bind/CORS, classifier selection/path/timeouts, confidence thresholds, optional LLM provider/model/timeouts, message/body limits, and rate limit. See [Technical Requirements](./02_TRD.md) for defaults and limits. Secrets must be managed outside source control.

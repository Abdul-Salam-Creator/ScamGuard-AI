# ScamGuard - Low-Level Design

## 1. Frontend implementation

### Routing and shell

`src/App.tsx` lazily loads the public landing page and workspace pages. `/app` is nested under `AppShell`; the child routes are Overview, Scanner, History, Insights, and Settings. Toasts are rendered at the application root.

### API client

`src/api.ts` creates an Axios client using `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`) and a 20-second timeout. `analyzeMessage()` posts JSON to `/analyze`, normalizes supported response fields into `AnalysisResult`, records online/offline status, and converts network/HTTP failures into explicit messages. Unknown labels normalize to Uncertain.

### Scan submission and local history

`src/pages/Scanner.tsx` trims input, validates it in the UI, captures an ISO timestamp when the user submits, and calls `analyzeMessage()`. On success, if `scamguard-retain-history` is not `false`, it writes a record:

```ts
{
  id: string;
  classification: "SAFE" | "SUSPICIOUS" | "UNCERTAIN";
  confidence: number | null;
  source: "SMS" | "WhatsApp";
  createdAt: string; // ISO-8601
}
```

The `scamguard-history` local-storage key contains up to 100 newest records. Message text, explanation, reply, and indicators are not written to this history record.

`src/data.ts` validates persisted records, ignores invalid timestamps, formats timestamps in the browser locale/timezone with seconds, and includes the timezone abbreviation/offset.

### Overview calculations

`src/pages/Dashboard.tsx` reads local history at render time:

- Summary cards count saved records by classification.
- Percentages use saved-record total as the denominator.
- The activity series groups saved records by local calendar date over the last seven days.
- The risk chart uses Safe/Suspicious/Uncertain counts and percentages.
- Recent rows show the latest four records with localized timestamps.
- When history is empty, static sample figures/history are displayed and labeled as sample data.

The dashboard reflects local history, not a server-wide account total. Since local history is capped, analytics describe the records retained on that device.

## 2. Backend request handling

### Request middleware

`app.main.RequestSecurityMiddleware`:

- Creates or accepts a request ID in the expected `req_` plus 32-hex format.
- Adds `X-Request-ID` to HTTP responses.
- Enforces the in-memory per-client analysis rate limit.
- Reads and bounds the request body before passing it on.
- Logs method, path, status, duration, and request metadata without logging message contents.

CORSMiddleware permits configured origins, methods, and headers. Wildcard origins are rejected by settings validation.

### Workflow nodes

The workflow is assembled in `app.graph.workflow.build_workflow()`:

```text
START
  -> validate_input
  -> classify
       -> fallback (classifier error)
       -> policy
            -> explain (high confidence and definitive label)
            -> cautious (otherwise)
  -> validate_output
  -> END
```

- `validate_input`: validates and trims the message, then enforces the configured length.
- `classify`: calls the selected `ClassifierProtocol`; catches classifier errors and marks the state for fallback.
- `policy`: maps numeric score to high/medium/low/unknown. Safe/Suspicious is retained only at high confidence; other cases become Uncertain.
- `explain`: handles simple greetings, uses deterministic explanation when no LLM is available, or requests a constrained structured explanation. LLM failure falls back to deterministic text.
- `cautious`: provides a verification-focused explanation for uncertain results.
- `fallback`: returns an Uncertain/degraded result if classification failed.
- `validate_output`: validates the final state against `AnalyzeResponse`.

### Classifier clients

- `ClassifierClient` loads a trusted joblib model exposing `predict([message])`. `predict_proba` and `classes_` are used when available for confidence.
- `OpenAIClassifierClient` supports configured OpenAI or Groq models through the OpenAI-compatible integration and validates structured classification output.
- Labels are normalized to Safe, Suspicious, or Uncertain. Unknown model output is not treated as Safe.

### Optional explanation client

`LLMClient` validates structured explanation fields. Its prompt treats submitted message text as untrusted data and instructs the model not to change the classifier label or invent link/sender facts. Email addresses, URLs, and phone-like sequences are pattern-redacted before external processing.

## 3. API validation and status behavior

- `AnalyzeRequest` rejects extra fields, empty/whitespace text, and text over the configured length.
- `AnalyzeResponse` constrains label, confidence, status, explanation/reply lengths, and numeric confidence range.
- Middleware can return 413 or 429 before analysis.
- FastAPI/Pydantic validation returns 422.
- Unexpected route/workflow failures return a generic 500 response; detailed content is not returned to the caller.
- Classifier failures normally produce an HTTP 200 response with `label: uncertain` and `status: degraded`.

## 4. Configuration and tests

Settings are defined in `backend/app/config/settings.py`, loaded from environment and `backend/.env`, and validated at startup. Provider secrets should be supplied through local ignored environment files or hosting-platform secret stores, never documentation.

Backend tests are under `backend/tests/` and cover policy, classifier adapters, LLM behavior, graph flow, API validation, health, request IDs, body limits, and rate limits. Run them with `python -m pytest` from `backend/`.

# ScamGuard - High-Level Design

## 1. System context

```text
+----------------------------+
| User browser               |
| React / TypeScript / Vite  |
|                            |
| Scanner, Overview, History |
| Local result metadata      |
+-------------+--------------+
              | POST /api/v1/analyze
              | GET /api/v1/health
              v
+----------------------------+
| FastAPI service            |
| Validation, CORS, limits,  |
| request IDs, API schemas   |
+-------------+--------------+
              |
              v
+----------------------------+
| LangGraph analysis flow    |
| Validate -> Classify       |
| -> Policy -> Explain       |
| -> Validate output         |
+------+---------------------+
       |                       |
       v                       v
 Local trusted model      OpenAI/Groq provider
 or external classifier   (when configured)
                               |
                               v
                       Optional explanation LLM
```

The frontend and backend are separately runnable services. In local development, the browser talks directly to the configured API origin. The backend has no persistent database in the current implementation.

## 2. Component responsibilities

### Frontend

- `src/App.tsx`: routes, lazy-loaded pages, theme initialization, and toasts.
- `src/pages/Scanner.tsx`: collects input, calls the analysis API, renders results, and optionally saves result metadata.
- `src/api.ts`: API client, response normalization, and user-facing API errors.
- `src/pages/Dashboard.tsx`: local-history counters, activity chart, risk distribution, and recent analyses; sample values are used only when there is no saved history.
- `src/data.ts`: local history validation/retention and local date/time formatting.
- `src/pages/History.tsx` and `src/pages/Settings.tsx`: local history and privacy controls.

### Backend

- `app.main`: creates FastAPI, loads configured clients, applies CORS and request-security middleware, and registers routes.
- `app.api`: HTTP routes and Pydantic contracts.
- `app.graph`: analysis workflow, policy, explanation, and fallback nodes.
- `app.services`: local or external classifier clients and optional explanation client.
- `app.config`: validated environment-backed settings.

## 3. Analysis sequence

1. User submits message text in the scanner.
2. Frontend posts `{ "message": "..." }` to `/api/v1/analyze`.
3. Middleware assigns/carries a request ID and enforces request size and rate limits.
4. Pydantic validates the request.
5. LangGraph validates the message, invokes the classifier, and applies confidence policy.
6. If the classifier fails, the workflow produces a cautious Uncertain response.
7. If the policy outcome is definitive and confidence is high, an optional explanation path runs. Otherwise a cautious deterministic explanation is used.
8. Output is validated against `AnalyzeResponse` and returned to the frontend.
9. The frontend displays the result and, if history retention is on, saves classification, confidence, source, and timestamp only.
10. The overview derives its counts and charts from saved browser history.

## 4. Classification and explanation boundaries

The configured classifier is the only source of the classification label. The policy accepts Safe or Suspicious only when confidence reaches the configured high threshold (0.80 by default); other labels/scores become Uncertain. The language model writes explanatory text and a reply and is instructed not to change the label.

The local model adapter loads a trusted joblib artifact. External classification and explanation providers are optional. Before external calls, the backend applies pattern-based redaction to email addresses, URLs, and phone-like sequences and sets `external_processing` in the response when appropriate.

## 5. Data ownership and persistence

- API messages and workflow state are in-memory for request processing and are not persisted by the backend.
- Application logs record request metadata and error types, not submitted message text.
- The browser stores up to 100 result metadata entries in local storage. Users can disable or clear this data.
- The system clock and browser timezone supply the timestamp used by the frontend.

## 6. Deployment boundary

The frontend can be deployed from the repository root (Vercel configuration is present). The backend can be deployed from `backend/` (Railway Dockerfile is present). Production setup must configure the frontend API URL, exact CORS origins, model/provider settings, secrets, TLS, and deployment-appropriate shared rate limiting.

## 7. Failure and degradation

- API unavailable: frontend shows an explicit connection error.
- Invalid request: API returns validation errors.
- Classifier unavailable or confidence inadequate: response is Uncertain, never Safe by fallback.
- Explanation provider unavailable: a deterministic classifier-based explanation is used where the workflow supports it.
- Health endpoint indicates configuration/readiness; it does not prove a remote provider call will succeed.

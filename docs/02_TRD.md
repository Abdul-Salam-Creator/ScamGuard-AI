# ScamGuard - Technical Requirements Document

## 1. System components

### Frontend

- React 18, TypeScript, Vite, and React Router.
- Axios for API requests.
- Recharts for overview charts.
- Framer Motion for route transitions.
- Lucide React for icons.
- Tailwind CSS/PostCSS are included in the frontend toolchain.
- Source is under `src/`; the frontend package and Vite configuration are at the repository root.

### Backend

- Python FastAPI and Uvicorn.
- Pydantic 2 and pydantic-settings for API and configuration validation.
- LangGraph for the analysis workflow.
- LangChain OpenAI-compatible integrations for OpenAI/Groq provider calls.
- joblib and scikit-learn compatibility for trusted local model loading.
- pytest and HTTPX for backend tests.

## 2. Runtime endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/analyze` | Validate and analyze message text. |
| `GET` | `/api/v1/health` | Report classifier and optional LLM readiness. |
| `GET` | `/api/v1/health?include_details=true` | Include configuration/readiness guidance. |
| `GET` | `/docs` | FastAPI-generated Swagger UI. |

The frontend defaults to `http://localhost:8000/api/v1`; set `VITE_API_BASE_URL` to change it. The scanner posts to `/analyze` relative to that base URL with a 20-second client timeout.

## 3. Request and response constraints

- Request JSON contains only `message`.
- The request rejects unknown fields, whitespace-only input, and messages longer than 5,000 characters.
- The response contains a request ID, policy label, categorical confidence, optional numeric scores, explanation, reply, indicators, status, and external-processing flag.
- See [Backend Schema](./04_Backend_Schema.md) for field definitions.

## 4. Configuration

Backend settings are loaded from environment variables and `backend/.env`; secrets must not be committed.

| Setting | Default / allowed values | Purpose |
|---|---|---|
| `API_HOST`, `API_PORT` | `127.0.0.1`, `8000` | Bind address and port. |
| `FRONTEND_URL` | `http://localhost:5173` | Default frontend CORS origin. |
| `CORS_ORIGINS` | Local origins by default | Explicit allowed origins; wildcard is rejected. |
| `CLASSIFIER_PROVIDER` | `local`, `openai`, `groq`; default `local` | Select classifier integration. |
| `CLASSIFIER_PATH` | Empty by default | Trusted local joblib model path. |
| `CLASSIFIER_TIMEOUT_SECONDS` | 10 seconds | Inference timeout. |
| `LOW_CONFIDENCE_THRESHOLD` | 0.60 | Boundary below which policy is Uncertain. |
| `HIGH_CONFIDENCE_THRESHOLD` | 0.80 | Minimum confidence for a definitive Safe/Suspicious label. |
| `LLM_PROVIDER` | Empty, `openai`, or `groq` | Optional explanation provider. |
| `LLM_API_KEY`, `LLM_MODEL` | Empty by default | Provider credentials and model identifier; store secrets securely. |
| `LLM_TIMEOUT_SECONDS` | 12 seconds | Explanation timeout. |
| `MAX_MESSAGE_LENGTH` | 5,000 characters | Message validation limit. |
| `MAX_REQUEST_BYTES` | 24,000 bytes | Request body limit. |
| `RATE_LIMIT_PER_MINUTE` | 30 requests per client IP | In-memory API rate limit. |

The confidence thresholds must be ordered. The local model must be trusted and compatible with the adapter described in the backend README.

## 5. Security and privacy controls

- Analysis requests are limited by body size and an in-memory per-client rate limiter.
- CORS allows configured origins and disallows wildcard origins.
- Request IDs are returned in `X-Request-ID`.
- Application request logs contain operational metadata, not message content.
- External processing redacts email-like strings, URLs, and phone-like number sequences before provider calls. Pattern redaction is not comprehensive.
- Local browser history retains result metadata only, up to 100 records; message text is not persisted.
- Provider keys and model files must remain outside source control.

## 6. Date and time

Successful scans are timestamped by the browser as ISO-8601 values. The UI formats them in the browser's local timezone and includes its timezone abbreviation/offset. The browser/device clock must be synchronized for correct timestamps.

## 7. Build, tests, and deployment

Frontend:

```powershell
npm.cmd run build
```

Backend:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

The frontend is configured for Vercel at the repository root. The FastAPI backend includes a Railway Dockerfile and should be deployed with `backend/` as its service root. Configure production API URL, CORS origins, provider secrets, and model settings in the hosting platform.

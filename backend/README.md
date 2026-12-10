# ScamGuard backend

FastAPI service that combines the existing ScamGuard classifier with a LangGraph workflow and an optional constrained LLM explanation. **The classifier remains the only source of the classification label.** Low-confidence and unavailable-classifier results are `uncertain`; they are never converted to safe.

## Important: connect the existing model

The inspected repository does not contain a local model artifact. By default, the backend uses a trusted local joblib/scikit-learn model configured through `CLASSIFIER_PATH`. Alternatively, set `CLASSIFIER_PROVIDER=openai` or `groq` and configure the matching `LLM_PROVIDER`, `LLM_API_KEY`, and `LLM_MODEL` to use that provider for classification. Groq uses its OpenAI-compatible API endpoint. External classification sends a redacted message to the selected provider and applies the same confidence policy; ambiguous results remain `uncertain`.

The current integration adapter loads a trusted, locally stored `joblib`/scikit-learn model. The model must implement:

- `predict([message_text])`, returning labels that map to `safe` / `ham` / `benign` / `legitimate` or `suspicious` / `scam` / `fraud` / `spam` / `phishing`.
- `predict_proba([message_text])` and `classes_` for a confidence-based decision. Without a usable probability, policy returns `uncertain` rather than inventing confidence.
- Optional mapping output from `predict`, with `label`, `score` or `classifier_score`, `confidence_score`, and `signals` or `indicators` fields. Classifier signals and the score are passed through to the API response.

Only load model files you trust. `joblib`/pickle deserialization can execute code. If your existing model uses a different library, featurizer, input schema, or output format, adapt `app/services/classifier_client.py` to its actual inference contract rather than retraining or replacing it.

## Windows setup

From the repository root in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `CLASSIFIER_PATH` in `.env` to the local model path, relative to `backend/` or absolute. For OpenAI or Groq classification, set both `CLASSIFIER_PROVIDER` and `LLM_PROVIDER` to the same provider, then configure `LLM_API_KEY` and a model available to that provider. For Groq, `openai/gpt-oss-20b` is a current model that supports function calling and structured outputs. Keep `.env` and model weights out of source control.
`CLASSIFIER_TIMEOUT_SECONDS` bounds each inference call; `LOW_CONFIDENCE_THRESHOLD` and `HIGH_CONFIDENCE_THRESHOLD` control the confidence policy.

Run the API:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API: <http://localhost:8000>
- Swagger: <http://localhost:8000/docs>
- Health: <http://localhost:8000/api/v1/health>

## Railway deployment

Create a Railway service from the repository and set its root directory to `/backend`; Railway will build the included `Dockerfile` and use its `$PORT`. After Railway assigns a public domain, configure:

- `FRONTEND_URL` to the Vercel site origin, such as `https://your-app.vercel.app`
- `CORS_ORIGINS` as a JSON list containing that exact origin, such as `["https://your-app.vercel.app"]`
- `CLASSIFIER_PROVIDER=openai` or `groq` to use that provider for classification, or `local` with `CLASSIFIER_PATH` for a local model
- `CLASSIFIER_PATH` only if a trusted compatible model is available in the deployed service
- `LLM_PROVIDER=openai` or `groq`, `LLM_MODEL`, and `LLM_API_KEY` as Railway variables/secrets for provider classification or explanations

For Vercel, deploy from the repository root and set `VITE_API_BASE_URL` to `https://<railway-domain>/api/v1`, then redeploy the frontend. Never commit `.env` files or API keys. OpenAI mode still requires a valid provider key and model; local mode requires a compatible model artifact.

Run tests from `backend/`:

```powershell
python -m pytest
```

## Endpoints

`POST /api/v1/analyze`

```json
{ "message": "Your parcel is held. Pay the fee at example.invalid" }
```

The response includes the policy label, categorical confidence, classifier score when available, classifier signals, explanation, a conversational `reply` for the user, request ID, status, and whether external processing was used. The configured classifier (local model, OpenAI, or Groq) is the source of the label. The optional explanation LLM cannot change it.

`GET /api/v1/health` reports whether a classifier is loaded and whether an LLM client is configured. Add `?include_details=true` for readiness guidance for each component. LLM health is a configuration/readiness indication; the remote provider is not called by health checks.

## Safety and privacy notes

- Messages are not persisted by this service and are never included in application logs.
- If `CLASSIFIER_PROVIDER=openai` or `groq`, a message with email addresses, phone-like number sequences, and URLs redacted is sent to the selected provider for classification. If the optional explanation LLM is configured, a redacted message may also be sent for high-confidence explanations. The API sets `external_processing: true` when either external operation is attempted.
- The LLM only writes an explanation and verification advice. The policy label is fixed before explanation generation, and uncertain results use a deterministic cautious explanation.
- CORS allows the two local Vite origins by default. Configure `CORS_ORIGINS` for the deployment; wildcard origins are rejected.
- Analysis requests have a bounded body size and an in-memory per-client rate limit. For multi-worker production deployments, enforce shared rate limiting at the gateway.
- Configure and validate deployment-appropriate proxy, TLS, secrets, and model artifact controls before production use.

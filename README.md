# ScamGuard

A responsive scam-message analysis frontend built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide, React Router, Axios, and Recharts.

## Run locally

```sh
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## Analysis API

The scanner sends only the message text as JSON to `POST http://localhost:8000/api/v1/analyze`:

```json
{ "message": "Message text to analyze" }
```

Set `VITE_API_BASE_URL` to change the API base URL (the `/analyze` path is appended). The UI accepts common response fields such as `classification`, `prediction`, `label`, `confidence`, `explanation`, and `indicators`. Unknown classifications are shown as **Uncertain**, never Safe. API and classifier failures are shown as errors.

## Backend

The FastAPI backend and Windows setup instructions are in [backend/README.md](./backend/README.md). Run it from `backend/` with `uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`. Classification can use a trusted local model via `CLASSIFIER_PATH` or OpenAI/Groq via `CLASSIFIER_PROVIDER=openai` or `groq`.

## Project documentation

- [Project overview and plan](./docs/00_Project_Overview_and_Plan.md)
- [Product requirements (PRD)](./docs/01_PRD.md)
- [Technical requirements (TRD)](./docs/02_TRD.md)
- [UI/UX brief](./docs/03_UIUX_Brief.md)
- [Backend schema](./docs/04_Backend_Schema.md)
- [High-level design (HLD)](./docs/ScamGuard_HLD.md)
- [Low-level design (LLD)](./docs/06_LLD.md)

## Public deployment

The frontend is configured for Vercel at the repository root; the FastAPI backend has a Railway Dockerfile in `backend/`. Deploy the frontend from the repository root and the backend with Railway's root directory set to `/backend`. Set the frontend's `VITE_API_BASE_URL` to `https://<railway-domain>/api/v1`. In Railway, set `FRONTEND_URL` and `CORS_ORIGINS` to the deployed Vercel origin. Configure secrets such as `LLM_API_KEY` in the hosting provider's environment settings, never in committed files.

For a local classifier, configure a compatible trusted model as `CLASSIFIER_PATH`. To classify with OpenAI or Groq, set `CLASSIFIER_PROVIDER` and `LLM_PROVIDER` to the same provider and configure its `LLM_API_KEY` and `LLM_MODEL`. External classification sends a redacted message to the selected provider; scans may still return `uncertain` when evidence or confidence is insufficient.

## Privacy and sample data

Dashboard metrics and recent activity are clearly marked as sample data. The frontend stores only analysis classification, confidence, source, and timestamp in local browser storage—never message text. Message text is sent to the configured backend only when the user submits a scan. If OpenAI or Groq classification or explanations are enabled, redacted message text is also sent to the selected provider; backend retention depends on its configuration. Local history can be disabled or cleared in Settings.

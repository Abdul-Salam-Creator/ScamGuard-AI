# ScamGuard - Project Overview and Plan

## Overview

ScamGuard is a web application for reviewing suspicious text messages. A user submits message text on demand and receives a cautious classification, confidence, explanation, assistant reply, and any classifier-provided indicators.

The project has a React/TypeScript frontend and a FastAPI backend. The backend can use a trusted local joblib model or a configured OpenAI-compatible provider (OpenAI or Groq). The classifier determines the label; an optional language model can explain the result but cannot change that label.

## Current capabilities

- Landing page with product information and links into the workspace.
- Message scanner for SMS and WhatsApp text, with built-in sample messages.
- Results with Safe, Suspicious, or Uncertain classification, confidence, explanation, reply, and indicators.
- Overview with local-history metrics, a seven-day activity chart, a classification distribution, and recent analyses. Sample data is shown when local history is empty.
- Analysis history and controls for disabling, clearing, or retaining local result metadata.
- Insights, theme selection, and backend connection status.
- Health and analysis API endpoints.

## Repository layout

```text
.
|-- docs/                 Project and technical documentation
|-- src/                  Frontend source (the frontend is at the repository root)
|   |-- components/
|   |-- pages/
|   |-- App.tsx
|   |-- api.ts
|   `-- data.ts
|-- backend/              FastAPI service, configuration, and tests
|   |-- app/
|   |-- tests/
|   `-- Dockerfile
|-- package.json
|-- vite.config.ts
`-- README.md
```

## Local development

Run the frontend from the repository root:

```powershell
npm.cmd install
npm.cmd run dev
```

Run the API from a second terminal:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The frontend is served by Vite, normally at `http://localhost:5173`. The API is at `http://localhost:8000`; its Swagger UI is at `/docs` and health endpoint is `/api/v1/health`. Configure a usable local model or provider credentials before expecting non-fallback classifications.

## Data and privacy

- The backend does not persist submitted messages.
- Browser history stores only classification, confidence, source, and ISO timestamp; it does not store message text.
- Up to 100 history records are retained on the current browser/device. The overview derives its real metrics from those saved records.
- History can be disabled or cleared in Settings.
- With OpenAI or Groq configured, pattern-matched email addresses, URLs, and phone-like sequences are redacted before external classification or explanation. Redaction is not a guarantee that every sensitive detail is removed.
- Never commit `.env` files, API keys, or untrusted model artifacts.

## Proposed delivery plan

These are recommended next steps, not commitments or already implemented features.

1. **Operational readiness:** document the expected classifier artifact/provider setup and add a repeatable local environment checklist.
2. **Evaluation:** maintain a reviewed, privacy-safe test set and measure false positives, false negatives, and uncertain outcomes across supported languages and message styles.
3. **Product hardening:** review accessibility and responsive layouts, and add focused frontend tests for scan, history, and overview flows.
4. **Deployment readiness:** validate production CORS, secrets, TLS, rate limiting, provider settings, and model artifact handling.
5. **Future product decisions:** decide whether account-based history, multi-device synchronization, or integrations are needed before designing persistent storage.

## Related documents

- [Product requirements](./01_PRD.md)
- [Technical requirements](./02_TRD.md)
- [UI/UX brief](./03_UIUX_Brief.md)
- [Backend schema](./04_Backend_Schema.md)
- [High-level design](./ScamGuard_HLD.md)
- [Low-level design](./06_LLD.md)

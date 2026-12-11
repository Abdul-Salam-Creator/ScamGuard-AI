# ScamGuard — High-Level Design (HLD)

**AI-Powered Scam Detection & Message Risk Analysis Platform**

| Document Attribute | Details |
|---|---|
| Project | ScamGuard |
| Architecture | Client–Server Architecture |
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| AI Orchestration | LangGraph |
| Classification | Local ML Model / External AI Provider |
| API Style | REST API |
| Deployment | Vercel / Railway |
| Persistence | Browser Local Storage |
| Architecture Version | 2.0 |

---

# 1. System Overview

ScamGuard is an AI-powered scam detection platform designed to analyze suspicious messages and identify potential fraud, phishing, and scam-related communication.

The system uses a modular architecture that separates the frontend interface, backend API, AI orchestration workflow, classification services, and explanation layer.

Users submit messages through the web interface. The backend processes requests through a structured LangGraph workflow, which validates input, performs classification, applies confidence-based policies, and generates an understandable explanation.

The platform is designed with security, modularity, privacy, and extensibility in mind.

### Core Objectives

- Detect potentially suspicious messages using machine learning.
- Classify messages into Safe, Suspicious, or Uncertain categories.
- Provide understandable explanations for classification results.
- Protect sensitive information before external AI processing.
- Maintain a lightweight, privacy-conscious user history.
- Support local model execution and optional external AI providers.
- Provide a scalable foundation for future integrations.

---

# 2. System Context & Architecture

The following diagram illustrates the complete ScamGuard ecosystem, including user interaction, frontend communication, backend processing, AI classification, and external service integration.

## 2.1 System Context Diagram

The flowchart below shows how ScamGuard works from beginning to end: a user submits a message, the backend analyzes it, the system checks the classification confidence, and the result is returned to the user.

```mermaid
flowchart TD
    USER([User])
    SUBMIT["Submit a suspicious message"]

    subgraph FRONTEND["1. FRONTEND — React + TypeScript + Vite"]
        SCANNER["ScamGuard Scanner"]
        API_CLIENT["Frontend API Client"]
        HISTORY[("Browser Local Storage<br/>Analysis metadata only")]
        DASHBOARD["Dashboard & History"]

        SCANNER --> API_CLIENT
        SCANNER -.->|"Save result metadata"| HISTORY
        HISTORY --> DASHBOARD
    end

    subgraph BACKEND["2. BACKEND — FastAPI"]
        API["POST /api/v1/analyze"]
        SECURITY["Security checks<br/>Request ID • Rate limit • CORS"]
        VALIDATE["Validate request"]
        API --> SECURITY --> VALIDATE
    end

    subgraph AI["3. AI ANALYSIS — LangGraph"]
        REDACT["Redact recognizable data<br/>for external provider calls"]
        CLASSIFY["Classify message"]
        POLICY["Apply confidence policy"]
        DECISION{"Confidence ≥ 0.80?"}
        LABEL["Keep classifier label<br/>Safe or Suspicious"]
        UNCERTAIN["Set result to Uncertain"]
        EXPLANATION["Generate explanation"]
        FALLBACK["Create deterministic<br/>explanation"]

        CLASSIFY --> POLICY --> DECISION
        DECISION -->|"Yes"| LABEL
        DECISION -->|"No"| UNCERTAIN
        LABEL --> EXPLANATION
        UNCERTAIN --> FALLBACK
    end

    subgraph MODELS["4. MODEL SERVICES"]
        LOCAL["Local ML classifier"]
        EXTERNAL["Optional external classifier"]
        LLM["Optional explanation LLM"]
    end

    RESPONSE["Validate analysis response"]
    RESULT["Return result to Scanner"]

    USER --> SUBMIT --> SCANNER
    API_CLIENT -->|"HTTP(S) / REST request"| API
    VALIDATE --> CLASSIFY

    CLASSIFY --> LOCAL
    CLASSIFY -.->|"When an external classifier is selected"| REDACT
    REDACT --> EXTERNAL
    LOCAL --> POLICY
    EXTERNAL -.-> POLICY
    EXPLANATION -.->|"If configured"| LLM

    EXPLANATION --> RESPONSE
    FALLBACK --> RESPONSE
    RESPONSE -->|"JSON response"| RESULT
    RESULT --> SCANNER

    HEALTH["GET /api/v1/health"]
    HEALTH -.-> API

    classDef user fill:#334155,stroke:#94a3b8,color:#ffffff
    classDef frontend fill:#172554,stroke:#3b82f6,color:#ffffff
    classDef backend fill:#164e63,stroke:#06b6d4,color:#ffffff
    classDef ai fill:#422006,stroke:#f59e0b,color:#ffffff
    classDef model fill:#3b0764,stroke:#a855f7,color:#ffffff
    classDef result fill:#14532d,stroke:#22c55e,color:#ffffff

    class USER,SUBMIT user
    class SCANNER,API_CLIENT,DASHBOARD frontend
    class API,SECURITY,VALIDATE backend
    class REDACT,CLASSIFY,POLICY,DECISION,LABEL,UNCERTAIN,EXPLANATION,FALLBACK ai
    class LOCAL,EXTERNAL,LLM model
    class HISTORY,RESPONSE,RESULT result
```

### Simple Flow Explanation

1. **User submits a message:** The user enters a suspicious message in the ScamGuard Scanner.
2. **Frontend sends the request:** The React application sends the message to the FastAPI endpoint.
3. **Backend checks the request:** FastAPI applies security controls and validates the input.
4. **AI analyzes the message:** LangGraph coordinates classification and confidence evaluation. External-provider adapters redact recognizable data before making provider calls; local model inference does not send data externally.
5. **System checks confidence:** If confidence meets the configured threshold, the classifier's Safe or Suspicious label is retained. Otherwise, the result becomes Uncertain.
6. **Explanation is generated:** An optional explanation LLM can explain a definitive result; a deterministic explanation is used for an Uncertain result.
7. **Result returns to the user:** The backend validates and returns the JSON response. The frontend displays the result and can save metadata in browser storage.

**Note:** The local classifier is used when configured. An external classifier and explanation LLM are optional. The diagram shows possible integrations, not services that must all run simultaneously.

### Architecture Layers

| Layer | Responsibility |
|---|---|
| Presentation Layer | User interface, scanner, dashboard, and history |
| API Layer | HTTP communication, routing, validation, and request handling |
| Security Layer | CORS, request limits, request IDs, and input controls |
| Orchestration Layer | Coordinates the LangGraph analysis pipeline |
| Intelligence Layer | Machine learning classification and AI explanations |
| Storage Layer | Browser-side analysis metadata |
| Deployment Layer | Frontend and backend hosting environments |

---

# 3. Component Architecture

## 3.1 Frontend Architecture

**Technology Stack:** React, TypeScript, Vite

The frontend provides the user-facing interface and communicates with the backend through REST APIs.

### Core Components

| Component | Responsibility |
|---|---|
| `src/App.tsx` | Application initialization, routing, lazy loading, and theme management |
| `src/pages/Scanner.tsx` | Message submission, API integration, and result visualization |
| `src/api.ts` | Centralized API client, response normalization, and error handling |
| `src/pages/Dashboard.tsx` | Analysis statistics, activity charts, and risk distribution |
| `src/pages/History.tsx` | Displays previously saved analysis metadata |
| `src/pages/Settings.tsx` | Privacy preferences and history controls |
| `src/data.ts` | Local history validation, retention, and date formatting |

### Frontend Responsibilities

- Provide a responsive and accessible interface.
- Validate user input before API submission.
- Communicate with the backend using HTTP requests.
- Display classification results and confidence information.
- Handle loading, success, and failure states.
- Maintain optional local analysis history.
- Allow users to disable or clear local history.

## 3.2 Backend Architecture

**Technology Stack:** Python, FastAPI, Pydantic

The backend acts as the central processing and communication layer between the frontend and AI services.

### Core Backend Modules

| Module | Responsibility |
|---|---|
| `app.main` | FastAPI initialization, middleware, and route registration |
| `app.api` | API endpoints and request/response schemas |
| `app.graph` | LangGraph workflow and decision-making pipeline |
| `app.services` | Local and external model integrations |
| `app.config` | Environment variables and application configuration |

### Backend Responsibilities

- Receive and validate incoming requests.
- Enforce request-size and rate limits.
- Generate and propagate request IDs.
- Coordinate AI classification workflows.
- Apply confidence-based classification policies.
- Validate the final response structure.
- Handle provider failures and unexpected exceptions.
- Avoid persistent storage of submitted messages.

---

# 4. AI Analysis Workflow

ScamGuard uses LangGraph to coordinate a structured, multi-stage message analysis pipeline.

## 4.1 Analysis Pipeline

```mermaid
flowchart TD
    START(["Incoming Message"])
    VALIDATE["Validate Message Input"]
    CLASSIFY["Run Configured Classifier"]
    RESULT{"Classifier Available?"}

    POLICY["Apply Confidence Policy"]
    CONF{"Confidence ≥ 0.80?"}

    SAFE["Safe"]
    SUSPICIOUS["Suspicious"]
    UNCERTAIN["Uncertain"]

    EXPLAIN["Generate AI Explanation"]
    DETERMINISTIC["Generate Deterministic Explanation"]
    RESPONSE["Validate AnalyzeResponse"]
    RETURN["Return JSON Response"]
    END(["Frontend Displays Result"])

    START --> VALIDATE
    VALIDATE --> CLASSIFY
    CLASSIFY --> RESULT

    RESULT -->|Yes| POLICY
    RESULT -->|No| UNCERTAIN

    POLICY --> CONF
    CONF -->|Yes| SAFE
    CONF -->|Yes| SUSPICIOUS
    CONF -->|No| UNCERTAIN

    SAFE --> EXPLAIN
    SUSPICIOUS --> EXPLAIN
    UNCERTAIN --> DETERMINISTIC

    EXPLAIN --> RESPONSE
    DETERMINISTIC --> RESPONSE
    RESPONSE --> RETURN
    RETURN --> END
```

Redaction is implemented in the external provider clients, not as a separate LangGraph node. It is applied before external classification or explanation calls; it is not part of local model inference.

## 4.2 Classification Policy

The configured classifier is the authoritative source of the classification label.

The policy layer determines whether the classification result is reliable enough to be presented as definitive.

| Classification | Policy |
|---|---|
| Safe | Accepted when classifier confidence meets the configured threshold |
| Suspicious | Accepted when classifier confidence meets the configured threshold |
| Uncertain | Used for low-confidence results, unsupported labels, or classifier failures |

**Default confidence threshold:** 0.80

A confidence score below the configured threshold must not produce a definitive Safe or Suspicious classification.

The system must prioritize cautious results over potentially misleading predictions.

## 4.3 Explanation Generation

The explanation layer communicates the classification result in understandable language.

It has two execution paths:

**AI Explanation Path**
- Activated for definitive classification results.
- Uses an optional configured language model.
- Generates an explanation and suggested reply.
- Must not modify the classifier's original label.

**Deterministic Fallback Path**
- Used when explanation generation is unavailable or inappropriate.
- Produces a controlled explanation based on classification and policy output.
- Prevents explanation-provider failures from unnecessarily breaking the analysis workflow.

---

# 5. API Architecture

ScamGuard exposes REST endpoints through FastAPI.

## 5.1 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/analyze` | Analyzes a submitted message |
| GET | `/api/v1/health` | Reports application health and configuration readiness |

## 5.2 Analysis Request

Example request:

```json
{
  "message": "Your account has been suspended. Click here to verify your details."
}
```

## 5.3 Analysis Response

Example response:

```json
{
  "request_id": "req_0123456789abcdef0123456789abcdef",
  "label": "suspicious",
  "confidence": "high",
  "classifier_score": 0.94,
  "confidence_score": 0.94,
  "explanation": "The classifier identified suspicious account-verification language. Verify independently.",
  "reply": "Review the assessment and verify through the official service.",
  "indicators": ["account_verification_request"],
  "status": "ok",
  "external_processing": false
}
```

This example follows the current `AnalyzeResponse` schema. Values and indicators are illustrative, not guaranteed model output. The API does not return a `source` field; source selection is stored in browser history.

### API Design Principles

- Versioned endpoints for future compatibility.
- Pydantic-based request and response validation.
- Consistent JSON response structures.
- Explicit HTTP status codes.
- Centralized exception handling.
- Request ID propagation for troubleshooting.

---

# 6. Security Architecture

Security is an important design consideration because ScamGuard processes potentially sensitive communication.

## 6.1 Security Controls

| Control | Implementation |
|---|---|
| Input Validation | Pydantic schemas |
| CORS | Explicitly configured trusted origins |
| Rate Limiting | API request limits |
| Request Size | Maximum request payload enforcement |
| Request Tracking | Unique request IDs |
| Secret Management | Environment-based configuration |
| Sensitive Data Protection | Pattern-based redaction before external processing |
| Transport Security | HTTPS/TLS in production |
| Error Handling | Controlled API errors without exposing secrets |

## 6.2 External Processing Protection

Before sending messages to external providers, the backend applies pattern-based redaction to recognizable:

- Email addresses
- URLs
- Phone-like sequences

The response indicates whether external processing occurred through the `external_processing` field.

**Important:** Pattern-based redaction is a privacy safeguard, not a guarantee of complete anonymization. Unrecognized personal information may remain in the submitted content.

---

# 7. Data Ownership & Persistence

ScamGuard follows a lightweight, privacy-conscious data architecture.

## 7.1 Data Flow

| Data | Storage Location | Persistence |
|---|---|---|
| Submitted messages | Backend request memory | Request lifetime |
| LangGraph state | Backend memory | Request lifetime |
| Application logs | Backend logging system | Deployment-dependent |
| Classification metadata | Browser Local Storage | Until cleared or removed |
| API configuration | Backend environment | Deployment configuration |
| Model artifacts | Local model environment | Filesystem or deployment artifact |

## 7.2 Local History

The frontend can store up to 100 analysis metadata entries in browser Local Storage.

Saved metadata includes:

- Classification label
- Confidence score
- Analysis source
- Timestamp

Submitted message text is not included in the saved history metadata.

Users can disable history retention or clear existing entries.

The dashboard derives its statistics from locally stored history. Sample values may be displayed when no saved history exists.

---

# 8. Deployment Architecture

ScamGuard uses separate deployment boundaries for the frontend and backend.

```mermaid
flowchart TB
    USER(["User"])

    subgraph INTERNET["PUBLIC INTERNET"]
        BROWSER["Web Browser"]
    end

    subgraph FRONTEND_HOST["FRONTEND HOSTING — VERCEL"]
        VERCEL["React + Vite Application"]
        CONFIG["Frontend API Base URL"]
    end

    subgraph BACKEND_HOST["BACKEND HOSTING — RAILWAY"]
        RAILWAY["FastAPI Application"]
        LANGGRAPH["LangGraph Workflow"]
        MODELS["Configured Model Services"]
        ENV["Environment Configuration"]
    end

    subgraph EXTERNAL["OPTIONAL EXTERNAL PROVIDERS"]
        AI["External AI Provider"]
    end

    USER --> BROWSER
    BROWSER --> VERCEL
    VERCEL --> CONFIG
    CONFIG -->|"HTTPS REST API"| RAILWAY
    RAILWAY --> LANGGRAPH
    LANGGRAPH --> MODELS
    MODELS -.-> AI
    ENV --> RAILWAY

    classDef hosting fill:#172554,stroke:#3b82f6,color:#fff
    classDef backend fill:#164e63,stroke:#06b6d4,color:#fff
    classDef external fill:#422006,stroke:#f59e0b,color:#fff

    class VERCEL,CONFIG hosting
    class RAILWAY,LANGGRAPH,MODELS,ENV backend
    class AI external
```

## 8.1 Deployment Responsibilities

**Frontend — Vercel**
- Deploy the React/Vite application.
- Configure the production backend API URL.
- Serve optimized static assets.
- Support production frontend builds.

**Backend — Railway**
- Deploy the FastAPI application.
- Configure model and provider settings.
- Load required model artifacts.
- Configure CORS origins and secrets.
- Expose health and analysis endpoints.

## 8.2 Required Production Configuration

- Frontend API base URL.
- Exact allowed CORS origins.
- Model artifact and model configuration.
- Optional provider API credentials.
- Production HTTPS/TLS.
- Deployment-appropriate shared rate limiting.
- Health checks and application monitoring.

---

# 9. Failure Handling & Resilience

ScamGuard is designed to degrade safely when components become unavailable.

| Failure Scenario | Expected System Behavior |
|---|---|
| Frontend cannot reach API | Display connection error |
| Invalid input | Return validation error |
| Request exceeds size limit | Reject request |
| Rate limit exceeded | Return appropriate HTTP error |
| Local classifier unavailable | Return Uncertain |
| External classifier unavailable | Follow configured fallback policy |
| Confidence below threshold | Return Uncertain |
| Explanation LLM unavailable | Use deterministic explanation where supported |
| Invalid model output | Reject or safely normalize according to response validation |
| Health endpoint unavailable | Report service unavailable |

### Resilience Principles

1. Classification must never default to Safe when a classifier fails.
2. Explanation generation must remain separate from classification authority.
3. Provider failures must not silently produce fabricated confidence scores.
4. Invalid responses must not reach the frontend as valid analysis results.
5. Errors must be traceable through request IDs.

---

# 10. Scalability & Future Architecture

The current implementation is intentionally lightweight, with browser-side history and no persistent backend database.

The architecture can evolve as the platform grows.

| Area | Current Implementation | Potential Enhancement |
|---|---|---|
| Authentication | Not implemented | OAuth / JWT |
| Database | Browser Local Storage | PostgreSQL |
| Rate Limiting | Application-level limits | Redis-backed distributed limits |
| Model Execution | Local / optional external | Dedicated model-serving service |
| Monitoring | Application logs | Prometheus / Grafana |
| Background Tasks | Request-based workflow | Celery / distributed workers |
| History | Local metadata | User-controlled server-side history |
| Deployment | Separate frontend/backend | Container orchestration |

These are proposed future enhancements, not claims about currently implemented functionality.

---

# 11. Architectural Design Principles

ScamGuard follows these architectural principles:

- **Modularity:** Frontend, API, orchestration, and model services have separate responsibilities.
- **Separation of Concerns:** Classification, policy decisions, and explanations operate as distinct stages.
- **Privacy by Design:** Submitted messages are not persisted in backend application storage.
- **Fail-Safe Classification:** Unavailable or unreliable classification results become Uncertain.
- **Provider Independence:** Local and external model integrations can be configured independently.
- **API-First Design:** Frontend and backend communicate through versioned REST endpoints.
- **Extensibility:** New classifiers, providers, and features can be introduced without redesigning the entire application.

---

# 12. Conclusion

ScamGuard provides a modular AI-powered architecture for analyzing potentially fraudulent messages.

By combining React, FastAPI, LangGraph, and configurable machine learning services, the system separates user interaction, classification, confidence policy, and explanation generation into clearly defined components.

Its privacy-conscious data handling, cautious classification strategy, structured API design, and independent deployment model provide a foundation for future development into a more scalable scam detection platform.

**Architecture Status:** Current implementation with documented production and scalability enhancements.
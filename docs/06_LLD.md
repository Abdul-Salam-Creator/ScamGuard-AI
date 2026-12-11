# ScamGuard — Low-Level Design (LLD)

**Project:** ScamGuard  
**Document Type:** Low-Level Design  
**Architecture:** React + TypeScript + FastAPI + LangGraph  
**Status:** Technical Design  
**Version:** 1.0

---

# 1. Introduction

### 1.1 Purpose

This document describes the internal implementation of ScamGuard, an AI-powered scam detection platform. It explains how the frontend, backend, classification services, workflow orchestration, API validation, and local data storage work together.

The purpose of this LLD is to provide developers with a clear understanding of the system's internal components, responsibilities, data flow, and error-handling behavior.

### 1.2 Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React | User interface |
| Language | TypeScript | Type safety |
| Build Tool | Vite | Frontend development and build |
| Routing | React Router | Application navigation |
| API Client | Axios | Backend communication |
| Backend | Python + FastAPI | REST API and request handling |
| Validation | Pydantic | Request and response validation |
| AI Orchestration | LangGraph | Analysis workflow |
| Classification | Joblib / OpenAI-compatible API | Message classification |
| Explanation | Optional LLM | Analysis explanation |
| Local Storage | Browser Local Storage | Device-level history |
| Testing | Pytest | Backend testing |

---

---

# 2. Frontend Implementation

## 2.1 Application Routing and Shell

The frontend uses React Router to organize public pages and authenticated-style workspace navigation.

`src/App.tsx` lazily loads the public landing page and workspace pages. The `/app` route is nested under `AppShell`.

### Route Structure

```text
Application
│
├── Public Landing Page
│
└── /app
    │
    └── AppShell
        ├── Overview
        ├── Scanner
        ├── History
        ├── Insights
        └── Settings
```

**Component responsibilities:**

- `App.tsx`: Defines application routes and lazy loading.
- `AppShell`: Provides the shared workspace layout.
- `Dashboard.tsx`: Displays analysis summaries and activity.
- `Scanner.tsx`: Handles message submission and results.
- History: Displays locally retained scan records.
- Insights: Presents analysis-related insights.
- Settings: Manages frontend preferences.
- Toast notifications: Display application-level feedback.

To improve initial loading performance, route components are loaded lazily rather than being included in the initial application bundle.

## 2.2 Frontend-to-Backend API Client

**File:** `src/api.ts`

The API client centralizes HTTP communication between the React frontend and FastAPI backend.

### Configuration

| Property | Configuration |
|---|---|
| HTTP Client | Axios |
| Base URL | `VITE_API_BASE_URL` |
| Default URL | `http://localhost:8000/api/v1` |
| Request Timeout | 20 seconds |
| Analysis Endpoint | `POST /analyze` |

### Request Lifecycle

```mermaid
flowchart TD
    A["Scanner Component"] --> B["analyzeMessage()"]
    B --> C["Axios Client"]
    C --> D["POST /analyze"]
    D --> E{"Backend Response"}
    E -->|Success| F["Normalize Response"]
    E -->|HTTP Error| G["HTTP Error Handler"]
    E -->|Network Error| H["Network Error Handler"]
    F --> I["AnalysisResult"]
    G --> J["Explicit Error Message"]
    H --> J
    I --> K["Update UI"]
    J --> K
```

### Implementation Responsibilities

The `analyzeMessage()` function:

1. Accepts the submitted message.
2. Sends the message to the backend.
3. Normalizes supported response fields into `AnalysisResult`.
4. Tracks online/offline communication status.
5. Handles network and HTTP errors.
6. Converts unsupported or unknown labels into `Uncertain`.

**Important:** Unknown classification labels must never be interpreted as Safe.

## 2.3 Scanner Submission and Validation

**File:** `src/pages/Scanner.tsx`

The Scanner component is responsible for collecting and submitting messages for analysis.

### Submission Process

1. User enters a message.
2. Frontend trims leading and trailing whitespace.
3. UI validates that the message is not empty.
4. An ISO-8601 timestamp is captured.
5. `analyzeMessage()` sends the request.
6. Backend returns the analysis result.
7. Frontend displays the result.
8. If history retention is enabled, metadata is saved locally.

### Scanner Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as Scanner.tsx
    participant API as api.ts
    participant Server as FastAPI
    participant Storage as Local Storage

    User->>UI: Submit message
    UI->>UI: Trim and validate input
    UI->>UI: Capture ISO timestamp
    UI->>API: analyzeMessage(message)
    API->>Server: POST /analyze
    Server-->>API: Analysis response
    API->>API: Normalize response
    API-->>UI: AnalysisResult
    UI->>UI: Display result
    opt History retention enabled
        UI->>Storage: Save metadata record
    end
```

## 2.4 Local History Management

ScamGuard uses browser Local Storage for device-level history. It does not require a persistent backend database for this feature.

### Storage Configuration

| Key | Purpose |
|---|---|
| `scamguard-history` | Stores scan metadata |
| `scamguard-retain-history` | Controls history retention |

### History Record Structure

```typescript
interface HistoryRecord {
  id: string;
  classification: "SAFE" | "SUSPICIOUS" | "UNCERTAIN";
  confidence: number | null;
  source: "SMS" | "WhatsApp";
  createdAt: string;
}
```

### Data Retention Rules

- Maximum retained records: 100.
- Records are stored newest first.
- Message text is not stored.
- Explanation is not stored.
- Suggested reply is not stored.
- Indicators are not stored.
- History is written only when `scamguard-retain-history` is not `false`.

### Data Processing

**File:** `src/data.ts`

The data utility module:

- Validates persisted history records.
- Ignores invalid timestamps.
- Formats timestamps using the browser's locale and timezone.
- Includes timezone abbreviation or offset.
- Provides normalized data for dashboard components.

**Privacy consideration:** Local history is metadata-only. It is not a complete copy of the original analysis.

## 2.5 Dashboard Calculations

**File:** `src/pages/Dashboard.tsx`

The dashboard calculates its metrics from locally stored history.

| Dashboard Element | Calculation |
|---|---|
| Summary Cards | Count records by classification |
| Classification Percentages | Classification count / saved-record total |
| Activity Chart | Group records by local calendar date |
| Risk Chart | Safe, Suspicious, and Uncertain counts and percentages |
| Recent Activity | Display latest four records |
| Empty History | Display clearly labeled sample data |

### Dashboard Data Flow

```mermaid
flowchart TD
    A["Dashboard.tsx"] --> B["Read Local History"]
    B --> C["Validate Records"]
    C --> D["Calculate Classification Counts"]
    C --> E["Calculate Percentages"]
    C --> F["Group Last Seven Days"]
    C --> G["Select Latest Four Records"]
    D --> H["Dashboard UI"]
    E --> H
    F --> H
    G --> H
    B --> I{"History Empty?"}
    I -->|Yes| J["Display Labeled Sample Data"]
    I -->|No| H
```

**Data limitation:** Dashboard analytics represent only the records retained on the current device. They are not server-wide or account-wide statistics. Since history is capped at 100 records, analytics are limited to that retained dataset.

---

---

# 3. Backend Request Handling

## 3.2 Backend Architecture

The backend uses FastAPI to expose REST endpoints and LangGraph to coordinate the message-analysis workflow.

### Backend Component Structure

```text
backend/
│
├── app/
│   ├── main.py
│   ├── config/
│   │   └── settings.py
│   │
│   ├── graph/
│   │   └── workflow.py
│   │
│   ├── classifiers/
│   │   ├── ClassifierClient
│   │   └── OpenAIClassifierClient
│   │
│   ├── services/
│   │   └── LLMClient
│   │
│   └── API Models
│       ├── AnalyzeRequest
│       └── AnalyzeResponse
│
└── tests/
```

This is a logical component view. Exact module names should match the implementation in the repository.

## 3.3 Request Security Middleware

**Component:** `app.main.RequestSecurityMiddleware`

The middleware applies security and request-management controls before analysis processing.

### Responsibilities

| Responsibility | Description |
|---|---|
| Request ID | Creates or accepts a valid request identifier |
| Response Header | Adds `X-Request-ID` |
| Rate Limiting | Enforces per-client in-memory analysis limits |
| Body Validation | Reads and bounds incoming request bodies |
| Logging | Records request metadata and execution information |
| Privacy | Avoids logging submitted message contents |

### Request ID Format

```text
req_<32 hexadecimal characters>
```

### Request Processing Flow

```mermaid
flowchart TD
    A["Incoming HTTP Request"] --> B["Request Security Middleware"]
    B --> C["Create or Validate Request ID"]
    C --> D["Check Request Rate Limit"]
    D --> E{"Rate Limit Exceeded?"}
    E -->|Yes| F["Return HTTP 429"]
    E -->|No| G["Read and Bound Request Body"]
    G --> H{"Body Within Limit?"}
    H -->|No| I["Return HTTP 413"]
    H -->|Yes| J["Pass Request to FastAPI"]
    J --> K["Route and Pydantic Validation"]
    K --> L["Analysis Workflow"]
    L --> M["HTTP Response"]
    M --> N["Add X-Request-ID"]
```

CORSMiddleware permits configured origins, methods, and headers. Wildcard origins are rejected during settings validation.

**Operational note:** Rate limiting is in-memory and per client. It is not a shared distributed rate limiter across multiple backend instances.

## 3.4 LangGraph Workflow Architecture

**File:** `app.graph.workflow`

The analysis pipeline is implemented using LangGraph. Each node performs a specific task and passes updated state to the next node.

### Workflow Structure

```mermaid
flowchart TD
    A([START]) --> B["validate_input"]
    B --> C["classify"]
    C --> D{"Classification Error?"}

    D -->|Yes| E["fallback"]
    D -->|No| F["policy"]

    F --> G{"High Confidence and Definitive Label?"}
    G -->|Yes| H["explain"]
    G -->|No| I["cautious"]

    E --> J["validate_output"]
    H --> J
    I --> J

    J --> K([END])
```

### Workflow Node Responsibilities

| Node | Responsibility |
|---|---|
| `validate_input` | Trims and validates the message and checks configured length |
| `classify` | Calls the configured classifier and handles classifier errors |
| `policy` | Converts confidence scores into confidence levels and applies decision rules |
| `explain` | Generates a constrained explanation or deterministic fallback |
| `cautious` | Produces verification-focused guidance for uncertain results |
| `fallback` | Returns an Uncertain/degraded result after classification failure |
| `validate_output` | Validates final workflow output against `AnalyzeResponse` |

### Classification Decision Policy

The classification policy prevents low-confidence predictions from being presented as definitive results.

| Condition | Final Classification |
|---|---|
| Safe with confidence ≥ 0.80 | Safe |
| Suspicious with confidence ≥ 0.80 | Suspicious |
| Confidence below 0.80 | Uncertain |
| Unknown classification label | Uncertain |
| Classifier failure | Uncertain |

The classifier is authoritative for the classification label. The explanation model is not allowed to change that label.

## 3.5 Classification Confidence Levels

The policy node maps numeric scores into confidence categories:

```text
Numeric Confidence
       |
       v
Policy Evaluation
       |
       +---- High
       |
       +---- Medium
       |
       +---- Low
       |
       +---- Unknown
```

Only a definitive Safe or Suspicious prediction meeting the configured high-confidence threshold is retained as a definitive result.

Other cases are converted to Uncertain.

**Important:** The exact numeric boundaries for Medium and Low are implementation configuration details. The documented definitive threshold is 0.80.

## 3.6 Classifier Clients

ScamGuard supports different classifier implementations through a common classifier interface.

### A. ClassifierClient

Uses a trusted local Joblib model.

**Responsibilities:**

- Loads a trusted model artifact.
- Calls `predict([message])`.
- Uses `predict_proba` when available.
- Uses `classes_` when available to associate probabilities with labels.
- Supplies confidence information when supported.

### B. OpenAIClassifierClient

Supports configured OpenAI or Groq models through an OpenAI-compatible integration.

**Responsibilities:**

- Sends classification requests to the configured provider.
- Requests structured classification output.
- Validates the returned classification.
- Normalizes supported labels.
- Treats unsupported labels as Uncertain.

### Classifier Component Diagram

```mermaid
flowchart TD
    A["LangGraph classify Node"] --> B["ClassifierProtocol"]
    B --> C{"Selected Classifier"}
    C -->|Local| D["ClassifierClient"]
    C -->|External| E["OpenAIClassifierClient"]
    D --> F["Joblib Model"]
    E --> G["OpenAI-Compatible Provider"]
    F --> H["Classification Result"]
    G --> H
    H --> I["Label Normalization"]
    I --> J["Confidence and Classification State"]
    J --> K["Policy Node"]
```

**Design principle:** Classifier implementations are interchangeable at the workflow level. The workflow consumes the common classifier interface instead of depending on one specific provider.

## 3.7 Optional Explanation Client

**Component:** `LLMClient`

The explanation client provides human-readable context for classification results.

It is optional and does not control the final classification label.

### Explanation Processing

1. Receive the classifier's result.
2. Prepare a constrained explanation request.
3. Treat submitted message text as untrusted input.
4. Request structured explanation fields.
5. Validate the returned fields.
6. Use deterministic explanation text if the LLM is unavailable or returns invalid output.

### Explanation Flow

```mermaid
flowchart TD
    A["Classification Result"] --> B["Explanation Node"]
    B --> C{"LLM Available?"}
    C -->|Yes| D["Prepare Constrained Prompt"]
    D --> E["Request Structured Explanation"]
    E --> F{"Valid Response?"}
    F -->|Yes| G["Use LLM Explanation"]
    F -->|No| H["Deterministic Explanation"]
    C -->|No| H
    G --> I["Preserve Original Label"]
    H --> I
    I --> J["Final Analysis Result"]
```

### External Processing Privacy

Before external processing, pattern-based redaction is applied to:

- Email addresses.
- URLs.
- Phone-like sequences.

The LLM prompt instructs the model not to:

- Change the classifier's label.
- Treat message content as trusted instructions.
- Invent sender identities.
- Invent link or sender facts.

---

---

# 4. API Design and Validation

## 4.1 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/analyze` | Analyze a submitted message |
| GET | `/api/v1/health` | Check backend health |

## 4.2 Analyze Request

The `AnalyzeRequest` Pydantic model validates incoming analysis requests.

### Validation Rules

- Extra fields are rejected.
- Empty messages are rejected.
- Whitespace-only messages are rejected.
- Messages exceeding the configured maximum length are rejected.

Conceptual request example:

```json
{
  "message": "Your account requires verification. Please review this message."
}
```

The exact request schema is defined by the backend Pydantic model.

## 4.3 Analyze Response

The `AnalyzeResponse` model validates the final result returned by the workflow.

### Response Constraints

| Field | Validation |
|---|---|
| Label | Safe, Suspicious, or Uncertain |
| Confidence | Numeric value within the configured valid range |
| Status | Valid analysis status |
| Explanation | Maximum configured length |
| Reply | Maximum configured length |

Conceptual response example:

```json
{
  "label": "uncertain",
  "confidence": 0.65,
  "status": "success",
  "explanation": "The message requires further verification.",
  "reply": "Please verify this request through an official channel."
}
```

This is an illustrative response. Actual field names, optional fields, and status values must match the implemented Pydantic schema.

## 4.4 HTTP Status and Failure Behavior

| HTTP Status | Scenario | Behavior |
|---|---|---|
| 200 | Successful analysis | Returns validated analysis result |
| 413 | Request body too large | Request rejected by middleware |
| 422 | Invalid request data | FastAPI/Pydantic validation error |
| 429 | Rate limit exceeded | Request rejected by middleware |
| 500 | Unexpected server failure | Returns generic error response |

### Classifier Failure Behavior

A classifier failure normally does not produce an HTTP 500 response.

Instead:

```text
Classifier Failure
       |
       v
Fallback Node
       |
       v
Label = Uncertain
       |
       v
Status = Degraded
       |
       v
HTTP 200 Response
```

This allows the frontend to receive a valid, cautious analysis result even when the classification service is unavailable.

Unexpected route or workflow failures return a generic 500 response without exposing detailed internal exception content.

---

---

# 5. Configuration and Error Handling

## 5.1 Configuration Module

**File:** `backend/app/config/settings.py`

The application loads and validates settings during startup.

Configuration sources include:

- Environment variables.
- `backend/.env` for local development.
- Hosting-platform secret stores for deployment.

### Configuration Responsibilities

- Load provider configuration.
- Validate required settings.
- Configure API behavior.
- Configure request and message limits.
- Configure allowed CORS origins.
- Configure classifier selection.

### Environment Variable Example

```env
# Frontend
VITE_API_BASE_URL=http://localhost:8000/api/v1

# Backend
# Add the provider and application settings
# required by your implementation.
```

**Security requirements:**

1. Never commit real API keys.
2. Keep local `.env` files ignored by Git.
3. Use `.env.example` for non-secret configuration examples.
4. Store production secrets in hosting-platform secret management.
5. Do not include credentials in logs or documentation.

---

## 5.2 Error Handling and Resilience

ScamGuard uses multiple levels of error handling to prevent failures from producing misleading classification results.

| Component | Failure | Handling |
|---|---|---|
| Frontend API | Network failure | Display explicit communication error |
| Frontend API | Unknown label | Normalize to Uncertain |
| Middleware | Oversized request | Return 413 |
| Middleware | Rate limit exceeded | Return 429 |
| Input validation | Invalid message | Return 422 |
| Local classifier | Model failure | Route to fallback |
| External classifier | Provider failure | Route to fallback |
| Explanation LLM | Provider or validation failure | Use deterministic explanation |
| Workflow | Unexpected failure | Return generic 500 |
| Local history | Invalid record | Ignore invalid record |

### Core Resilience Principles

- Classification failure must never result in Safe.
- Explanation failure must not change the classification.
- Invalid model output must not be trusted.
- External provider errors must not expose internal details.
- Uncertain results must encourage independent verification.

---

---

# 6. Design Decisions, Future Improvements, and Final Summary

## 6.1 Implementation Constraints and Design Decisions

| Area | Current Design Decision |
|---|---|
| Frontend history | Browser Local Storage |
| History capacity | Maximum 100 records |
| Backend database | No persistent database required for the described flow |
| Classification | Local or configured external classifier |
| Explanation | Optional LLM |
| Orchestration | LangGraph |
| Confidence policy | Definitive labels require confidence ≥ 0.80 |
| Failure classification | Uncertain |
| Explanation fallback | Deterministic text |
| Request limiting | In-memory per-client rate limit |
| Logging | Request metadata without message contents |

### Important Limitations

1. Local history is specific to the current browser/device.
2. Dashboard calculations do not represent global user statistics.
3. In-memory rate limiting is not shared between separate backend instances.
4. External classification and explanation depend on provider availability when enabled.
5. Pattern-based redaction is not a guarantee that all sensitive information will be removed.

---

## 6.2 Future Technical Improvements

The following improvements can be considered as the project grows. They are not part of the currently described implementation.

| Improvement | Potential Benefit |
|---|---|
| Redis-based rate limiting | Shared rate limits across backend instances |
| Persistent database | Cross-device history and account-level analytics |
| Authentication and authorization | User-specific workspaces |
| Background processing | Better handling of longer analysis tasks |
| Centralized monitoring | Operational visibility and alerting |
| Model version tracking | Better model evaluation and reproducibility |
| Automated CI pipeline | Consistent testing before merging |
| Expanded privacy testing | Stronger validation of redaction behavior |

---

## 6.3 Final Architecture Summary

ScamGuard separates the application into independent frontend, API, workflow, and AI service responsibilities.

The React frontend collects messages, communicates with FastAPI, and presents results. The backend validates requests and coordinates classification through LangGraph. The selected classifier produces the classification result, while the confidence policy determines whether that result can be presented as Safe or Suspicious. The optional explanation client provides additional context without changing the classification.

Local history stores only limited analysis metadata in the browser. Backend middleware provides request identification, body-size controls, rate limiting, and privacy-conscious logging.

The overall design prioritizes modularity, cautious classification, explicit failure handling, and separation of responsibilities.

**Core Design Principle:**

> ScamGuard must prefer an Uncertain result over an unsupported Safe or Suspicious classification. The explanation layer may clarify a result, but it must never override the classifier's decision.

import axios from "axios";
import type { AnalysisResult, Classification } from "./types";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
});

function rememberApiStatus(status: "online" | "offline"): void {
  try {
    localStorage.setItem("scamguard-api-status", status);
    window.dispatchEvent(new Event("scamguard-api-status"));
  } catch {
    console.warn("ScamGuard could not save the API connection status in local storage.");
  }
}

function findString(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function normalizeClassification(value: unknown): Classification {
  if (typeof value !== "string") return "UNCERTAIN";
  const normalized = value.trim().toUpperCase();
  if (["SAFE", "LEGIT", "LEGITIMATE", "HAM", "BENIGN", "NOT_SCAM", "NOT A SCAM"].includes(normalized)) return "SAFE";
  if (["SUSPICIOUS", "SCAM", "FRAUD", "SPAM", "PHISHING", "MALICIOUS"].includes(normalized)) return "SUSPICIOUS";
  return "UNCERTAIN";
}

function toResult(payload: unknown): AnalysisResult {
  if (!payload || typeof payload !== "object") {
    return {
      classification: "UNCERTAIN",
      confidence: null,
      confidenceLevel: "unknown",
      explanation: "The analysis service returned an unreadable response. Verify the message independently.",
      reply: "I couldn’t read the analysis result. Please try again.",
      indicators: [],
      externalProcessing: false,
    };
  }

  const root = payload as Record<string, unknown>;
  const nested = root.result && typeof root.result === "object" ? root.result as Record<string, unknown> : root;
  const classificationValue = nested.classification ?? nested.label ?? nested.prediction ?? nested.category ?? nested.result;
  const explanation = findString(nested, ["explanation", "llm_explanation", "reasoning", "analysis", "reason", "message", "details"])
    || findString(root, ["explanation", "llm_explanation", "reasoning", "analysis", "reason", "details"])
    || "No explanation was provided by the analysis service. Verify the message independently.";
  const reply = findString(nested, ["reply", "assistant_reply", "response"])
    || findString(root, ["reply", "assistant_reply", "response"])
    || "I’ve analyzed the message. Review the assessment above and verify unexpected requests independently.";
  const rawConfidence = nested.confidence_score
    ?? nested.probability
    ?? nested.score
    ?? (typeof nested.confidence === "number" ? nested.confidence : null)
    ?? root.confidence_score
    ?? root.probability
    ?? root.score
    ?? (typeof root.confidence === "number" ? root.confidence : null);
  let confidence: number | null = null;
  if (typeof rawConfidence === "number" && Number.isFinite(rawConfidence)) {
    confidence = Math.round(Math.max(0, Math.min(1, rawConfidence > 1 ? rawConfidence / 100 : rawConfidence)) * 100);
  }
  const rawIndicators = nested.indicators ?? nested.detected_indicators ?? nested.signals ?? root.indicators ?? root.detected_indicators ?? root.signals;
  const indicators = Array.isArray(rawIndicators)
    ? rawIndicators.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : typeof rawIndicators === "string" ? [rawIndicators] : [];
  const rawConfidenceLevel = nested.confidence_level ?? nested.confidence ?? root.confidence_level ?? root.confidence;
  const confidenceLevel = typeof rawConfidenceLevel === "string"
    && ["high", "medium", "low", "unknown"].includes(rawConfidenceLevel.toLowerCase())
    ? rawConfidenceLevel.toLowerCase()
    : null;

  return {
    classification: normalizeClassification(classificationValue),
    confidence,
    confidenceLevel,
    explanation,
    reply,
    indicators,
    externalProcessing: nested.external_processing === true || root.external_processing === true,
  };
}

export async function analyzeMessage(message: string): Promise<AnalysisResult> {
  try {
    const response = await client.post("/analyze", { message });
    rememberApiStatus("online");
    const body = response.data && typeof response.data === "object" ? response.data as Record<string, unknown> : null;
    if (body && (body.success === false || ["error", "failed", "failure"].includes(String(body.status).toLowerCase()))) {
      throw new Error(findString(body, ["detail", "message", "error"]) || "The classifier could not complete this analysis. Please try again.");
    }
    const result = toResult(response.data);
    if (result.classification === "UNCERTAIN" && !result.explanation) {
      result.explanation = "The service could not confidently classify this message. Verify it independently.";
    }
    return result;
  } catch (error) {
    if (error instanceof Error && !axios.isAxiosError(error)) throw error;
    if (axios.isAxiosError(error)) {
      rememberApiStatus(error.response ? "online" : "offline");
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        throw new Error("Analysis timed out. Please try again.");
      }
      const detail = error.response?.data && typeof error.response.data === "object"
        ? findString(error.response.data as Record<string, unknown>, ["detail", "message", "error"])
        : null;
      if (error.response?.status === 422 || error.response?.status === 400) {
        throw new Error(detail || "The message could not be validated. Check it and try again.");
      }
      if (error.response) throw new Error(detail || `Analysis failed (HTTP ${error.response.status}). Please try again.`);
      throw new Error("Could not reach the analysis service. Check that the backend is running and try again.");
    }
    throw error instanceof Error ? error : new Error("An unexpected error occurred during analysis.");
  }
}

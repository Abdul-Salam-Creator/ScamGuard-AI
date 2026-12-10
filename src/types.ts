export type Classification = "SAFE" | "SUSPICIOUS" | "UNCERTAIN";
export type SourceType = "SMS" | "WhatsApp";

export interface AnalysisResult {
  classification: Classification;
  confidence: number | null;
  confidenceLevel: string | null;
  explanation: string;
  reply: string;
  indicators: string[];
  externalProcessing: boolean;
}

export interface HistoryItem {
  id: string;
  classification: Classification;
  confidence: number | null;
  source: SourceType;
  createdAt: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

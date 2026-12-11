import type { HistoryItem } from "./types";

export const sampleHistory: HistoryItem[] = [
  { id: "sample-1", classification: "SUSPICIOUS", confidence: 96, source: "SMS", createdAt: new Date(Date.now() - 12 * 60_000).toISOString() },
  { id: "sample-2", classification: "SAFE", confidence: 91, source: "WhatsApp", createdAt: new Date(Date.now() - 48 * 60_000).toISOString() },
  { id: "sample-3", classification: "UNCERTAIN", confidence: 54, source: "SMS", createdAt: new Date(Date.now() - 3 * 60 * 60_000).toISOString() },
  { id: "sample-4", classification: "SAFE", confidence: 88, source: "SMS", createdAt: new Date(Date.now() - 5 * 60 * 60_000).toISOString() },
  { id: "sample-5", classification: "SUSPICIOUS", confidence: 98, source: "WhatsApp", createdAt: new Date(Date.now() - 21 * 60 * 60_000).toISOString() },
];

export function readHistory(): HistoryItem[] {
  try {
    const stored = localStorage.getItem("scamguard-history");
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isHistoryItem) : [];
  } catch {
    return [];
  }
}

function isHistoryItem(value: unknown): value is HistoryItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string"
    && ["SAFE", "SUSPICIOUS", "UNCERTAIN"].includes(String(item.classification))
    && (item.confidence === null || typeof item.confidence === "number")
    && (item.source === "SMS" || item.source === "WhatsApp")
    && typeof item.createdAt === "string"
    && Number.isFinite(Date.parse(item.createdAt));
}

export function saveHistory(item: HistoryItem): void {
  const history = readHistory();
  localStorage.setItem("scamguard-history", JSON.stringify([item, ...history].slice(0, 100)));
}

export function formatTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

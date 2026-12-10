import type { Classification } from "../types";

export function Badge({ value }: { value: Classification }) {
  const label = value === "SAFE" ? "Safe" : value === "SUSPICIOUS" ? "Suspicious" : "Uncertain";
  return <span className={`badge badge-${value.toLowerCase()}`}><i />{label}</span>;
}

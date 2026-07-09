import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Maps a 0–1 confidence score to a position label on the spectrum gradient.
 * Used by the confidence bar component (Phase 2) — kept here since both
 * charts and cards need the same mapping logic. */
export function confidenceToLabel(confidence: number): "low" | "medium" | "high" {
  if (confidence < 0.34) return "low";
  if (confidence < 0.67) return "medium";
  return "high";
}

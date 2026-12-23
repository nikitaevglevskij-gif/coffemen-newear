import type { SavedPrediction } from "../types.ts";
export const STORAGE_KEY = "coffemen.predictions.v1";
export const MAX_HISTORY = 366;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function validRecord(value: unknown): value is SavedPrediction {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  if (typeof p.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.day))
    return false;
  const timestamp = Date.parse(`${p.day}T12:00:00Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === p.day &&
    typeof p.id === "string" &&
    p.id.length > 0 &&
    p.id.length < 100 &&
    typeof p.text === "string" &&
    p.text.length > 0 &&
    p.text.length <= 1000 &&
    typeof p.collection === "string" &&
    p.collection.length < 100 &&
    typeof p.receivedAt === "string" &&
    Number.isFinite(Date.parse(p.receivedAt))
  );
}

export function decodeHistory(raw: string | null): SavedPrediction[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !data ||
      typeof data !== "object" ||
      !("version" in data) ||
      data.version !== 1 ||
      !("predictions" in data) ||
      !Array.isArray(data.predictions)
    )
      return [];
    const days = new Set<string>();
    return data.predictions
      .filter(validRecord)
      .sort((a, b) => b.day.localeCompare(a.day))
      .filter((p) => {
        if (days.has(p.day)) return false;
        days.add(p.day);
        return true;
      })
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function readHistory(storage?: StorageLike): SavedPrediction[] {
  try {
    return decodeHistory((storage ?? window.localStorage).getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeHistory(
  history: SavedPrediction[],
  storage?: StorageLike,
): boolean {
  try {
    (storage ?? window.localStorage).setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        predictions: history.slice(0, MAX_HISTORY),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function mergeHistory(
  ...sources: SavedPrediction[][]
): SavedPrediction[] {
  const byDay = new Map<string, SavedPrediction>();
  for (const source of sources)
    for (const record of source) {
      if (!byDay.has(record.day)) byDay.set(record.day, record);
    }
  return [...byDay.values()]
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, MAX_HISTORY);
}

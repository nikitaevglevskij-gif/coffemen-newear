import type { Prediction, SavedPrediction } from "../types.ts";

export function choosePrediction(
  pool: Prediction[],
  history: SavedPrediction[],
  random = Math.random,
): Prediction {
  if (pool.length === 0) throw new Error("В коллекции нет предсказаний");
  const seen = new Set(history.map((p) => p.id));
  const unseen = pool.filter((p) => !seen.has(p.id));
  const candidates = unseen.length
    ? unseen
    : pool.filter((p) => p.id !== history[0]?.id);
  const available = candidates.length ? candidates : pool;
  return available[
    Math.min(
      available.length - 1,
      Math.max(0, Math.floor(random() * available.length)),
    )
  ];
}

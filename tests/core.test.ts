import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  formatCountdown,
  moscowDay,
  nextMoscowMidnight,
  secondsUntilMidnight,
} from "../src/lib/time.ts";
import {
  decodeHistory,
  mergeHistory,
  readHistory,
  writeHistory,
  STORAGE_KEY,
  MAX_HISTORY,
} from "../src/lib/storage.ts";
import { choosePrediction } from "../src/lib/predictions.ts";
import { predictions } from "../src/data/predictions.ts";
import type { SavedPrediction } from "../src/types.ts";

const record = (
  day = "2027-01-01",
  id = "winter-2027-001",
): SavedPrediction => ({
  id,
  day,
  text: "Тестовое предсказание",
  collection: "winter-2027",
  receivedAt: `${day}T08:30:00Z`,
});

test("Moscow day changes at 21:00 UTC, including New Year", () => {
  assert.equal(moscowDay(new Date("2026-12-31T20:59:59Z")), "2026-12-31");
  assert.equal(moscowDay(new Date("2026-12-31T21:00:00Z")), "2027-01-01");
  assert.equal(moscowDay(new Date("2027-01-01T22:30:00-05:00")), "2027-01-02");
});

test("countdown reaches one second, then starts a new Moscow day", () => {
  assert.equal(secondsUntilMidnight(new Date("2026-12-31T20:59:59Z")), 1);
  assert.equal(secondsUntilMidnight(new Date("2026-12-31T21:00:00Z")), 86400);
  assert.equal(
    nextMoscowMidnight(new Date("2027-02-28T15:00:00Z")),
    Date.parse("2027-02-28T21:00:00Z"),
  );
  assert.equal(formatCountdown(3661), "01 : 01 : 01");
});

test("106 unique nonempty predictions with stable unique IDs", () => {
  assert.equal(predictions.length, 106);
  assert.equal(
    new Set(predictions.map((p) => p.text)).size,
    predictions.length,
  );
  assert.equal(new Set(predictions.map((p) => p.id)).size, predictions.length);
  assert.ok(
    predictions.every((p) => p.text.trim().length > 0 && p.text.length < 220),
  );
});

const originals = JSON.parse(
  readFileSync(
    new URL("./fixtures/original-predictions.json", import.meta.url),
    "utf8",
  ),
);
const additions = JSON.parse(
  readFileSync(
    new URL("./fixtures/additional-predictions.json", import.meta.url),
    "utf8",
  ),
);

test("all original records are unchanged; all 42 requested texts have stable appended IDs", () => {
  assert.equal(originals.length, 64);
  assert.equal(additions.length, 42);
  assert.deepEqual(predictions.slice(0, 64), originals);
  assert.deepEqual(
    predictions.slice(64).map((p) => p.text),
    additions,
  );
  assert.deepEqual(
    predictions.slice(64).map((p) => p.id),
    additions.map(
      (_: string, i: number) =>
        `winter-2027-${String(i + 65).padStart(3, "0")}`,
    ),
  );
});

test("original v1 history still loads unchanged and excludes received IDs from the expanded collection", () => {
  const previous = originals.map(
    (p: { id: string; text: string }, i: number) => ({
      ...record(
        new Date(Date.UTC(2026, 9, i + 1)).toISOString().slice(0, 10),
        p.id,
      ),
      text: p.text,
    }),
  );
  const loaded = decodeHistory(
    JSON.stringify({ version: 1, predictions: previous }),
  );
  assert.deepEqual(loaded, [...previous].reverse());
  assert.equal(
    choosePrediction(predictions, loaded, () => 0).id,
    "winter-2027-065",
  );
});

test("unseen predictions are used first; exhausted collection avoids immediate repeat", () => {
  const first = predictions[0];
  assert.notEqual(
    choosePrediction(predictions, [record("2027-01-01", first.id)], () => 0).id,
    first.id,
  );
  const all = predictions.map((p) => ({ ...record(), id: p.id }));
  assert.notEqual(choosePrediction(predictions, all, () => 0).id, first.id);
  assert.equal(choosePrediction([first], all).id, first.id);
  assert.throws(() => choosePrediction([], []));
});

test("storage safely rejects invalid JSON, schema, malformed dates and invalid entries", () => {
  for (const raw of [
    null,
    "{oops",
    "null",
    "[]",
    "{}",
    '{"version":2,"predictions":[]}',
  ])
    assert.deepEqual(decodeHistory(raw), []);
  const decoded = decodeHistory(
    JSON.stringify({
      version: 1,
      predictions: [
        null,
        {},
        record("2027-02-30"),
        { ...record(), text: 24 },
        record(),
      ],
    }),
  );
  assert.deepEqual(decoded, [record()]);
});

test("history deduplicates calendar days, sorts newest first, and preserves storage winner", () => {
  const decoded = decodeHistory(
    JSON.stringify({
      version: 1,
      predictions: [record(), record("2027-01-02"), record()],
    }),
  );
  assert.equal(decoded.length, 2);
  assert.equal(decoded[0].day, "2027-01-02");
  assert.deepEqual(
    mergeHistory(
      [record("2027-01-01", "stored")],
      [record("2027-01-01", "stale")],
    ),
    [record("2027-01-01", "stored")],
  );
});

test("blocked storage does not crash; written records roundtrip", () => {
  const denied = {
    getItem() {
      throw new Error("denied");
    },
    setItem() {
      throw new Error("quota");
    },
  };
  assert.deepEqual(readHistory(denied), []);
  assert.equal(writeHistory([record()], denied), false);
  let raw = "";
  const storage = {
    getItem(key: string) {
      assert.equal(key, STORAGE_KEY);
      return raw;
    },
    setItem(_key: string, value: string) {
      raw = value;
    },
  };
  assert.equal(writeHistory([record()], storage), true);
  assert.deepEqual(readHistory(storage), [record()]);
});

test("history is bounded", () => {
  const entries = Array.from({ length: 500 }, (_, i) =>
    record(new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10)),
  );
  assert.equal(mergeHistory(entries).length, MAX_HISTORY);
});

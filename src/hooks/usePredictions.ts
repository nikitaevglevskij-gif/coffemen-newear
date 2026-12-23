import { useCallback, useEffect, useRef, useState } from "react";
import { predictions } from "../data/predictions";
import { moscowDay } from "../lib/time";
import {
  mergeHistory,
  readHistory,
  STORAGE_KEY,
  writeHistory,
} from "../lib/storage";
import { choosePrediction } from "../lib/predictions";
import type { SavedPrediction } from "../types";

export function usePredictions() {
  const [history, setHistory] = useState(readHistory);
  const [day, setDay] = useState(() => moscowDay());
  const [opening, setOpening] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const openingRef = useRef(false);
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = history.find((p) => p.day === day);

  useEffect(() => {
    mounted.current = true;
    const sync = () => {
      setDay(moscowDay());
      setHistory((previous) => mergeHistory(readHistory(), previous));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) sync();
    };
    const interval = setInterval(() => setDay(moscowDay()), 1000);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      mounted.current = false;
      clearInterval(interval);
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const open = useCallback(async () => {
    if (openingRef.current) return;
    openingRef.current = true;
    setOpening(true);

    const reveal = () => {
      if (!mounted.current) return;
      const now = new Date();
      const currentDay = moscowDay(now);
      const latest = mergeHistory(readHistory(), history);
      let saved = latest.find((p) => p.day === currentDay);
      if (!saved) {
        const selected = choosePrediction(predictions, latest);
        saved = {
          id: selected.id,
          text: selected.text,
          collection: selected.collection,
          day: currentDay,
          receivedAt: now.toISOString(),
        } satisfies SavedPrediction;
        const updated = mergeHistory([saved], latest);
        setStorageWarning(!writeHistory(updated));
        setHistory(updated);
      } else setHistory(latest);
      setDay(currentDay);
      setOpening(false);
      openingRef.current = false;
    };

    const finish = async () => {
      // Web Locks serialize simultaneous openings in tabs where supported.
      try {
        if (navigator.locks?.request)
          await navigator.locks.request("coffemen-daily-prediction", reveal);
        else reveal();
      } catch {
        reveal();
      }
    };
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    timer.current = setTimeout(
      () => {
        void finish();
      },
      reduced ? 120 : 2400,
    );
  }, [history]);

  return { history, today, opening, open, storageWarning };
}

import { forwardRef } from "react";
import { Icon } from "./Icon";
import type { SavedPrediction } from "../types";

function WinterDrawing() {
  return (
    <svg
      className="winter-drawing"
      viewBox="0 0 280 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m66 55 57-43 29 28 16-14 48 29M90 41l33-29-7 24 12-10 10 16 7-5m1 1 22-12-5 15 9-5 20 17M109 31l-4 14-9 10m53-14 14 14M54 55h172" />
      {[26, 47, 237, 258].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} ${i % 2 ? 18 : 6}) scale(${i % 2 ? 0.72 : 1})`}
        >
          <path d="M0 0v48M0 3l-5 8 5-3 5 3-5-8M0 12l-9 11 9-4 9 4-9-11M0 22l-12 12 12-4 12 4-12-12M0 32l-15 12 15-4 15 4-15-12" />
        </g>
      ))}
    </svg>
  );
}

export const PredictionCard = forwardRef<
  HTMLElement,
  { prediction: SavedPrediction }
>(function PredictionCard({ prediction }, ref) {
  return (
    <article
      ref={ref}
      className="prediction-card"
      tabIndex={-1}
      aria-label="Твоё предсказание дня"
    >
      <h2 className="paper-heading">
        Твоё
        <br />
        предсказание дня
      </h2>
      <div className="paper-divider">
        <span />
        <Icon name="snow" size={20} />
        <span />
      </div>
      <p
        className={`prediction-text ${prediction.text.length > 100 ? "prediction-text--long" : ""}`}
      >
        {prediction.text}
      </p>
      <WinterDrawing />
      <span className="paper-year">COFFEMEN · 2027</span>
    </article>
  );
});

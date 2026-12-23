import type { Ref } from "react";
import { SnowEffect } from "./SnowEffect";
import { PredictionCard } from "./PredictionCard";
import type { SavedPrediction } from "../types";

export function SnowGlobe({
  opening,
  prediction,
  cardRef,
}: {
  opening: boolean;
  prediction?: SavedPrediction;
  cardRef: Ref<HTMLElement>;
}) {
  return (
    <div
      className={`globe-stage ${opening ? "is-opening" : ""} ${prediction ? "is-revealed" : ""}`}
      aria-busy={opening}
    >
      <div className="globe-halo" aria-hidden="true" />
      <div className="globe-object">
        <picture>
          <source
            srcSet={`${import.meta.env.BASE_URL}images/snow-globe-640.webp 640w, ${import.meta.env.BASE_URL}images/snow-globe.webp 1024w`}
            sizes="(max-width: 700px) 100vw, 600px"
            type="image/webp"
          />
          <img
            className="globe-image"
            src={`${import.meta.env.BASE_URL}images/snow-globe.webp`}
            alt={
              prediction
                ? ""
                : "Стеклянный снежный шар с миниатюрной кофейней COFFEMEN, заснеженной ёлкой и тёплым светом фонаря"
            }
            width="1024"
            height="1024"
            fetchPriority="high"
          />
        </picture>
        <div className="globe-snow">
          <SnowEffect active={opening} />
        </div>
        <div className="globe-light" aria-hidden="true" />
        {prediction && <PredictionCard ref={cardRef} prediction={prediction} />}
      </div>
      <span className="globe-ground" aria-hidden="true" />
    </div>
  );
}

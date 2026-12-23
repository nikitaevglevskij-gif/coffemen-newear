import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function TipsScrollButton() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Let the paper's 550 ms entrance finish before revealing the next action.
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(() => setReady(true), reduced ? 0 : 550);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;

  return (
    <div className="tips-scroll-wrap">
      <button
        type="button"
        className="tips-scroll-button"
        aria-label="Перейти к чаевым"
        aria-controls="tips"
        onClick={() => {
          document.getElementById("tips")?.scrollIntoView({
            block: "start",
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "auto"
              : "smooth",
          });
        }}
      >
        <Icon name="down" size={25} />
      </button>
    </div>
  );
}

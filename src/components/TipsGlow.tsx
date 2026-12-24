import { useEffect, useId, useRef, type CSSProperties } from "react";

// Nested, centered strokes approximate a continuous light envelope along the path.
// A 50-unit dash period on a 100-unit contour produces two opposite highlights.
const taper = Array.from({ length: 20 }, (_, index) => {
  const progress = (index + 1) / 20;
  const intensity = Math.sin((progress * Math.PI) / 2) ** 2;
  const previous = Math.sin(((index / 20) * Math.PI) / 2) ** 2;
  return {
    length: 24 - index * 1.15,
    opacity: (intensity - previous) / (1 - previous),
  };
});

export function TipsGlow() {
  const filterId = `tips-bloom-${useId().replace(/:/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let inView = false;
    const update = () => {
      svg.style.setProperty(
        "--glow-play-state",
        inView && !document.hidden ? "running" : "paused",
      );
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        update();
      },
      { rootMargin: "64px" },
    );
    observer.observe(svg);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="tips-border-glow"
      aria-hidden="true"
      focusable="false"
      width="100%"
      height="100%"
    >
      <defs>
        <filter
          id={filterId}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feMorphology
            in="SourceAlpha"
            operator="dilate"
            radius="4"
            result="light"
          />
          <feGaussianBlur in="light" stdDeviation="16" result="far-blur" />
          <feFlood floodColor="#B87515" floodOpacity="0.7" />
          <feComposite in2="far-blur" operator="in" result="far-glow" />
          <feGaussianBlur in="light" stdDeviation="8" result="ambient-blur" />
          <feFlood floodColor="#E9A020" floodOpacity="0.65" />
          <feComposite in2="ambient-blur" operator="in" result="ambient-glow" />
          <feGaussianBlur
            in="SourceAlpha"
            stdDeviation="2.5"
            result="bloom-blur"
          />
          <feFlood floodColor="#FFC247" />
          <feComposite in2="bloom-blur" operator="in" result="bloom" />
          <feMerge>
            <feMergeNode in="far-glow" />
            <feMergeNode in="ambient-glow" />
            <feMergeNode in="bloom" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g className="tips-border-light" filter={`url(#${filterId})`}>
        {taper.map(({ length, opacity }, index) => (
          <rect
            key={index}
            className="tips-light-path"
            x="1"
            y="1"
            rx="15"
            pathLength="100"
            strokeDasharray={`${length} ${50 - length}`}
            strokeOpacity={opacity}
            style={
              {
                "--beam-from": `${length / 2 - 12.5}px`,
                "--beam-to": `${length / 2 - 112.5}px`,
              } as CSSProperties
            }
          />
        ))}
      </g>
    </svg>
  );
}

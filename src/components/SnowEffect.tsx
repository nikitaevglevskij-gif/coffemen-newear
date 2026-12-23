import type { CSSProperties } from "react";
export function SnowEffect({
  active = false,
  ambient = false,
}: {
  active?: boolean;
  ambient?: boolean;
}) {
  const count = ambient ? 17 : 38;
  return (
    <div
      className={`snow-effect ${ambient ? "snow-effect--ambient" : ""} ${active ? "snow-effect--active" : ""}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={
            {
              "--x": `${(i * 37 + 13) % 100}%`,
              "--delay": `${-(i * 1.37)}s`,
              "--duration": `${ambient ? 15 + (i % 9) : 6 + (i % 6)}s`,
              "--size": `${i % 5 === 0 ? 3 : 1 + (i % 3) * 0.5}px`,
              "--drift": `${((i * 17) % 65) - 32}px`,
              "--alpha": 0.25 + (i % 5) * 0.13,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

import type { CSSProperties } from "react";
type Name =
  | "snow"
  | "share"
  | "history"
  | "close"
  | "copy"
  | "check"
  | "heart"
  | "help"
  | "back"
  | "down"
  | "coffee"
  | "sparkle"
  | "qr";
const shapes: Record<Name, React.ReactNode> = {
  snow: (
    <>
      <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M8 4l4 4 4-4M8 20l4-4 4 4M3 11l5-1-1-5M21 13l-5 1 1 5M7 19l1-5-5-1M17 5l-1 5 5 1" />
    </>
  ),
  share: (
    <>
      <path d="M12 15V2m-4 4 4-4 4 4M6 9H4v12h16V9h-2" />
    </>
  ),
  history: (
    <>
      <rect x="5" y="6" width="13" height="15" rx="2" />
      <path d="M9 2h11a2 2 0 0 1 2 2v13M9 11h5m-5 4h5" />
    </>
  ),
  close: <path d="m6 6 12 12M6 18 18 6" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="13" rx="2" />
      <path d="M15 4V3H4v13h1" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  heart: (
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 8.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 16h.01" />
    </>
  ),
  back: <path d="m14 5-7 7 7 7" />,
  down: <path d="M12 3v17m-7-7 7 7 7-7" />,
  coffee: (
    <>
      <path d="M4 8h13v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM17 9h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2m4-2v2" />
    </>
  ),
  sparkle: (
    <path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z" />
  ),
  qr: (
    <>
      <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
      <path d="M8 12h8m-4-4v8" />
    </>
  ),
};
export function Icon({
  name,
  size = 22,
  style,
}: {
  name: Name;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      {shapes[name]}
    </svg>
  );
}

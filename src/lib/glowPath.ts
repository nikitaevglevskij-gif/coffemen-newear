export const GLOW_DURATION = 30_000;
export const GLOW_PADDING = 56;

// Offsets are measured in arc length, not equal amounts of time per side.
// Five-degree chords differ from the true arc speed by less than 0.04%.
export function glowPath(width: number, height: number, cornerRadius: number) {
  const w = Math.max(2, width - 2);
  const h = Math.max(2, height - 2);
  const r = Math.min(cornerRadius, w / 2, h / 2);
  const horizontal = w - 2 * r;
  const vertical = h - 2 * r;
  const quarter = (Math.PI * r) / 2;
  const perimeter = 2 * (horizontal + vertical) + 4 * quarter;
  const radius = Math.min(perimeter * 0.12, Math.min(w, h) * 0.9);
  const points: { x: number; y: number; distance: number }[] = [];
  let distance = 0;
  const add = (x: number, y: number) => points.push({ x: x + 1, y: y + 1, distance });
  const line = (x: number, y: number, length: number) => {
    distance += length;
    add(x, y);
  };
  const arc = (cx: number, cy: number, startAngle: number) => {
    const startDistance = distance;
    for (let i = 1; i <= 18; i++) {
      const angle = startAngle + (i * Math.PI) / 36;
      distance = startDistance + (quarter * i) / 18;
      add(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    }
  };
  add(r, 0);
  line(w - r, 0, horizontal);
  arc(w - r, r, -Math.PI / 2);
  line(w, h - r, vertical);
  arc(w - r, h - r, 0);
  line(r, h, horizontal);
  arc(r, h - r, Math.PI / 2);
  line(0, r, vertical);
  arc(r, r, Math.PI);
  return { points, perimeter, radius };
}

export function glowKeyframes(width: number, height: number, radius: number) {
  const path = glowPath(width, height, radius);
  return {
    ...path,
    frames: path.points.map(({ x, y, distance }, index) => ({
      offset: index === path.points.length - 1 ? 1 : distance / path.perimeter,
      transform: `translate3d(${x + GLOW_PADDING - path.radius}px, ${y + GLOW_PADDING - path.radius}px, 0)`,
    })),
  };
}

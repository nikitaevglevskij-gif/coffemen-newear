import { useEffect, useRef, type CSSProperties } from "react";
import { GLOW_DURATION, GLOW_PADDING, glowKeyframes } from "../lib/glowPath";

const bands = [
  { name: "far", color: "184, 117, 21", opacity: 0.7, blur: 16, stroke: 9.4 },
  { name: "ambient", color: "233, 160, 32", opacity: 0.65, blur: 8, stroke: 9.4 },
  { name: "bloom", color: "255, 194, 71", opacity: 1, blur: 2.5, stroke: 1.4 },
  { name: "core", color: "255, 242, 181", opacity: 1, blur: 0, stroke: 1.4 },
] as const;

// These masks are rasterized only when the card dimensions change. No live SVG
// filter, animated gradient, shadow, or stroke is involved in the frame loop.
const maskCache = new Map<string, Promise<string[]>>();
function prepareMasks(width: number, height: number, radius: number) {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const key = `${width}/${height}/${radius}/${scale}`;
  const cached = maskCache.get(key);
  if (cached) return cached;
  const task = Promise.all(bands.map(async ({ blur, stroke }) => {
    const w = width + GLOW_PADDING * 2;
    const h = height + GLOW_PADDING * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><filter id="b" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><rect x="${GLOW_PADDING + 1}" y="${GLOW_PADDING + 1}" width="${width - 2}" height="${height - 2}" rx="${radius}" fill="none" stroke="white" stroke-width="${stroke}" ${blur ? 'filter="url(#b)"' : ""}/></svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Glow rasterization unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  }));
  maskCache.set(key, task);
  if (maskCache.size > 4) maskCache.delete(maskCache.keys().next().value!);
  task.catch(() => maskCache.delete(key));
  return task;
}

export function TipsGlow() {
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const layers = [...root.querySelectorAll<HTMLElement>(".tips-glow-band")];
    let animations: Animation[] = [];
    let inView = false;
    let disposed = false;
    let version = 0;
    let measured = { width: 0, height: 0, radius: 15 };
    let prepared = "";
    let pending = "";

    const syncPlayback = () => {
      const openDialog = document.querySelector("dialog[open]");
      const visible =
        inView && !document.hidden && !reduced.matches &&
        (!openDialog || openDialog.contains(root));
      root.dataset.state = reduced.matches
        ? "reduced"
        : visible ? "running" : "paused";
      const now = document.timeline.currentTime as number | null;
      for (const animation of animations) {
        if (visible && animation.playState !== "running") {
          const time = Number(animation.currentTime ?? 0);
          animation.play();
          if (now !== null) animation.startTime = now - time;
        } else if (!visible && animation.playState !== "paused") animation.pause();
      }
    };

    const prepare = async () => {
      const { width, height, radius } = measured;
      const key = `${width}/${height}/${radius}`;
      if (
        !inView || reduced.matches || width < 2 || height < 2 ||
        prepared === key || pending === key
      ) return;
      pending = key;
      const request = ++version;
      try {
        const masks = await prepareMasks(width, height, radius);
        if (
          disposed || request !== version ||
          key !== `${measured.width}/${measured.height}/${measured.radius}`
        ) return;
        const path = glowKeyframes(width, height, radius);
        // Preserve the phase across rotation/resizing instead of restarting the light.
        const phase = Number(animations[0]?.currentTime ?? GLOW_DURATION / 8) % GLOW_DURATION;
        for (const animation of animations) animation.cancel();
        animations = [];
        root.style.setProperty("--glow-card-width", `${width}px`);
        root.style.setProperty("--glow-diameter", `${path.radius * 2}px`);
        layers.forEach((layer, bandIndex) => {
          layer.style.maskImage = `url("${masks[bandIndex]}")`;
          layer.style.setProperty("-webkit-mask-image", `url("${masks[bandIndex]}")`);
          [...layer.children].forEach((beam, beamIndex) => {
            const animation = beam.animate(path.frames, {
              duration: GLOW_DURATION,
              iterations: Infinity,
              easing: "linear",
            });
            animation.pause();
            animation.currentTime = phase + beamIndex * GLOW_DURATION / 2;
            animations.push(animation);
          });
        });
        prepared = key;
        root.dataset.ready = "true";
        syncPlayback();
      } catch {
        // Keep the normal card border when a browser cannot prepare decoration.
        root.dataset.ready = "false";
      } finally {
        if (request === version) pending = "";
      }
    };
    const update = () => {
      syncPlayback();
      void prepare();
    };
    const resize = new ResizeObserver(([entry]) => {
      const bounds = root.getBoundingClientRect();
      // Only a resize reads geometry. Clip at the actual viewport edges,
      // including browsers with a non-overlay vertical scrollbar.
      root.style.setProperty("--glow-left", `${Math.min(GLOW_PADDING, Math.max(0, bounds.left))}px`);
      root.style.setProperty("--glow-right", `${Math.min(GLOW_PADDING, Math.max(0, document.documentElement.clientWidth - bounds.right))}px`);
      measured = {
        width: Math.round(entry.contentRect.width * 2) / 2,
        height: Math.round(entry.contentRect.height * 2) / 2,
        radius: parseFloat(getComputedStyle(root).getPropertyValue("--glow-radius")) || 15,
      };
      void prepare();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { rootMargin: "64px" });
    const dialogs = new MutationObserver(syncPlayback);
    dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    resize.observe(root);
    intersection.observe(root);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      disposed = true;
      ++version;
      for (const animation of animations) animation.cancel();
      resize.disconnect();
      intersection.disconnect();
      dialogs.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <span ref={rootRef} className="tips-border-glow" aria-hidden="true" data-ready="false">
      <span className="tips-glow-viewport">
        {bands.map(({ name, color, opacity }) => (
          <span
            key={name}
            className={`tips-glow-band tips-glow-band--${name}`}
            style={{ "--glow-rgb": color, opacity } as CSSProperties}
          >
            <i className="tips-glow-beam" />
            <i className="tips-glow-beam" />
          </span>
        ))}
      </span>
    </span>
  );
}

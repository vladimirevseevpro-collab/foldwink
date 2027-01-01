import { useEffect, useRef } from "react";

export interface PaperFrame {
  ctx: CanvasRenderingContext2D;
  /** Milliseconds; frozen at 0 when the player prefers reduced motion. */
  time: number;
  accent: string;
  /** Pointer position relative to the figure, -1 to 1 on the x axis. */
  look: number;
}

interface Props {
  size: number;
  draw: (frame: PaperFrame) => void;
  className?: string;
}

const FRAME_MS = 1000 / 30;

/**
 * A small animated paper figure. The origin sits in the middle and one unit is
 * just under a third of the canvas, so a figure about 2 units wide has room to move.
 */
export function PaperCanvas({ size, draw, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const repaint = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * ratio);
    canvas.height = Math.round(size * ratio);
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let look = 0;
    let lookTarget = 0;
    let raf = 0;
    let last = 0;
    let visible = true;

    const paint = (time: number) => {
      const accent = getComputedStyle(canvas).getPropertyValue("--theme-accent").trim();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const unit = size * ratio * 0.32;
      ctx.setTransform(unit, 0, 0, unit, canvas.width / 2, canvas.height / 2);
      ctx.lineJoin = "round";
      drawRef.current({ ctx, time, accent, look });
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      look += (lookTarget - look) * 0.08;
      paint(now);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (media?.matches) paint(0);
      else if (visible) raf = requestAnimationFrame(loop);
    };
    repaint.current = () => {
      if (media?.matches) paint(0);
    };
    const follow = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const offset = (event.clientX - box.left - box.width / 2) / (window.innerWidth / 2);
      lookTarget = Math.max(-1, Math.min(1, offset));
    };
    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          })
        : null;
    observer?.observe(canvas);
    window.addEventListener("pointermove", follow, { passive: true });
    media?.addEventListener("change", sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("pointermove", follow);
      media?.removeEventListener("change", sync);
    };
  }, [size]);

  // With reduced motion there is no loop, so state changes paint one still frame.
  useEffect(() => repaint.current());

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none block ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

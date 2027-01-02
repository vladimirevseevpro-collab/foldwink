import { useEffect, useRef } from "react";
import type { View } from "../../popup/stage";
import { deskAccent, loadPaperStage } from "./paperStage";

interface Props {
  width: number;
  height: number;
  /**
   * Describes the scene at `time` seconds since it appeared. With reduced
   * motion `still` is true and the scene is drawn once, already settled.
   */
  view: (time: number, look: number, still: boolean) => View;
  /** Shrinks with its parent instead of keeping the given size. */
  fluid?: boolean;
  maxRatio?: number;
}

/** Resting puppets need few pictures; a flight gets one per screen refresh. */
const TICK_MS = 1000 / 24;
const LOOK_STILL = 0.004;

/** A window onto the paper stage. Shows nothing until the stage is ready. */
export function PopupCanvas({ width, height, view, fluid = false, maxRatio = 2 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const repaint = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(maxRatio, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let stopTicking = () => {};

    void loadPaperStage().then((stage) => {
      if (!stage || disposed) return;
      let born = 0;
      let look = 0;
      let lookTarget = 0;
      let pose = -1;
      let visible = true;
      let timer = 0;
      let frame = 0;

      const paint = (time: number, still: boolean) =>
        stage.draw(ctx, viewRef.current(time, look, still), deskAccent());
      const tick = () => {
        // The opening scene covers the page; wait for it before starting to move.
        if (canvas.checkVisibility?.({ visibilityProperty: true }) === false) return false;
        born ||= performance.now();
        const time = (performance.now() - born) / 1000;
        const moving = Math.abs(lookTarget - look) > LOOK_STILL;
        if (moving) look += (lookTarget - look) * 0.16;
        const next = Math.floor(time * 12);
        const smooth = viewRef.current(time, look, false).smooth;
        if (next !== pose || moving || smooth) {
          pose = next;
          paint(time, false);
        }
        return smooth;
      };
      const pause = () => {
        window.clearTimeout(timer);
        cancelAnimationFrame(frame);
      };
      const run = () => {
        if (tick()) frame = requestAnimationFrame(run);
        else timer = window.setTimeout(run, TICK_MS);
      };
      const sync = () => {
        pause();
        if (media?.matches) paint(1, true);
        else if (visible && document.visibilityState === "visible") {
          run();
        }
      };
      repaint.current = () => {
        if (media?.matches) paint(1, true);
      };
      const follow = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        const offset = (event.clientX - box.left - box.width / 2) / (window.innerWidth / 2);
        lookTarget = Math.max(-1, Math.min(1, offset));
      };
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      observer.observe(canvas);
      window.addEventListener("pointermove", follow, { passive: true });
      document.addEventListener("visibilitychange", sync);
      media?.addEventListener("change", sync);
      sync();
      stopTicking = () => {
        pause();
        observer.disconnect();
        window.removeEventListener("pointermove", follow);
        document.removeEventListener("visibilitychange", sync);
        media?.removeEventListener("change", sync);
      };
    });
    return () => {
      disposed = true;
      stopTicking();
      repaint.current = () => {};
    };
  }, [width, height, maxRatio]);

  // With reduced motion there is no clock, so state changes paint one still frame.
  useEffect(() => repaint.current());

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none block"
      style={fluid ? { width: "100%", aspectRatio: `${width} / ${height}` } : { width, height }}
    />
  );
}

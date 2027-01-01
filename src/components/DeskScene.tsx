import { useEffect, useRef } from "react";
import { moveDeskLamp, startDeskLight } from "../fx/deskLight";
import { DeskAtmosphere } from "./DeskAtmosphere";

/**
 * Painted desk behind the game: a generated desk surface plus a few cut-out
 * props, layered for a light pseudo-3D parallax. The scene is pure CSS keyed
 * on `[data-theme]`, so only the active theme's images are requested. This
 * component only feeds the pointer / tilt position into two CSS variables on
 * <html> (the game mat's shadow reads them too); the layers ease with CSS.
 */
const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));

/** Pointer position → desk offset in [-1, 1] on both axes (0 = centre). */
export function pointerToDesk(x: number, y: number, width: number, height: number) {
  if (width <= 0 || height <= 0) return { x: 0, y: 0 };
  return { x: clampUnit((x / width) * 2 - 1), y: clampUnit((y / height) * 2 - 1) };
}

/** Device tilt → desk offset; a phone held at ~45° reads as centre. */
export function tiltToDesk(gamma: number, beta: number) {
  return { x: clampUnit(gamma / 25), y: clampUnit((beta - 45) / 25) };
}

/** Turntable frames in the pre-rendered crane sprite (public/desk/<theme>/crane.webp). */
export const CRANE_FRAMES = 9;

/** Horizontal desk offset → crane sprite frame, 0 … CRANE_FRAMES - 1. */
export function deskFrame(x: number, frames = CRANE_FRAMES) {
  return Math.round(((clampUnit(x) + 1) / 2) * (frames - 1));
}

export function DeskScene() {
  const ref = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => (lightRef.current ? startDeskLight(lightRef.current) : undefined), []);

  // Sparks, leaves and dust are decoration, so they arrive after the game.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void import("../fx/deskLife")
      .then(({ startDeskLife }) => {
        if (!gone && ref.current) stop = startDeskLife(ref.current);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !ref.current) return;
    const el = document.documentElement;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame: number | null = null;
    let x = 0;
    let y = 0;
    const commit = () => {
      frame = null;
      el.style.setProperty("--desk-x", x.toFixed(3));
      el.style.setProperty("--desk-y", y.toFixed(3));
      moveDeskLamp(x, y);
      el.style.setProperty("--desk-frame", String(deskFrame(x)));
    };
    const schedule = (next: { x: number; y: number }) => {
      x = next.x;
      y = next.y;
      if (frame === null) frame = requestAnimationFrame(commit);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      schedule(
        pointerToDesk(event.clientX, event.clientY, window.innerWidth, window.innerHeight),
      );
    };
    // Fires without a permission prompt on Android; iOS stays still, which is fine.
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      schedule(tiltToDesk(event.gamma, event.beta));
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
      if (frame !== null) cancelAnimationFrame(frame);
      el.style.removeProperty("--desk-x");
      el.style.removeProperty("--desk-y");
      el.style.removeProperty("--desk-frame");
    };
  }, []);

  return (
    <div ref={ref} className="fw-desk" aria-hidden="true" data-testid="desk-scene">
      <div className="fw-desk-layer fw-desk-base" />
      <canvas ref={lightRef} className="fw-desk-lit" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-c" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-b" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-a">
        <span className="fw-steam" />
        <span className="fw-steam" />
        <span className="fw-steam" />
      </div>
      <div className="fw-desk-shade" />
      <div className="fw-desk-light" />
      <div className="fw-desk-layer fw-desk-foot" />
      <DeskAtmosphere />
    </div>
  );
}

import { useEffect, useRef } from "react";

/**
 * Painted desk behind the game: a generated wood surface plus a few cut-out
 * props, layered for a light pseudo-3D parallax. The scene is pure CSS keyed
 * on `[data-theme]`, so a theme without a scene stays `display: none` and its
 * images are never requested. This component only feeds the pointer / tilt
 * position into two CSS variables; the layers ease themselves with CSS.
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

export function DeskScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame: number | null = null;
    let x = 0;
    let y = 0;
    const commit = () => {
      frame = null;
      el.style.setProperty("--desk-x", x.toFixed(3));
      el.style.setProperty("--desk-y", y.toFixed(3));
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
    };
  }, []);

  return (
    <div ref={ref} className="fw-desk" aria-hidden="true" data-testid="desk-scene">
      <div className="fw-desk-layer fw-desk-base" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-crane" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-pencil" />
      <div className="fw-desk-layer fw-desk-prop fw-desk-mug" />
    </div>
  );
}

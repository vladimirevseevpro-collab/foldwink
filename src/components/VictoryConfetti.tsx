import { useEffect, useRef } from "react";
import { rippleDesk } from "../fx/deskLight";
import { playPaperBurst } from "../fx/paper";

const PALETTE = ["#f3cb65", "#7bc88f", "#ea8878", "#bfa7f2", "#fffdf7"];

/** A flock of paper cranes lifts off behind the result card. */
export function VictoryConfetti() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { innerWidth: width, innerHeight: height } = window;
    rippleDesk(width / 2, height * 0.45, PALETTE[0]);
    return playPaperBurst(canvas, {
      x: width / 2,
      y: height * 0.78,
      spreadX: Math.min(width * 0.46, 620),
      colors: PALETTE,
      shards: Math.min(70, Math.floor(width / 9)),
      cranes: width < 640 ? 9 : 16,
      craneSize: width < 640 ? 26 : 40,
      durationMs: 4200,
    });
  }, []);

  // Above the desk scene, below everything else, without new stacking contexts
  // (the share sheet opens from inside the result column).
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 -z-[1] h-full w-full"
      aria-hidden="true"
    />
  );
}

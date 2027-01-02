import { useEffect, useRef } from "react";
import { rippleDesk } from "../fx/deskLight";
import { playPaperBurst } from "../fx/paper";
import { playFlock } from "../fx/paperFlight";
import { SOLVED_PAPER } from "../game/solvedColors";
import { hexToRgb } from "../progression/figures/paint";
import { canRenderPaper, loadPaperStage } from "./progression/paperStage";

const PALETTE = ["#f3cb65", "#7bc88f", "#ea8878", "#bfa7f2", "#fffdf7"];

/** A flock of paper cranes climbs past the result card, scraps fly up behind it. */
export function VictoryConfetti() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { innerWidth: width, innerHeight: height } = window;
    rippleDesk(width / 2, height * 0.45, PALETTE[0]);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const paper = !still && canRenderPaper();
    let stopFlock = () => {};
    let gone = false;
    if (paper)
      void loadPaperStage().then((stage) => {
        if (stage && !gone)
          stopFlock = playFlock(
            stage,
            document.body,
            SOLVED_PAPER.map((color) => hexToRgb(color, [243, 203, 101])),
          );
      });
    const stopBurst = playPaperBurst(canvas, {
      x: width / 2,
      y: height * 0.78,
      spreadX: Math.min(width * 0.46, 620),
      colors: PALETTE,
      shards: Math.min(70, Math.floor(width / 9)),
      cranes: paper ? 0 : width < 640 ? 9 : 16,
      craneSize: width < 640 ? 26 : 40,
      durationMs: 4200,
    });
    return () => {
      gone = true;
      stopBurst();
      stopFlock();
    };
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

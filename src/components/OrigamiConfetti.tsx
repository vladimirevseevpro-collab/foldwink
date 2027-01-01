import { useEffect, useRef } from "react";
import { rippleDesk } from "../fx/deskLight";
import { playPaperBurst } from "../fx/paper";

interface Props {
  triggerKey: number;
  colorIndex?: number;
}

const PALETTE_GROUPS = [
  ["#f3cb65", "#ffd98a", "#fbf5ea", "#c89f38"], // Solved 1 Gold
  ["#7bc88f", "#50a266", "#dff5e4", "#3d7a4f"], // Solved 2 Sage Green
  ["#ea8878", "#f4b1a6", "#fdeae6", "#be5e4e"], // Solved 3 Coral
  ["#bfa7f2", "#8f74cf", "#f3effd", "#6c52ab"], // Solved 4 Lavender
];

/** A solved group bursts out of its freshly folded row as cranes and paper. */
export function OrigamiConfetti({ triggerKey, colorIndex = 0 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!triggerKey || !canvas) return;
    const board = canvas.parentElement;
    const row = board?.querySelector(".fw-origami-fold-enter") ?? board;
    if (!row) return;
    const rect = row.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    rippleDesk(x, y, PALETTE_GROUPS[colorIndex % PALETTE_GROUPS.length][0]);
    return playPaperBurst(canvas, {
      x,
      y,
      spreadX: rect.width * 0.42,
      colors: PALETTE_GROUPS[colorIndex % PALETTE_GROUPS.length],
      shards: 24,
      cranes: 0,
      craneSize: Math.min(34, 18 + rect.width / 50),
      durationMs: 1700,
    });
  }, [triggerKey, colorIndex]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
}

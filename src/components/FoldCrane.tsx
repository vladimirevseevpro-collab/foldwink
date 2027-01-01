import { useEffect, useLayoutEffect, useRef } from "react";
import type { Motif } from "../figures/motifs";
import { playFoldCrane, type CardRect } from "../fx/foldCrane";
import { shade } from "../fx/paper";
import { hexToRgb } from "../progression/figures/paint";
import { SOLVED_PAPER } from "../game/solvedColors";
import { SELECTION_SIZE } from "../game/types/game";

interface Props {
  selection: readonly string[];
  triggerKey: number;
  colorIndex: number;
  motif: Motif;
}

/** Folds the four cards that were just solved into a figure of their theme. */
export function FoldCrane({ selection, triggerKey, colorIndex, motif }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cards = useRef<CardRect[]>([]);

  // The cards unmount with the solve, so remember where a full selection lies
  // (relative to the board, which keeps working if the page scrolls).
  useLayoutEffect(() => {
    const board = canvasRef.current?.parentElement;
    if (!board || selection.length !== SELECTION_SIZE) return;
    const origin = board.getBoundingClientRect();
    cards.current = Array.from(
      board.querySelectorAll('.fw-card[data-state="selected"]'),
      (card) => {
        const r = card.getBoundingClientRect();
        return {
          x: r.left - origin.left + r.width / 2,
          y: r.top - origin.top + r.height / 2,
          width: r.width,
          height: r.height,
        };
      },
    );
  }, [selection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const board = canvas?.parentElement;
    if (!triggerKey || !canvas || !board || cards.current.length === 0) return;
    const origin = board.getBoundingClientRect();
    const placed = cards.current.map((c) => ({
      ...c,
      x: c.x + origin.left,
      y: c.y + origin.top,
    }));
    const mean = (pick: (c: CardRect) => number) =>
      placed.reduce((sum, c) => sum + pick(c), 0) / placed.length;
    const center = origin.left + origin.width / 2;
    const target = { x: (mean((c) => c.x) + center) / 2, y: mean((c) => c.y) };
    const color = SOLVED_PAPER[colorIndex % SOLVED_PAPER.length];
    return playFoldCrane(
      canvas,
      placed,
      target,
      (light) => shade(color, light * 0.95 - 0.42),
      motif,
      hexToRgb(color, [243, 203, 101]),
    );
  }, [triggerKey, colorIndex, motif]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[31] h-full w-full"
      aria-hidden="true"
    />
  );
}

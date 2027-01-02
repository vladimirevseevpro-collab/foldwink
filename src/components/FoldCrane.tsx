import { useEffect, useLayoutEffect, useRef } from "react";
import { useFeedback } from "../feedback/useFeedback";
import type { Motif } from "../figures/motifs";
import { playFoldCrane, type CardRect } from "../fx/foldCrane";
import { shade } from "../fx/paper";
import { flightSize, playBoardFlight, SHEET_SHARE } from "../fx/paperFlight";
import { mix } from "../popup/vec";
import { hexToRgb } from "../progression/figures/paint";
import { SOLVED_PAPER } from "../game/solvedColors";
import { BOARD, STROKES } from "../popup/flight";
import type { Stage } from "../popup/stage";
import { SELECTION_SIZE } from "../game/types/game";
import { canRenderPaper, loadPaperStage } from "./progression/paperStage";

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
  const feedback = useFeedback();
  // Turning the sound on or off must not send the crane out again.
  const play = useRef(feedback);
  play.current = feedback;
  const stage = useRef<Stage | null>(null);
  const flights = useRef(new Set<() => void>());

  useEffect(() => {
    const running = flights.current;
    let gone = false;
    // The first group should not wait for the paper.
    const timer = window.setTimeout(() => {
      if (!canRenderPaper()) return;
      void loadPaperStage().then((ready) => {
        if (!gone) stage.current = ready;
      });
    }, 400);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      running.forEach((stop) => stop());
      running.clear();
    };
  }, []);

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
    // The sheet lies on the row that has just been locked in, never on words still in play.
    const row = board.querySelector(".fw-origami-fold-enter")?.getBoundingClientRect();
    const target = row
      ? {
          x: mix(
            mean((c) => c.x),
            row.left + row.width / 2,
            0.7,
          ),
          y: row.top + row.height / 2,
        }
      : { x: mean((c) => c.x), y: mean((c) => c.y) };
    const color = SOLVED_PAPER[colorIndex % SOLVED_PAPER.length];
    const rgb = hexToRgb(color, [243, 203, 101]);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const real = still || stage.current?.lost ? null : stage.current;
    const startAt = performance.now();
    const stopGathering = playFoldCrane(
      canvas,
      placed,
      target,
      (light) => shade(color, real ? light * 0.6 - 0.5 : light * 0.95 - 0.42),
      motif,
      rgb,
      real ? flightSize(window.innerWidth) * SHEET_SHARE : 0,
    );
    if (!real) return stopGathering;
    const running = flights.current;
    const timer = window.setTimeout(() => {
      running.delete(cancel);
      running.add(playBoardFlight(real, document.body, target, startAt, motif, rgb));
      const strokes = STROKES.map((at) =>
        window.setTimeout(
          () => play.current("flutter"),
          (BOARD.leap - BOARD.gather + at) * 1000,
        ),
      );
      running.add(() => strokes.forEach((stroke) => window.clearTimeout(stroke)));
    }, BOARD.gather * 1000);
    const cancel = () => window.clearTimeout(timer);
    running.add(cancel);
    return stopGathering;
  }, [triggerKey, colorIndex, motif]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[31] h-full w-full"
      aria-hidden="true"
    />
  );
}

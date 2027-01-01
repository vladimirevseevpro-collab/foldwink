import type { PieceName } from "./art";
import { companionStage, COMPANION_FORMS } from "../progression/companion";
import { clamp01, mix } from "./vec";

/** How the crane is folded, printed and carried at one moment. */
export interface BirdPose {
  /** Two real crease patterns: a simple flapping bird, then the classic crane. */
  model: "bird" | "crane";
  /** Position in the recorded folding, 0 = flat sheet. */
  frame: number;
  size: number;
  /** Height above the page; a paper strip carries the bird. */
  hover: number;
  paper: PieceName;
  /** 0..0.9, light from inside the paper. */
  glow: number;
  /** Small cranes on threads around it. */
  garland: boolean;
}

/** The last frames of both recordings that show a finished bird. */
export const BIRD_DONE = 32;
export const CRANE_DONE = 24;

/** The figure for a number of folds. The sheet visibly folds a little with every game. */
export function birdPose(folds: number): BirdPose {
  const stage = companionStage(folds);
  const next = COMPANION_FORMS[stage + 1]?.threshold ?? COMPANION_FORMS[stage].threshold;
  const start = COMPANION_FORMS[stage].threshold;
  const progress = next > start ? clamp01((folds - start) / (next - start)) : 1;
  const base = { paper: "plainPaper", hover: 0, glow: 0, garland: false } as const;
  if (stage === 0)
    return { ...base, model: "bird", frame: 2 + 21 * Math.pow(progress, 0.8), size: 0.35 };
  if (stage === 1)
    return { ...base, model: "bird", frame: BIRD_DONE, size: mix(0.34, 0.44, progress) };
  const crane = { ...base, model: "crane", frame: CRANE_DONE } as const;
  if (stage === 2) return { ...crane, size: mix(0.4, 0.44, progress) };
  if (stage === 3) return { ...crane, size: 0.44, hover: 0.3 };
  if (stage === 4) return { ...crane, size: 0.45, hover: 0.3, paper: "wavePaper" };
  return {
    ...crane,
    size: 0.45,
    hover: 0.32,
    paper: "goldPaper",
    glow: stage === 5 ? mix(0.35, 0.6, progress) : 0.6,
    garland: stage === 6,
  };
}

/** The way from one pose to another, t from 0 to 1. A new model is folded from a fresh sheet. */
export function growthPose(from: number, to: number, t: number): BirdPose {
  const a = birdPose(from);
  const b = birdPose(to);
  if (t <= 0) return a;
  if (t >= 1) return b;
  if (a.model === b.model) {
    return {
      ...(t < 0.5 ? a : b),
      frame: mix(a.frame, b.frame, t),
      size: mix(a.size, b.size, t),
      hover: mix(a.hover, b.hover, t),
      glow: mix(a.glow, b.glow, t),
    };
  }
  const turn = 0.4;
  const size = mix(a.size, b.size, t);
  return t < turn
    ? { ...a, size, frame: mix(a.frame, 0, t / turn) }
    : { ...b, size, frame: mix(0, b.frame, (t - turn) / (1 - turn)), hover: b.hover * t };
}

import type { Motif } from "../figures/motifs";
import { figureMesh, gaitOf, type Gait } from "../figures/shapes";
import { paintFigure } from "../progression/figures/paint";
import { facetLight, rotate, type Triangle, type Vec3 } from "./crane";

/**
 * The signature moment: four solved cards glide together, become one sheet,
 * fold twice and open as a figure of their theme that leaves in its own way.
 * One canvas, no library.
 */

export interface CardRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Timeline in ms. The "fold" sound cue follows them. */
export const FOLD_TIMELINE = { gather: 420, first: 900, second: 1300, open: 1620, end: 3600 };

const HALF_TURN = Math.PI * 0.985;

export const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A diamond sheet: the top folds down over x, then the right folds over y. */
export function sheetMesh(first: number, second: number): Triangle[] {
  const a = first * HALF_TURN;
  const b = second * HALF_TURN;
  const center: Vec3 = [0, 0, 0];
  const top: Vec3 = [0, -Math.cos(a), Math.sin(a)];
  const bottom: Vec3 = [0, 1, 0];
  const left: Vec3 = [-1, 0, 0];
  const right: Vec3 = [Math.cos(b), 0, Math.sin(b)];
  return [
    [left, bottom, center],
    [right, bottom, center],
    [left, top, center],
    [right, top, center],
  ];
}

export type Tint = (light: number) => string;

/** Paints a mesh back to front at the canvas origin. */
export function paintMesh(
  ctx: CanvasRenderingContext2D,
  mesh: readonly Triangle[],
  tint: Tint,
  yaw: number,
  pitch: number,
  roll: number,
): void {
  const facets = mesh
    .map((t) => t.map((v) => rotate(v, yaw, pitch, roll)) as unknown as Triangle)
    .sort((p, q) => p[0][2] + p[1][2] + p[2][2] - q[0][2] - q[1][2] - q[2][2]);
  for (const facet of facets) {
    ctx.beginPath();
    for (const [x, y, z] of facet) {
      const depth = 5 / (5 - z);
      ctx.lineTo(x * depth, y * depth);
    }
    ctx.closePath();
    const color = tint(facetLight(facet));
    ctx.fillStyle = color;
    ctx.fill();
    // A hairline in the same colour closes the seams between facets.
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.02;
    ctx.stroke();
  }
}

interface Step {
  x: number;
  y: number;
  /** Turn in the plane of the picture. */
  roll: number;
  yaw: number;
}

/** Way from the board after `fly` seconds, in pixels; x runs towards `side`. */
export function journey(gait: Gait, fly: number, size: number): Step {
  const away = 40 * fly + 150 * fly * fly;
  const sway = Math.sin(fly * 1.4) * 0.35;
  switch (gait) {
    case "swim":
      return {
        x: 70 * fly + 110 * fly * fly,
        y: Math.sin(fly * 4.6) * size * 0.28 - 26 * fly,
        roll: Math.cos(fly * 4.6) * 0.16,
        yaw: 0.3 + Math.sin(fly * 4.6) * 0.3,
      };
    case "hop":
      return {
        x: away * 0.9,
        y: -Math.abs(Math.sin(fly * 5.4)) * size * 0.85,
        roll: Math.sin(fly * 10.8) * 0.12,
        yaw: 0.35 + sway * 0.4,
      };
    case "rise":
      return {
        x: Math.sin(fly * 2.4) * 34 + 24 * fly,
        y: -50 * fly - 170 * fly * fly,
        roll: Math.sin(fly * 2.4) * 0.2,
        yaw: 0.3 + sway,
      };
    case "roll": {
      const x = 60 * fly + 130 * fly * fly;
      return {
        x,
        y:
          -Math.abs(Math.cos(fly * 4.2)) * size * 0.5 * Math.exp(-fly * 0.8) + size * 0.4 * fly,
        roll: x / (size * 0.85),
        yaw: 0.3,
      };
    }
    case "drive":
      return {
        x: -18 * Math.sin(Math.min(1, fly * 2.2) * Math.PI) + 210 * fly * fly,
        y: Math.sin(fly * 30) * 1.2,
        roll: fly < 0.45 ? 0.06 : -0.07 * Math.exp(-(fly - 0.45) * 3),
        yaw: 0.3,
      };
    default:
      return { x: away, y: -60 * fly - 190 * fly * fly, roll: -0.3, yaw: 0.45 + sway };
  }
}

export function playFoldCrane(
  canvas: HTMLCanvasElement,
  cards: readonly CardRect[],
  target: { x: number; y: number },
  tint: Tint,
  motif: Motif,
  color: readonly [number, number, number],
  /** On real paper only the gathering is drawn here; it ends in a sheet of this size. */
  paperSheet = 0,
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return () => undefined;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  const size = paperSheet / 2 || Math.min(92, 48 + window.innerWidth / 22);
  const side = target.x > window.innerWidth / 2 ? -1 : 1;
  const T = FOLD_TIMELINE;
  const gait = gaitOf(motif);

  let frame = 0;
  let start = 0;
  const render = (now: number) => {
    start ||= now;
    const t = now - start;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (t >= (paperSheet ? T.gather + 40 : T.end) || document.hidden) return;

    if (t < T.gather || paperSheet) {
      const p = smooth(0, T.gather, t);
      cards.forEach((card, i) => {
        const x = card.x + (target.x - card.x) * p;
        const y = card.y + (target.y - card.y) * p - Math.sin(p * Math.PI) * 26;
        const w = card.width + (size * 1.41 - card.width) * p;
        const h = card.height + (size * 1.41 - card.height) * p;
        ctx.setTransform(dpr, 0, 0, dpr, dpr * x, dpr * y);
        ctx.rotate(p * (Math.PI / 4) + (1 - p) * (i - 1.5) * 0.04);
        ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = 14 * dpr;
        ctx.shadowOffsetY = 8 * dpr;
        ctx.fillStyle = tint(0.72 + i * 0.05);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 8 * (1 - p));
        ctx.fill();
      });
      ctx.shadowColor = "transparent";
    } else {
      const fly = Math.max(0, t - T.open + 80) / 1000;
      const lift = smooth(T.gather, T.open, t);
      const step = journey(gait, fly, size);
      const x = target.x + side * step.x;
      const y = target.y - lift * 16 + step.y;
      ctx.setTransform(dpr * size, 0, 0, dpr * size, dpr * x, dpr * y);
      ctx.globalAlpha = 1 - smooth(T.end - 500, T.end, t);
      if (t < T.second) {
        const sheet = sheetMesh(smooth(T.gather, T.first, t), smooth(T.first, T.second, t));
        paintMesh(ctx, sheet, tint, lift * 0.25 * side, 0, lift * 0.3);
      } else {
        // The packet springs open, a little too far, and settles into its shape.
        const open = smooth(T.second, T.open, t);
        const grow = (0.25 + 0.75 * open) * (1 + 0.16 * Math.sin(open * Math.PI));
        const squash = 0.35 + 0.65 * open;
        ctx.rotate(side * step.roll * open);
        // Figures look to the right; on the way left they are turned over.
        ctx.scale(side * grow * squash, grow);
        paintFigure(ctx, figureMesh(motif, t / 1000), {
          color,
          yaw: step.yaw * open,
          tilt: 0.25,
        });
      }
      ctx.globalAlpha = 1;
    }
    frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);
  return () => cancelAnimationFrame(frame);
}

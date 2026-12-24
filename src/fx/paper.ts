/**
 * Hand-drawn paper for the celebration effects: folded shards and little 3D
 * origami cranes that flap away. Plain canvas polygons with per-facet light, no
 * libraries. Units are CSS pixels, time is milliseconds.
 */
import { craneMesh, facetLight, rotate, type Triangle } from "./crane";

/** Lighten (amount > 0) or darken (amount < 0) a #rrggbb colour. */
export function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  if (hex.length !== 7 || Number.isNaN(value)) return hex;
  const target = amount > 0 ? 255 : 0;
  const mix = Math.min(1, Math.abs(amount));
  const channel = (shift: number) => {
    const c = (value >> shift) & 255;
    return Math.round(c + (target - c) * mix);
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

type Point = readonly [number, number];

function facet(ctx: CanvasRenderingContext2D, fill: string, points: readonly Point[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  // A hairline in the same colour closes the seams between facets.
  ctx.strokeStyle = fill;
  ctx.lineWidth = 0.02;
  ctx.stroke();
}

/** Draws the 3D crane at the current canvas origin, about 2 units long. */
function drawCrane(
  ctx: CanvasRenderingContext2D,
  color: string,
  flap: number,
  yaw: number,
  pitch: number,
  roll: number,
): void {
  const facets = craneMesh(flap)
    .map((triangle) => triangle.map((v) => rotate(v, yaw, pitch, roll)) as unknown as Triangle)
    .map((triangle) => ({ triangle, z: triangle[0][2] + triangle[1][2] + triangle[2][2] }))
    .sort((a, b) => a.z - b.z);
  for (const { triangle } of facets) {
    facet(
      ctx,
      shade(color, facetLight(triangle) * 1.02 - 0.46),
      triangle.map(([x, y, z]) => {
        const depth = 5 / (5 - z);
        return [x * depth, y * depth] as const;
      }),
    );
  }
}

/** A square of paper with one diagonal crease, tumbling around its fold. */
function drawShard(ctx: CanvasRenderingContext2D, color: string, tumble: number): void {
  const w = Math.cos(tumble);
  const lit = w > 0 ? 0.3 : -0.1;
  facet(ctx, shade(color, lit), [
    [0, -1],
    [w, 0],
    [0, 1],
  ]);
  facet(ctx, shade(color, lit - 0.28), [
    [0, -1],
    [-w * 0.75, 0.15],
    [0, 1],
  ]);
}

export interface PaperBurst {
  /** Burst centre and half-extent, in viewport pixels. */
  x: number;
  y: number;
  spreadX: number;
  colors: readonly string[];
  shards: number;
  cranes: number;
  craneSize: number;
  durationMs: number;
}

interface Piece {
  crane: boolean;
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
  spin: number;
  angle: number;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = (list: readonly string[]) => list[Math.floor(Math.random() * list.length)];

/** Plays one burst on a full-viewport canvas. Returns the cleanup function. */
export function playPaperBurst(canvas: HTMLCanvasElement, burst: PaperBurst): () => void {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  if (reduced || !ctx) return () => undefined;

  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const pieces: Piece[] = [];
  for (let i = 0; i < burst.shards; i += 1) {
    const offset = between(-1, 1);
    pieces.push({
      crane: false,
      delay: between(0, 120),
      x: burst.x + offset * burst.spreadX,
      y: burst.y + between(-10, 10),
      vx: offset * between(60, 260),
      vy: -between(180, 520),
      size: between(4, 9),
      color: pick(burst.colors),
      phase: between(0, 6),
      spin: between(4, 11),
      angle: between(0, 6),
    });
  }
  for (let i = 0; i < burst.cranes; i += 1) {
    const offset = burst.cranes === 1 ? 0 : (i / (burst.cranes - 1)) * 2 - 1;
    const direction = offset === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(offset);
    pieces.push({
      crane: true,
      delay: i * 70,
      x: burst.x + offset * burst.spreadX * 0.8,
      y: burst.y,
      vx: direction * between(70, 210),
      vy: -between(190, 330),
      size: burst.craneSize * between(0.75, 1.2),
      color: burst.colors[i % burst.colors.length],
      phase: between(0, 6),
      spin: between(8, 12),
      angle: 0,
    });
  }

  let frame = 0;
  let start = 0;
  const render = (now: number) => {
    start ||= now;
    const elapsed = now - start;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (elapsed >= burst.durationMs || document.hidden) return;

    const fade = Math.min(1, (burst.durationMs - elapsed) / (burst.durationMs * 0.3));
    for (const piece of pieces) {
      const t = (elapsed - piece.delay) / 1000;
      if (t < 0) continue;
      ctx.globalAlpha = fade * Math.min(1, t * 8);
      if (piece.crane) {
        // Unfold, then climb away along a gentle wave.
        const x = piece.x + piece.vx * t;
        const y = piece.y + piece.vy * t + Math.sin(t * 3 + piece.phase) * 10;
        const size = piece.size * (1 - (1 - Math.min(1, t * 2.4)) ** 3);
        ctx.setTransform(dpr * size, 0, 0, dpr * size, dpr * x, dpr * y);
        // Bank through a slow turn while heading outwards.
        const turn = Math.sin(t * 1.1 + piece.phase) * 0.55;
        const yaw = (piece.vx < 0 ? Math.PI : 0) + turn + 0.35;
        drawCrane(
          ctx,
          piece.color,
          Math.sin(t * piece.spin + piece.phase),
          yaw,
          piece.vx < 0 ? 0.38 : -0.38,
          0.42 + Math.sin(t * 1.1 + piece.phase + 1) * 0.3,
        );
      } else {
        const drag = (1 - Math.exp(-1.6 * t)) / 1.6;
        const x = piece.x + piece.vx * drag + Math.sin(t * 4 + piece.phase) * 6;
        const y = piece.y + piece.vy * drag + 170 * t * t;
        ctx.setTransform(dpr * piece.size, 0, 0, dpr * piece.size, dpr * x, dpr * y);
        ctx.rotate(piece.angle + t * 1.5);
        drawShard(ctx, piece.color, piece.phase + t * piece.spin);
      }
    }
    frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);
  return () => cancelAnimationFrame(frame);
}

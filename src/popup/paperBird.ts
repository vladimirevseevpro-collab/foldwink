/**
 * Object Name : paperBird
 * Description : A sheet folded along a real crease pattern, with bending wings
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 02.01.2027
 * Purpose:
 * Plays the recorded folding and puts the figure anywhere in a scene. The wings
 * are cut into small facets, so the paper bends along their whole length.
 */
import type { PieceName } from "./art";
import { Surface, type Mesh, type Uv } from "./mesh";
import origami from "./origami.json";
import type { Beat } from "./flight";
import { add, cross, mix, ramp, scale, sub, unit, type Vec } from "./vec";

export type Model = "bird" | "crane";

export interface FoldedSheet {
  model: Model;
  frame: number;
  size: number;
  paper: PieceName;
  glow: number;
  tint?: Vec;
}

/** Where the figure is: its origin and the directions of beak, back and wing. */
export interface Stand {
  origin: Vec;
  forward: Vec;
  above: Vec;
  wing: Vec;
}

const INK: Vec = [0.13, 0.07, 0.05];
const WHITE: Vec = [1, 1, 1];
/** The wings leave the body this far from the middle line. */
const SHOULDER = 0.14;
const NECK = 0.2;
/** Frames between which a model becomes a bird that can beat its wings. */
const DONE = { bird: [24, 30], crane: [18, 23] } as const;

/** 0 while it is still a packet, 1 once it is a bird. */
export const finishedAt = ({ model, frame }: Pick<FoldedSheet, "model" | "frame">) =>
  ramp(DONE[model][0], DONE[model][1], frame);

/** A point of the cut mesh as a mixture of three corners of the crease pattern. */
interface Point {
  corners: readonly [number, number, number];
  weights: readonly [number, number, number];
}
interface Cut {
  points: Point[];
  triangles: [number, number, number][];
}

const cuts = new Map<string, Cut>();

/** Cuts the wings of a model into 4^level facets each; the body stays as folded. */
function cutWings(model: Model, level: number): Cut {
  const key = `${model}${level}`;
  const known = cuts.get(key);
  if (known) return known;
  const { tri, frames } = origami[model];
  const last = frames[frames.length - 1];
  const cut: Cut = { points: [], triangles: [] };
  for (const corners of tri as [number, number, number][]) {
    const isWing = corners.some((i) => Math.abs(last[i * 3 + 2]) > SHOULDER * 1000);
    const n = isWing ? 2 ** level : 1;
    const first = cut.points.length;
    const row = (i: number) => first + i * (n + 1) - (i * (i - 1)) / 2;
    for (let i = 0; i <= n; i += 1)
      for (let j = 0; j <= n - i; j += 1)
        cut.points.push({ corners, weights: [(n - i - j) / n, j / n, i / n] });
    for (let i = 0; i < n; i += 1)
      for (let j = 0; j < n - i; j += 1) {
        cut.triangles.push([row(i) + j, row(i) + j + 1, row(i + 1) + j]);
        if (j < n - i - 1)
          cut.triangles.push([row(i) + j + 1, row(i + 1) + j + 1, row(i + 1) + j]);
      }
  }
  cuts.set(key, cut);
  return cut;
}

/**
 * Draws the sheet. With `floor` the lowest corner of the resting figure lies
 * that far above the origin along the given direction.
 */
export function drawFolded(
  mesh: Mesh,
  sheet: FoldedSheet,
  stand: Stand,
  beat: Beat,
  { flat = 1, level = 2, floor }: { flat?: number; level?: number; floor?: [Vec, number] } = {},
): Stand {
  const { uv, frames, eye } = origami[sheet.model];
  const frame = Math.max(0, Math.min(frames.length - 1, sheet.frame));
  const first = Math.floor(frame);
  const A = frames[first];
  const B = frames[Math.min(frames.length - 1, first + 1)];
  const k = frame - first;
  const finished = finishedAt(sheet);
  const flap = beat.flap * finished;
  const curl = beat.curl * finished;
  const neck = beat.neck * finished;
  const { forward, above, wing } = stand;
  const { size } = sheet;
  const corner = uv.map(
    (_, i): Vec => [
      mix(A[i * 3], B[i * 3], k) / 1000,
      (mix(A[i * 3 + 1], B[i * 3 + 1], k) / 1000) * flat,
      mix(A[i * 3 + 2], B[i * 3 + 2], k) / 1000,
    ],
  );
  let { origin } = stand;
  if (floor) {
    const [up, height] = floor;
    let lowest = Infinity;
    for (const [x, y, z] of corner) {
      const p = add(add(scale(forward, x * size), above, y * size), wing, z * size);
      lowest = Math.min(lowest, p[0] * up[0] + p[1] * up[1] + p[2] * up[2]);
    }
    origin = add(origin, up, height - lowest);
  }
  const place = ([x, y, z]: Vec): Vec => {
    const out = Math.abs(z) - SHOULDER;
    if (out > 0 && finished > 0) {
      // The wing follows an arc: its slope grows evenly from shoulder to tip.
      const end = flap + curl * out;
      const bent = Math.abs(curl) > 0.01;
      y += bent ? (Math.cos(flap) - Math.cos(end)) / curl : Math.sin(flap) * out;
      const reach = bent ? (Math.sin(end) - Math.sin(flap)) / curl : Math.cos(flap) * out;
      z = Math.sign(z) * (SHOULDER + reach);
    }
    if (x > NECK) y += (x - NECK) * neck;
    else if (x < -NECK) y += (x + NECK) * neck * 0.8;
    return add(add(add(origin, forward, x * size), above, y * size), wing, z * size);
  };

  const r = mesh.rects[sheet.paper];
  const surface = Surface.folded + Math.min(0.9, sheet.glow);
  const { points, triangles } = cutWings(sheet.model, finished > 0 ? level : 0);
  const blend = ({ corners: [a, b, c], weights: [p, q, s] }: Point, of: (i: number) => Vec) =>
    add(add(scale(of(a), p), of(b), q), of(c), s);
  const at = points.map((point) => place(blend(point, (i) => corner[i])));
  const sheetUv = points.map((point): Uv => {
    const [u, v] = blend(point, (i) => [uv[i][0], uv[i][1], 0]);
    return [u, v];
  });
  const art = sheetUv.map(
    ([u, v]): Uv => [r.x + (0.01 + u * 0.98) * r.w, r.y + (0.01 + v * 0.98) * r.h],
  );
  const grain = sheetUv.map(([u, v]): Uv => [u * 0.7, v * 0.7]);
  for (const [a, b, c] of triangles)
    mesh.triangle(
      [at[a], at[b], at[c]],
      [art[a], art[b], art[c]],
      [grain[a], grain[b], grain[c]],
      sheet.tint ?? WHITE,
      surface,
    );
  if (finished > 0.9 && size > 0.2)
    for (const [corners, weights, side] of eye as [number[], number[], number][])
      drawEye(
        mesh,
        corners.map((i) => place(corner[i])) as [Vec, Vec, Vec],
        weights,
        side,
        size / 0.44,
      );
  return { ...stand, origin };
}

function drawEye(
  mesh: Mesh,
  [a, b, c]: [Vec, Vec, Vec],
  weights: number[],
  side: number,
  big: number,
) {
  const normal = scale(unit(cross(sub(b, a), sub(c, a))), side);
  const across = unit(sub(b, a));
  const other = cross(normal, across);
  const middle = add(
    add(add(scale(a, weights[0]), b, weights[1]), c, weights[2]),
    normal,
    0.006,
  );
  const radius = 0.0085 * big;
  const w = mesh.blank();
  const rim = (i: number) =>
    add(
      add(middle, across, Math.cos((i / 5) * Math.PI) * radius),
      other,
      Math.sin((i / 5) * Math.PI) * radius,
    );
  const flat = [0, 0] as const;
  for (let i = 0; i < 10; i++)
    mesh.triangle([middle, rim(i), rim(i + 1)], [w, w, w], [flat, flat, flat], INK, 0, normal);
}

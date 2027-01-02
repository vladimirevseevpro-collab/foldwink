import type { Rects, PieceName } from "./art";
import { add, cross, sub, unit, type Vec } from "./vec";

export type Uv = readonly [number, number];
type Four<T> = readonly [T, T, T, T];

/**
 * What the shader should treat a triangle as. Folded and dyed paper add their glow
 * (0..0.9); dyed paper has the same colour on both sides. */
export const Surface = { print: 0, core: 1, ground: 2, folded: 3, dyed: 5 } as const;

export const FLOATS = 14;
const WHITE: Vec = [1, 1, 1];

/** Collects one frame of triangles: position, normal, art uv, paper uv, tint, surface. */
export class Mesh {
  data = new Float32Array(FLOATS * 12_000);
  count = 0;
  constructor(readonly rects: Rects) {}

  reset() {
    this.count = 0;
  }

  /** Lifts and turns everything drawn since vertex `from` as one piece. */
  move(from: number, { lift, yaw, tilt }: { lift: number; yaw: number; tilt: number }) {
    const [cy, sy, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
    const d = this.data;
    for (let v = from; v < this.count; v++)
      for (const at of [v * FLOATS, v * FLOATS + 3]) {
        const [x, y, z] = [d[at], d[at + 1], d[at + 2]];
        const y1 = y * ct - z * st;
        const z1 = y * st + z * ct;
        d[at] = x * cy + z1 * sy;
        d[at + 1] = y1 + (at % FLOATS ? 0 : lift);
        d[at + 2] = z1 * cy - x * sy;
      }
  }

  private vertex(p: Vec, n: Vec, art: Uv, paper: Uv, tint: Vec, surface: number) {
    let at = this.count * FLOATS;
    if (at + FLOATS > this.data.length) {
      const grown = new Float32Array(this.data.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    const d = this.data;
    d[at++] = p[0];
    d[at++] = p[1];
    d[at++] = p[2];
    d[at++] = n[0];
    d[at++] = n[1];
    d[at++] = n[2];
    d[at++] = art[0];
    d[at++] = art[1];
    d[at++] = paper[0];
    d[at++] = paper[1];
    d[at++] = tint[0];
    d[at++] = tint[1];
    d[at++] = tint[2];
    d[at] = surface;
    this.count += 1;
  }

  triangle(
    p: readonly [Vec, Vec, Vec],
    art: readonly [Uv, Uv, Uv],
    paper: readonly [Uv, Uv, Uv],
    tint = WHITE,
    surface: number = Surface.print,
    normal: Vec = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))),
  ) {
    for (let i = 0; i < 3; i++) this.vertex(p[i], normal, art[i], paper[i], tint, surface);
  }

  quad(
    p: Four<Vec>,
    art: Four<Uv>,
    paper: Four<Uv>,
    tint = WHITE,
    surface: number = Surface.print,
    normal?: Vec,
  ) {
    for (const [a, b, c] of [
      [0, 1, 2],
      [0, 2, 3],
    ])
      this.triangle(
        [p[a], p[b], p[c]],
        [art[a], art[b], art[c]],
        [paper[a], paper[b], paper[c]],
        tint,
        surface,
        normal,
      );
  }

  /** Unprinted paper of any colour. */
  blank(): Uv {
    const r = this.rects.plain;
    return [r.x + r.w / 2, r.y + r.h / 2];
  }

  plainQuad(p: Four<Vec>, paper: Four<Uv>, tint: Vec) {
    const w = this.blank();
    this.quad(p, [w, w, w, w], paper, tint);
  }

  /**
   * A die-cut card with real thickness. `origin` is its bottom centre, X and Y
   * its plane; `from`..`to` picks a part of the width, -1..1.
   */
  card(
    name: PieceName,
    origin: Vec,
    X: Vec,
    Y: Vec,
    { from = -1, to = 1, seed = 0, bend = 0, scale = 1 } = {},
  ) {
    const r = this.rects[name];
    const N = unit(cross(X, Y));
    const thickness = 0.012;
    const layers = 4;
    const rows = bend ? 6 : 1;
    const w = (r.W / 2) * scale;
    const H = r.H * scale;
    for (let layer = 0; layer <= layers; layer++) {
      const depth = (layer / layers - 0.5) * thickness;
      const surface = layer === 0 || layer === layers ? Surface.print : Surface.core;
      for (let row = 0; row < rows; row++) {
        const v0 = row / rows;
        const v1 = (row + 1) / rows;
        const corners: Four<Uv> = [
          [from, v0],
          [to, v0],
          [to, v1],
          [from, v1],
        ];
        const at = ([u, v]: Uv): Vec =>
          add(add(add(origin, X, u * w), Y, v * H), N, depth + bend * v * v * H);
        const art = ([u, v]: Uv): Uv => [r.x + (u * 0.5 + 0.5) * r.w, r.y + (1 - v) * r.h];
        const paper = ([u, v]: Uv): Uv => [u * w + seed, v * H + seed * 0.37];
        const [a, b, c, d] = corners;
        this.quad(
          [at(a), at(b), at(c), at(d)],
          [art(a), art(b), art(c), art(d)],
          [paper(a), paper(b), paper(c), paper(d)],
          WHITE,
          surface,
          N,
        );
      }
    }
  }

  /** A block of board or pages between two corners given in the basis O, X, Y, Z. */
  box(
    [x0, y0, z0]: Vec,
    [x1, y1, z1]: Vec,
    [O, X, Y, Z]: Four<Vec>,
    tint: Vec,
    { seed = 0, mirrored = false } = {},
  ) {
    const faces: Four<Vec>[] = [
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
      ],
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
    ];
    const at = ([x, y, z]: Vec) => add(add(add(O, X, x), Y, y), Z, z);
    const paper = ([x, y, z]: Vec): Uv => [x + z * 0.7 + seed, y * 6 + z * 0.5];
    for (const face of faces) {
      const [a, b, c, d] = mirrored ? [face[1], face[0], face[3], face[2]] : face;
      this.plainQuad(
        [at(a), at(b), at(c), at(d)],
        [paper(a), paper(b), paper(c), paper(d)],
        tint,
      );
    }
  }
}

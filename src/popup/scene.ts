import type { PieceName } from "./art";
import type { BirdPose } from "./growth";
import { Surface, type Mesh, type Uv } from "./mesh";
import origami from "./origami.json";
import { add, clamp01, cross, DEG, mix, ramp, scale, sub, turn, unit, type Vec } from "./vec";

/** One page of the open book: where it starts, which way it runs, which way it faces. */
interface Page {
  origin: Vec;
  along: Vec;
  normal: Vec;
}

export interface Book {
  open: number;
  left: Page;
  right: Page;
  up: Vec;
  half: number;
}

export interface FoxPose {
  /** 0 = only the ears behind the trees, 1 = sitting on the page. */
  near: number;
  /** 0..1: the nose goes behind the tail. */
  shy: number;
  eyes: "open" | "shut" | "wink";
  tail: number;
  tilt: number;
  breath: number;
  /** Ducks behind the trees when startled. */
  duck?: number;
}

export interface BirdMotion {
  flap: number;
  lift: number;
  yaw: number;
  tilt: number;
}

const Z: Vec = [0, 0, 1];
const PAGE_WIDTH = 1.03;
const PAGE_DEPTH = 0.72;
const BOARD: Vec = [0.48, 0.17, 0.12];
const PULP: Vec = [0.97, 0.92, 0.81];
const STRIP: Vec = [0.95, 0.89, 0.76];
const INK: Vec = [0.13, 0.07, 0.05];

/** Opens the book by lifting its left board; the right one follows the spine down. */
export function bookAt(open: number): Book {
  const half = (mix(1.5, 180, open) / 2) * DEG;
  const roll = 90 * DEG - half;
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  const rolled = ([x, y, z]: Vec): Vec => [x * c - y * s, x * s + y * c, z];
  const right = rolled([Math.sin(half), Math.cos(half), 0]);
  const left = rolled([-Math.sin(half), Math.cos(half), 0]);
  const origin: Vec = [0, 0.085, 0];
  return {
    open,
    half,
    up: rolled([0, 1, 0]),
    left: { origin, along: left, normal: cross(left, Z) },
    right: { origin, along: right, normal: cross(Z, right) },
  };
}

export function drawBook(mesh: Mesh, book: Book, title = false) {
  const { open, left, right } = book;
  for (const [{ origin, along, normal }, side] of [
    [left, -1],
    [right, 1],
  ] as const) {
    const basis = [origin, along, normal, Z] as const;
    const mirrored = side < 0;
    mesh.box(
      [0, -0.085, -PAGE_DEPTH - 0.035],
      [PAGE_WIDTH + 0.045, -0.058, PAGE_DEPTH + 0.035],
      basis,
      BOARD,
      { seed: 3 + side, mirrored },
    );
    // A few uneven sheets under the spread.
    for (let i = 0; i < 5; i++) {
      const y = -0.056 + i * 0.0112;
      mesh.box(
        [0, y, -PAGE_DEPTH + 0.004 * ((i * 7) % 3)],
        [
          PAGE_WIDTH - 0.006 * ((i * 5) % 3) - i * 0.003,
          y + 0.0085,
          PAGE_DEPTH - 0.004 * ((i * 3) % 3),
        ],
        basis,
        PULP,
        { seed: i + side * 9, mirrored },
      );
    }
    drawPage(mesh, { origin, along, normal }, side, open);
    drawCover(mesh, { origin, along, normal }, side);
  }
  drawSpine(mesh, book);
  for (const [name, z, angle] of [
    ["back", -0.6, 97],
    ["wood", -0.4, 98],
    ["bush", -0.12, 99],
  ] as const)
    vFold(mesh, book, name, z, angle);
  vFold(mesh, book, title ? "title" : "front", 0.5, title ? 80 : 82);
}

function drawPage(mesh: Mesh, page: Page, side: number, open: number) {
  const r = mesh.rects.page;
  const steps = 12;
  const rise = (x: number) =>
    0.001 +
    0.03 * Math.sin(Math.PI * Math.min(1, x * 1.15 + 0.05)) * (0.35 + 0.65 * open) -
    0.012 * (1 - x) ** 6;
  for (let i = 0; i < steps; i++) {
    const at = (x: number, z: number) =>
      add(add(add(page.origin, page.along, x * PAGE_WIDTH), page.normal, rise(x)), Z, z);
    const art = (x: number, v: number): Uv => [
      r.x + (0.5 + side * x * 0.5) * r.w,
      r.y + v * r.h,
    ];
    const a = (side > 0 ? i : i + 1) / steps;
    const b = (side > 0 ? i + 1 : i) / steps;
    mesh.quad(
      [at(a, PAGE_DEPTH), at(b, PAGE_DEPTH), at(b, -PAGE_DEPTH), at(a, -PAGE_DEPTH)],
      [art(a, 1), art(b, 1), art(b, 0), art(a, 0)],
      [
        [a * side, 0],
        [b * side, 0],
        [b * side, 1.4],
        [a * side, 1.4],
      ],
    );
  }
}

function drawCover(mesh: Mesh, page: Page, side: number) {
  const r = mesh.rects.cover;
  const middle = add(add(page.origin, page.along, 0.54), page.normal, -0.0862);
  const corners = (
    side > 0
      ? [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]
      : [
          [1, -1],
          [-1, -1],
          [-1, 1],
          [1, 1],
        ]
  ) as [Uv, Uv, Uv, Uv];
  const at = ([x, z]: Uv) => add(add(middle, page.along, x * 0.535), Z, z * 0.75);
  const art = ([x, z]: Uv): Uv => [
    r.x + (0.5 - x * side * 0.5) * r.w,
    r.y + (0.5 + z * 0.5) * r.h,
  ];
  const paper = ([x, z]: Uv): Uv => [x * 0.5, z * 0.7];
  const [a, b, c, d] = corners;
  mesh.quad(
    [at(a), at(b), at(c), at(d)],
    [art(a), art(b), art(c), art(d)],
    [paper(a), paper(b), paper(c), paper(d)],
  );
}

function drawSpine(mesh: Mesh, { left, right }: Book) {
  const edge = PAGE_DEPTH + 0.035;
  const a = add(left.origin, left.normal, -0.086);
  const b = add(right.origin, right.normal, -0.086);
  const paper = [
    [0, 0],
    [0.1, 0],
    [0.1, 1],
    [0, 1],
  ] as const;
  const tint: Vec = [0.42, 0.14, 0.1];
  for (const [p, q] of [
    [a, b],
    [b, a],
  ])
    mesh.plainQuad(
      [add(p, Z, edge), add(q, Z, edge), add(q, Z, -edge), add(p, Z, -edge)],
      paper,
      tint,
    );
}

/** A card glued to both pages, so the opening book itself lifts it. */
function vFold(mesh: Mesh, book: Book, name: PieceName, z: number, angle: number) {
  const s = Math.sin(angle * DEG);
  const c = Math.cos(angle * DEG);
  let rise = Math.atan2(c, -s * Math.cos(book.half));
  if (rise < 0) rise += Math.PI;
  const crease = add([0, 0, Math.cos(rise)], book.up, Math.sin(rise));
  const foot = add([0, book.left.origin[1] + 0.012, z], crease, -0.02);
  const right = add([0, 0, c], book.right.along, s);
  const left = add([0, 0, c], book.left.along, s);
  mesh.card(name, foot, right, crease, { from: 0, to: 1, seed: z * 3 });
  mesh.card(name, foot, scale(left, -1), crease, { from: -1, to: 0, seed: z * 3 + 1 });
}

const FOX_SCALE = 1.16;

/** The fox: tail, body and head on paper tabs, hinged at its feet. */
export function drawFox(mesh: Mesh, page: Page, open: number, fox: FoxPose) {
  const up = ramp(0.35, 0.97, open);
  const stand = mix(4, 90, up) * DEG;
  const near = ramp(0, 1, fox.near);
  const k = FOX_SCALE * mix(0.86, 1, near);
  const foot = add(
    add(add(page.origin, page.along, mix(0.33, 0.43, near)), page.normal, 0.028),
    Z,
    mix(-0.5, 0.16, near),
  );
  const Y = turn(scale(Z, -1), page.normal, stand);
  const front = unit(cross(page.along, Y));
  const X = turn(page.along, front, -0.2 * up);
  const N = unit(cross(X, Y));
  const sink = (1 - near) * (0.2 + 0.3 * (fox.duck ?? 0)) * up;
  const at = (x: number, y: number, depth: number) =>
    add(add(add(foot, X, x * k), Y, (y - sink) * k), N, depth * up);
  const tilted = (angle: number): [Vec, Vec] => [
    turn(X, Y, angle),
    turn(Y, scale(X, -1), angle),
  ];
  const { shy } = fox;
  const [tailX, tailY] = tilted(fox.tail + shy * 0.95);
  mesh.card(
    "tail",
    at(mix(0.1, 0.2, shy), mix(-0.01, 0.02, shy), shy > 0.45 ? 0.15 : -0.05),
    tailX,
    tailY,
    { seed: 5, scale: k, bend: 0.05 * up },
  );
  mesh.card("body", at(0, -0.012, 0), X, Y, { seed: 6, scale: k, bend: -0.03 * up });
  const [headX, headY] = tilted(fox.tilt + shy * 0.16);
  const face = { open: "head", shut: "headShut", wink: "headWink" } as const;
  mesh.card(
    face[fox.eyes],
    at(-0.045, 0.275 + fox.breath - shy * 0.045, 0.075),
    headX,
    unit(add(headY, N, 0.12 * up)),
    { seed: 7, scale: k },
  );
  mesh.box(
    [-0.03, -0.03, 0.006],
    [0.03, 0.03, 0.06],
    [at(-0.045, 0.37, 0), X, Y, scale(N, up)],
    STRIP,
  );
}

/** A sheet folded along a real crease pattern, standing on the page or carried above it. */
export function drawBird(
  mesh: Mesh,
  page: Page,
  open: number,
  bird: BirdPose,
  motion: BirdMotion,
  at: { along: number; depth: number },
) {
  const up = ramp(0.45, 1, open);
  const { uv, tri, frames, eye } = origami[bird.model];
  const frame = Math.min(frames.length - 1, bird.frame);
  const first = Math.floor(frame);
  const A = frames[first];
  const B = frames[Math.min(frames.length - 1, first + 1)];
  const k = frame - first;
  const finished = ramp(
    bird.model === "bird" ? 24 : 18,
    bird.model === "bird" ? 30 : 23,
    frame,
  );
  const size = bird.size * mix(0.8, 1, up);

  // Body axis, up and wing directions.
  const yaw = motion.yaw * up;
  const F0 = unit(add(scale(page.along, -Math.cos(yaw)), Z, -Math.sin(yaw)));
  const wing = unit(cross(F0, page.normal));
  const forward = turn(F0, page.normal, motion.tilt * finished);
  const above = unit(cross(wing, forward));

  // The wings hinge where they leave the body.
  const flap = motion.flap * finished;
  const hinge = 0.14;
  const local: Vec[] = [];
  let lowest = Infinity;
  for (let i = 0; i < uv.length; i++) {
    const x = mix(A[i * 3], B[i * 3], k) / 1000;
    let y = mix(A[i * 3 + 1], B[i * 3 + 1], k) / 1000;
    let z = mix(A[i * 3 + 2], B[i * 3 + 2], k) / 1000;
    const out = Math.abs(z) - hinge;
    if (out > 0 && flap !== 0) {
      y += Math.sin(flap) * out;
      z = Math.sign(z) * (hinge + Math.cos(flap) * out);
    }
    y *= mix(0.03, 1, up);
    const p = add(add(scale(forward, x * size), above, y * size), wing, z * size);
    const height = p[0] * page.normal[0] + p[1] * page.normal[1] + p[2] * page.normal[2];
    lowest = Math.min(lowest, height);
    local.push(p);
  }
  const lift = (bird.hover + motion.lift) * up;
  const foot = add(add(page.origin, page.along, at.along), Z, at.depth);
  const base = add(foot, page.normal, 0.026 - lowest + lift);
  const points = local.map((p) => add(p, base));

  const r = mesh.rects[bird.paper];
  const surface = Surface.folded + Math.min(0.9, bird.glow);
  const art = (i: number): Uv => [
    r.x + (0.01 + uv[i][0] * 0.98) * r.w,
    r.y + (0.01 + uv[i][1] * 0.98) * r.h,
  ];
  const paper = (i: number): Uv => [uv[i][0] * 0.7, uv[i][1] * 0.7];
  for (const [a, b, c] of tri)
    mesh.triangle(
      [points[a], points[b], points[c]],
      [art(a), art(b), art(c)],
      [paper(a), paper(b), paper(c)],
      [1, 1, 1],
      surface,
    );
  if (finished > 0.9 && size > 0.2)
    for (const [corners, weights, side] of eye as [number[], number[], number][])
      drawEye(mesh, corners.map((i) => points[i]) as [Vec, Vec, Vec], weights, side);
  if (lift > 0.06) drawStrip(mesh, page, foot, add(base, above, -0.02), up);
}

function drawEye(mesh: Mesh, [a, b, c]: [Vec, Vec, Vec], weights: number[], side: number) {
  const normal = scale(unit(cross(sub(b, a), sub(c, a))), side);
  const across = unit(sub(b, a));
  const other = cross(normal, across);
  const middle = add(
    add(add(scale(a, weights[0]), b, weights[1]), c, weights[2]),
    normal,
    0.006,
  );
  const radius = 0.0085;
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

/** The curved paper strip that carries a flying bird. */
function drawStrip(mesh: Mesh, page: Page, foot: Vec, top: Vec, up: number) {
  const bottom = add(foot, page.normal, 0.02);
  const steps = 8;
  const at = (t: number) =>
    add(
      add(bottom, sub(top, bottom), t),
      page.along,
      Math.sin(t * Math.PI) * 0.07 * clamp01(up),
    );
  for (let i = 0; i < steps; i++) {
    const a = at(i / steps);
    const b = at((i + 1) / steps);
    const v = i * 0.05;
    mesh.plainQuad(
      [add(a, Z, -0.022), add(a, Z, 0.022), add(b, Z, 0.022), add(b, Z, -0.022)],
      [
        [0, v],
        [0.05, v],
        [0.05, v + 0.05],
        [0, v + 0.05],
      ],
      STRIP,
    );
  }
}

/** Small cranes on threads: the last form, a thousand of them in spirit. */
export function drawGarland(
  mesh: Mesh,
  bird: BirdPose,
  time: number,
  up: number,
  spots: Vec[],
) {
  spots.forEach((top, line) => {
    const papers: PieceName[] = ["plainPaper", "wavePaper", "goldPaper"];
    const length = 0.62 * up;
    const sway = Math.sin(time * 1.1 + line) * 0.025;
    const foot = add(top, [sway, -length, 0]);
    const half: Vec = [0.0022, 0, 0];
    mesh.plainQuad(
      [sub(foot, half), add(foot, half), add(top, half), sub(top, half)],
      [
        [0, 0],
        [0.01, 0],
        [0.01, 1],
        [0, 1],
      ],
      [0.8, 0.7, 0.5],
    );
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.6) / 3.1;
      const spot = add(top, [sway * t, -length * t, 0]);
      const page: Page = { origin: spot, along: [1, 0, 0], normal: [0, 1, 0] };
      drawBird(
        mesh,
        page,
        1,
        {
          ...bird,
          size: 0.13,
          hover: 0,
          garland: false,
          glow: 0.1,
          paper: papers[(i + line) % 3],
        },
        { flap: 0.35, lift: 0, yaw: Math.sin(time * 0.7 + i * 2 + line) * 0.6, tilt: 0 },
        { along: 0, depth: 0 },
      );
    }
  });
}

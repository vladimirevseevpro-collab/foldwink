import type { Motif } from "../figures/motifs";
import { figureMesh, gaitOf } from "../figures/shapes";
import type { PieceName } from "./art";
import type { BirdPose } from "./growth";
import type { Season } from "./hours";
import type { Flight } from "./flight";
import { Surface, type Mesh, type Uv } from "./mesh";
import { drawFolded, finishedAt } from "./paperBird";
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
  curl?: number;
}

const Z: Vec = [0, 0, 1];
const PAGE_WIDTH = 1.03;
const PAGE_DEPTH = 0.72;
const BOARD: Vec = [0.48, 0.17, 0.12];
const PULP: Vec = [0.97, 0.92, 0.81];
const STRIP: Vec = [0.95, 0.89, 0.76];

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

/** How a row of cards stands: 0..1 from lying on the page to upright, and its sway. */
export interface Layer {
  stand: number;
  lean: number;
}
const UPRIGHT: Layer = { stand: 1, lean: 0 };

export function drawBook(
  mesh: Mesh,
  book: Book,
  title = false,
  layer: (row: number) => Layer = () => UPRIGHT,
) {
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
  const rows: [PieceName, number, number][] = [
    ["back", -0.6, 97],
    ["wood", -0.4, 98],
    ["bush", -0.12, 99],
    title ? ["title", 0.5, 80] : ["front", 0.5, 82],
  ];
  // A row stays out of sight until its turn, so nothing lies across the sheet.
  rows.forEach(([name, z, angle], row) => {
    const own = layer(row);
    if (own.stand > 0.05) vFold(mesh, book, name, z, angle, own);
  });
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
function vFold(
  mesh: Mesh,
  book: Book,
  name: PieceName,
  z: number,
  angle: number,
  { stand, lean }: Layer,
) {
  const s = Math.sin(angle * DEG);
  const c = Math.cos(angle * DEG);
  let rise = Math.atan2(c, -s * Math.cos(book.half));
  if (rise < 0) rise += Math.PI;
  // A late row still lies on the page, always towards the middle, and swings up by itself.
  rise = mix(z > 0 ? Math.PI * 0.99 : 0, rise, stand) + lean;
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

/** The player's bird: standing on the page, carried above it, or on a flight of its own. */
export function drawBird(
  mesh: Mesh,
  page: Page,
  open: number,
  bird: BirdPose,
  motion: BirdMotion,
  at: { along: number; depth: number },
  flight: Flight | null = null,
  level = 2,
) {
  const up = ramp(0.45, 1, open);
  const finished = finishedAt(bird);
  const size = bird.size * mix(0.8, 1, up);
  const air = flight?.air ?? 0;

  // Body axis, up and wing directions.
  const yaw = motion.yaw * up;
  const F0 = unit(add(scale(page.along, -Math.cos(yaw)), Z, -Math.sin(yaw)));
  const side = unit(cross(F0, page.normal));
  const resting = turn(F0, page.normal, motion.tilt * finished);
  const forward = flight ? unit(add(scale(resting, 1 - air), flight.forward, air)) : resting;
  const level0 = flight ? unit(cross(forward, page.normal)) : side;
  const back = unit(cross(level0, forward));
  const above = flight ? turn(back, level0, -flight.bank * air) : back;
  const wing = unit(cross(forward, above));

  const lift = (bird.hover * (1 - air) + motion.lift) * up;
  const foot = add(add(page.origin, page.along, at.along), Z, at.depth);
  const stand = drawFolded(
    mesh,
    { ...bird, size },
    { origin: flight ? add(foot, flight.offset) : foot, forward, above, wing },
    flight && air > 0
      ? {
          flap: mix(motion.flap, flight.flap, air),
          curl: flight.curl * air,
          neck: flight.neck,
        }
      : {
          flap: motion.flap + (flight?.flap ?? 0),
          curl: motion.curl ?? 0,
          neck: flight?.neck ?? 0,
        },
    { flat: mix(0.03, 1, up), level, floor: [page.normal, 0.026 + lift] },
  );
  if (lift > 0.06 && air < 0.05)
    drawStrip(mesh, page, foot, add(stand.origin, above, -0.02), up);
}

/** The curved paper strip that carries a flying bird. */
/** A figure on a paper thread under the crane that carries it. */
export function drawThread(mesh: Mesh, top: Vec, bottom: Vec, across: Vec) {
  const w = scale(across, 0.006);
  mesh.plainQuad(
    [sub(bottom, w), add(bottom, w), add(top, w), sub(top, w)],
    [
      [0, 0],
      [0.01, 0],
      [0.01, 0.3],
      [0, 0.3],
    ],
    STRIP,
  );
}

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
        null,
        0,
      );
    }
  });
}

export interface OwlPose {
  /** 0 = far behind the hills, 1 = on the branch above the fox. */
  near: number;
  /** 0..1: the head sinks and the feathers puff up. */
  sleep: number;
  eyes: "open" | "shut";
  tilt: number;
  breath: number;
  /** 0..1: wings half open. */
  spread: number;
}

/** Where the branch is that the owl comes to. */
const PERCH = { along: 0.82, height: 0.47, depth: -0.3 };

/** The owl on its branch: two wings behind the body, a head that turns far. */
export function drawOwl(mesh: Mesh, page: Page, open: number, owl: OwlPose, size = 1) {
  const up = ramp(0.4, 1, open);
  const near = ramp(0, 1, owl.near);
  const k = size * mix(0.55, 0.86, near);
  const Y = turn(scale(Z, -1), page.normal, mix(4, 90, up) * DEG);
  const X = page.along;
  const N = unit(cross(X, Y));
  const perch = add(
    add(
      add(page.origin, X, mix(0.2, PERCH.along, near)),
      page.normal,
      mix(0.42, PERCH.height, near) * up,
    ),
    Z,
    mix(-0.66, PERCH.depth, near),
  );
  const at = (x: number, y: number, depth: number) =>
    add(add(add(perch, X, x * k), Y, y * k), N, depth * up);
  const tilted = (angle: number): [Vec, Vec] => [
    turn(X, Y, angle),
    turn(Y, scale(X, -1), angle),
  ];
  const puff = 1 + owl.sleep * 0.08 + owl.breath;
  if (near > 0.5) mesh.card("perch", at(0.1, -0.545, 0.02), X, Y, { seed: 8, scale: k });
  for (const s of [-1, 1]) {
    const [wingX, wingY] = tilted(s * (0.16 + owl.spread * 0.9));
    mesh.card("owlWing", at(s * 0.115, -0.03, -0.03), wingX, wingY, { seed: 9 + s, scale: k });
  }
  mesh.card("owlBody", at(0, 0, 0), scale(X, puff), Y, {
    seed: 11,
    scale: k,
    bend: -0.03 * up,
  });
  const [headX, headY] = tilted(owl.tilt);
  mesh.card(
    owl.eyes === "open" ? "owlHead" : "owlShut",
    at(0, 0.27 + owl.breath - owl.sleep * 0.05, 0.06),
    headX,
    unit(add(headY, N, 0.1 + owl.sleep * 0.16)),
    { seed: 12, scale: k },
  );
}

export interface BookFigure {
  motif: Motif;
  color: Vec;
}

const PALE: Vec = [0.97, 0.925, 0.845];
const DARK: Vec = [0.09, 0.055, 0.04];
const blend = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

/** Free places on the pages: outwards along the page, depth, height of the strip. */
const GROUND_SPOTS = [
  { side: -1, along: 0.82, depth: 0.5 },
  { side: 1, along: 0.84, depth: 0.5 },
  { side: -1, along: 0.17, depth: 0.55 },
  { side: 1, along: 0.17, depth: 0.55 },
] as const;
const AIR_SPOTS = [
  { side: -1, along: 0.8, depth: -0.2, height: 0.5 },
  { side: 1, along: 0.14, depth: -0.24, height: 0.58 },
  { side: -1, along: 0.26, depth: -0.5, height: 0.68 },
] as const;
const FIGURE_SIZE = 0.125;

/** One figure of dyed paper. X runs to its front, Y up, N to the reader. */
export function drawFigure(
  mesh: Mesh,
  { motif, color }: BookFigure,
  { base, X, Y, N }: { base: Vec; X: Vec; Y: Vec; N: Vec },
  size: number,
  { seconds, yaw, deep = 1 }: { seconds: number; yaw: number; deep?: number },
) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const art = mesh.blank();
  const at = ([x, y, z]: Vec) =>
    add(
      add(add(base, X, (x * c + z * s) * size), Y, -y * size),
      N,
      (z * c - x * s) * size * deep,
    );
  for (const { points, pale } of figureMesh(motif, seconds)) {
    const [a, b, d] = points;
    const grain = ([x, y]: Vec): Uv => [x * 0.2, y * 0.2];
    mesh.triangle(
      [at(a), at(d), at(b)],
      [art, art, art],
      [grain(a), grain(d), grain(b)],
      pale < 0 ? blend(color, DARK, -pale) : blend(color, PALE, pale),
      Surface.dyed,
    );
  }
}

/** Figures folded from solved groups; flyers hover on strips, the others stand. */
export function drawFigures(
  mesh: Mesh,
  book: Book,
  figures: readonly BookFigure[],
  time: number,
  joy: number,
) {
  const ground = [...GROUND_SPOTS];
  const air = [...AIR_SPOTS];
  figures.forEach(({ motif, color }, index) => {
    const gait = gaitOf(motif);
    const flies = (gait === "fly" || gait === "rise") && motif !== "flower" && motif !== "mill";
    const spot = (flies ? air.shift() : undefined) ?? ground.shift() ?? air.shift();
    if (!spot) return;
    const page = spot.side < 0 ? book.left : book.right;
    const up = ramp(0.5, 1, book.open);
    const size = FIGURE_SIZE * mix(0.5, 1, up);
    const X = scale(page.along, spot.side);
    const Y = turn(scale(Z, -1), page.normal, mix(5, 90, up) * DEG);
    const N = unit(cross(X, Y));
    const sway = Math.sin(time * 1.3 + index * 1.7);
    const foot = add(
      add(add(page.origin, page.along, spot.along), page.normal, 0.03),
      Z,
      spot.depth,
    );
    const lift = "height" in spot ? (spot.height + sway * 0.02) * up : 0;
    const hop = lift ? 0 : Math.abs(Math.sin(time * 6 + index)) * 0.07 * joy;
    const base = add(foot, page.normal, lift + hop + size * 1.02);
    // Slow puppets: flyers beat calmly here, the board shows them at full speed.
    drawFigure(mesh, { motif, color }, { base, X, Y, N }, size, {
      seconds: time * 0.42 + index * 3,
      yaw: 0.35 + Math.sin(time * 0.6 + index * 2) * 0.3,
      deep: up,
    });
    if (lift > 0.06) drawStrip(mesh, page, foot, base, up);
  });
}

/** Two paper lanterns on hooks; returns where their light comes from. */
export function drawLanterns(
  mesh: Mesh,
  book: Book,
  time: number,
  night: number,
  owl: boolean,
): Vec[] {
  const up = ramp(0.55, 1, book.open);
  const wood: Vec = [0.3, 0.19, 0.13];
  const flat = [0, 0] as const;
  const art = mesh.blank();
  return ([book.left, book.right] as const).map((page, side) => {
    const inward = scale(page.along, -1);
    const foot = add(
      add(page.origin, page.along, side ? 0.97 : 0.95),
      Z,
      side ? (owl ? 0.44 : 0.16) : -0.02,
    );
    const height = (side ? (owl ? 0.42 : 0.5) : 0.62) * up;
    const top = add(foot, page.normal, height);
    const rod = (a: Vec, b: Vec, w: number, across: Vec) =>
      mesh.quad(
        [add(a, across, -w), add(a, across, w), add(b, across, w), add(b, across, -w)],
        [art, art, art, art],
        [flat, [0.02, 0], [0.02, 0.5], [0, 0.5]],
        wood,
        Surface.dyed,
      );
    rod(foot, top, 0.011, page.along);
    const hook = add(top, inward, 0.13);
    rod(top, hook, 0.009, page.normal);
    const sway = Math.sin(time * 1.2 + side * 2) * 0.018;
    const middle = add(add(hook, page.normal, -0.115 * up), inward, sway);
    const at = (i: number, [y, r]: readonly [number, number]): Vec => {
      const a = (i / 8) * Math.PI * 2;
      return add(
        add(add(middle, page.along, Math.cos(a) * r), Z, Math.sin(a) * r * up),
        page.normal,
        y * up,
      );
    };
    const rings = [
      [0.085, 0.03],
      [0.05, 0.066],
      [0, 0.078],
      [-0.05, 0.066],
      [-0.085, 0.03],
    ] as const;
    const flicker = 0.9 + Math.sin(time * 7 + side) * 0.03 + Math.sin(time * 11.3) * 0.02;
    for (let level = 0; level < 4; level++)
      for (let i = 0; i < 8; i++)
        mesh.quad(
          [
            at(i, rings[level]),
            at(i + 1, rings[level]),
            at(i + 1, rings[level + 1]),
            at(i, rings[level + 1]),
          ],
          [art, art, art, art],
          [
            [i * 0.05, level * 0.05],
            [i * 0.05 + 0.05, level * 0.05],
            [i * 0.05 + 0.05, level * 0.05 + 0.05],
            [i * 0.05, level * 0.05 + 0.05],
          ],
          i % 2 ? [0.98, 0.58, 0.24] : [0.93, 0.44, 0.17],
          Surface.dyed + 0.55 * night * flicker,
        );
    return add(middle, Z, 0.1);
  });
}

const DRIFT: Record<Season, { count: number; size: number; colors: Vec[]; fall: number }> = {
  winter: { count: 34, size: 0.016, colors: [[1, 1, 1]], fall: 0.11 },
  spring: {
    count: 12,
    size: 0.016,
    colors: [
      [0.96, 0.72, 0.77],
      [1, 0.9, 0.9],
    ],
    fall: 0.1,
  },
  summer: { count: 0, size: 0, colors: [], fall: 0 },
  autumn: {
    count: 7,
    size: 0.024,
    colors: [
      [0.77, 0.33, 0.18],
      [0.88, 0.56, 0.21],
      [0.93, 0.75, 0.36],
    ],
    fall: 0.13,
  },
};

/** Snow, petals or leaves coming down over the open book, cut from paper. */
export function drawDrift(mesh: Mesh, season: Season, time: number, open: number) {
  const { count, size, colors, fall } = DRIFT[season];
  const shown = ramp(0.8, 1, open);
  const art = mesh.blank();
  const flat = [0, 0] as const;
  const top = 1.15;
  const sides = season === "winter" ? 6 : 4;
  for (let i = 0; i < count; i++) {
    const own = (n: number) => {
      const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const way = (own(0) + time * fall * (0.7 + own(1) * 0.6)) % 1;
    const height = Math.max(0.035, top * (1 - way));
    const swing = Math.sin(time * 1.4 + i * 2.1);
    const middle: Vec = [
      (own(2) - 0.5) * 1.9 + swing * 0.05,
      0.09 + height,
      (own(3) - 0.5) * 1.15 + 0.1,
    ];
    // Pieces grow in at the top and melt away on the page.
    const r = size * shown * Math.min(1, way * 12, (1 - way) * 14);
    if (r < 0.001) continue;
    const roll = swing * 0.8 + own(4) * 6;
    const A = turn([1, 0, 0], [0, 0.6, 0.8], roll);
    const B = unit(cross([0.2 * swing, 0.5, 0.85], A));
    const rim = (n: number) => {
      const a = (n / sides) * Math.PI * 2;
      const long = sides === 4 && n % 2 ? 0.5 : 1;
      return add(add(middle, A, Math.cos(a) * r * long), B, Math.sin(a) * r * long);
    };
    for (let n = 0; n < sides; n++)
      mesh.triangle(
        [middle, rim(n), rim(n + 1)],
        [art, art, art],
        [flat, flat, flat],
        colors[i % colors.length],
        Surface.dyed,
      );
  }
}

/** Scraps of coloured paper thrown up by a touch, `age` in seconds. */
export function drawScraps(mesh: Mesh, from: Vec, age: number, count: number, colors: Vec[]) {
  if (age < 0 || age > 1.9) return;
  const art = mesh.blank();
  const flat = [0, 0] as const;
  for (let i = 0; i < count; i++) {
    const own = (n: number) => {
      const v = Math.sin(i * 91.7 + n * 213.3) * 43758.5453;
      return v - Math.floor(v);
    };
    const angle = (i / count) * Math.PI * 2 + own(0);
    const drag = (1 - Math.exp(-2.4 * age)) / 2.4;
    const out = 0.5 + own(1) * 1.1;
    const height = (2.2 + own(2) * 1.5) * drag - 0.72 * age * age;
    if (height < -0.02) continue;
    const middle: Vec = [
      from[0] + Math.cos(angle) * out * drag,
      from[1] + height,
      from[2] + Math.sin(angle) * out * drag * 0.7,
    ];
    const r = (0.018 + own(3) * 0.016) * (1 - ramp(1.4, 1.9, age));
    const spin = own(4) * 6 + age * (5 + own(5) * 6);
    const A = turn([Math.cos(angle), 0, Math.sin(angle)], [0, 1, 0], spin);
    const B = unit(cross(A, [Math.sin(angle), 0.4, -Math.cos(angle)]));
    const p = (x: number, y: number) => add(add(middle, A, x * r), B, y * r);
    for (const s of [-1, 1])
      mesh.triangle(
        [p(0, 1), p(s, 0), add(p(0, -1), cross(A, B), s * r * 0.3)],
        [art, art, art],
        [flat, flat, flat],
        colors[i % colors.length],
        Surface.dyed,
      );
  }
}

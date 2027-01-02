/**
 * Object Name : flight
 * Description : How the paper crane folds itself, beats its wings and flies
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 02.01.2027
 * Purpose:
 * Pure timing for the three moments the player cares about: a solved group
 * folding into a figure that takes off, the crane circling the open book after
 * a touch, and the flock after a win. Nothing here draws.
 */
import { clamp01, mix, ramp, unit, type Vec } from "./vec";

/** Wings and neck at one moment. */
export interface Beat {
  /** Angle of the wings at the shoulder, radians. */
  flap: number;
  /** Extra angle gained towards the wing tip: the paper bends under the air. */
  curl: number;
  /** Nod of the neck; the tail answers. */
  neck: number;
}

/** One wing stroke. The way down is quicker than the way up, tips trail behind. */
export function wingBeat(phase: number, power: number): Beat {
  const p = phase + 0.4 * Math.sin(phase);
  return {
    flap: 0.28 + Math.sin(p) * 0.72 * power,
    curl: (-Math.cos(p) * 1.5 - 0.25) * power,
    neck: Math.sin(p + 0.9) * 0.07 * power,
  };
}

/** 0 → 1 with a springy overshoot; `after` in seconds. */
export const spring = (after: number, stiff = 6, rate = 13) =>
  after <= 0 ? 0 : 1 - Math.exp(-stiff * after) * Math.cos(rate * after);

/** A wobble that dies out; 0 at the start. */
export const wobble = (after: number, size: number, calm = 3.2, rate = 11) =>
  after <= 0 ? 0 : size * Math.exp(-calm * after) * Math.sin(rate * after);

/**
 * A solved group on the board, in seconds. The "fold" sound cue is cut to the
 * same marks (`scripts/build-sound-pack.mjs`).
 */
export const BOARD = { gather: 0.42, folded: 1.5, leap: 1.95, end: 4.5 };
/** Creases fall one after another, with a short rest between them. */
const CREASES = [0.42, 0.78, 1.14] as const;
const CREASE = 0.34;

/** Seconds after the leap at which the wings push down hardest, while they are close enough to hear. */
export const STROKES = [0.16, 0.58, 1, 1.44, 1.9] as const;

/** How far the sheet is folded, 0..1. */
export function foldingAt(t: number): number {
  return CREASES.reduce((sum, at) => sum + ramp(at, at + CREASE, t), 0) / CREASES.length;
}

/** Position on the screen in pixels relative to the start, for `u` from 0 to 1. */
export function boardPath(u: number, side: number, width: number, height: number) {
  const reach = Math.min(width, 620);
  return {
    x: side * (reach * 0.4 * Math.sin(2.7 * u) - (width * 0.5 + 170) * u ** 3),
    y: -height * (0.05 * u + 0.42 * u * u) - 60 * Math.sin(Math.PI * Math.min(1, u * 1.6)),
  };
}

/** A figure above the desk, in screen directions: right, up, towards the player. */
export interface DeskPose extends Beat {
  forward: Vec;
  /** 0 = lies on the desk, 1 = turned to the player. */
  stand: number;
  bank: number;
  height: number;
  /** Springs past 1 when the figure opens. */
  pop: number;
  fold: number;
  /** Way from the board, pixels. */
  x: number;
  y: number;
  fade: number;
  /** The figure of the group below the crane: 0 = not there yet, springs past 1. */
  cargo: number;
  swing: number;
}

export function boardFlight(t: number, side: number, width: number, height: number): DeskPose {
  const flying = clamp01((t - BOARD.leap) / (BOARD.end - BOARD.leap));
  const u = flying * (0.45 + 0.55 * flying);
  const at = boardPath(u, side, width, height);
  const next = boardPath(u + 0.02, side, width, height);
  const dx = next.x - at.x;
  const dy = at.y - next.y;
  const speed = Math.hypot(dx, dy) || 1;
  const go = ramp(0, 0.16, flying);
  const fold = foldingAt(t);
  const stand = ramp(0.55, 1, fold);
  const pop = spring(t - BOARD.folded + 0.1, 7, 15);
  // Wings open wide, sink once before the leap, then work hard and settle.
  const ready = ramp(BOARD.folded, BOARD.folded + 0.22, t);
  const crouch = Math.sin(Math.PI * ramp(BOARD.leap - 0.28, BOARD.leap + 0.08, t));
  const air = Math.max(0, t - BOARD.leap);
  const beat = wingBeat(
    -1.2 + air * 15 - air * air * 1.1,
    mix(1, 0.62, ramp(0.2, 0.9, flying)),
  );
  const rest: Beat = {
    flap: mix(1.15, 0.2, ready) - crouch * 0.5,
    curl: crouch * 0.6,
    neck: -crouch * 0.16,
  };
  return {
    flap: mix(rest.flap, beat.flap, go),
    curl: mix(rest.curl, beat.curl, go),
    neck: mix(rest.neck, beat.neck, go),
    forward: unit([
      mix(side, dx / speed, go),
      mix(0.12, dy / speed, go),
      0.25 * go * (1 - flying * 0.6),
    ]),
    stand,
    bank: -side * 0.5 * Math.sin(Math.PI * clamp01(flying * 1.15)) * go,
    height:
      0.02 +
      0.05 * Math.sin(Math.PI * fold) +
      0.5 * ramp(0, 0.55, flying) +
      (Math.cos(air * 15) * 0.03 - crouch * 0.03) * go,
    pop,
    fold,
    x: at.x,
    y: at.y,
    fade: 1 - ramp(0.94, 1, flying),
    cargo: spring(air - 0.12, 5, 10),
    swing:
      -side * 0.45 * Math.sin(Math.PI * u) + 0.22 * Math.sin(air * 5.5) * Math.exp(-air * 0.5),
  };
}

/** The crane off its page, in scene units. */
export interface Flight extends Beat {
  offset: Vec;
  forward: Vec;
  bank: number;
  /** 0 = stands as usual, 1 = fully in the air. */
  air: number;
}

/** Seconds of one round above the book. */
export const ROUND = 3.3;
const LEAP = 0.22;

/** Up from the left page, once around in front of the trees, and back. */
export function bookRound(t: number): Flight | null {
  if (t < 0 || t >= ROUND) return null;
  const s = clamp01((t - LEAP) / (ROUND - LEAP - 0.35));
  const way = (at: number): Vec => {
    const a = Math.PI * 2 * (at * at * (3 - 2 * at) * 0.55 + at * 0.45);
    return [
      0.5 * (1 - Math.cos(a)),
      0.52 * Math.sin(Math.PI * at) ** 0.75 + 0.1 * Math.sin(a * 2) * Math.sin(Math.PI * at),
      0.4 * Math.sin(a) - 0.14 * (1 - Math.cos(a)),
    ];
  };
  const offset = way(s);
  const ahead = way(Math.min(1, s + 0.01));
  const behind = way(Math.max(0, s - 0.01));
  const air = ramp(0, 0.1, s) * (1 - ramp(0.9, 1, s));
  const crouch = Math.sin(Math.PI * clamp01(t / (LEAP * 1.6)));
  const beat = wingBeat((t - LEAP) * 15, mix(1, 0.55, ramp(0.1, 0.5, s)));
  return {
    offset: [offset[0], offset[1] - crouch * 0.02, offset[2]],
    forward: unit([ahead[0] - behind[0], (ahead[1] - behind[1]) * 0.7, ahead[2] - behind[2]]),
    bank: 0.5 * Math.sin(Math.PI * s),
    air,
    flap: mix(0.9 * crouch, beat.flap, air),
    curl: beat.curl * air,
    neck: mix(-0.14 * crouch, beat.neck, air),
  };
}

/** Out of the book, over the player's shoulder. `u` from 0 to 1, `eye` is the camera. */
export function flyOut(u: number, time: number, perch: Vec, eye: Vec): Flight {
  const way = (at: number): Vec => {
    const k = at ** 2.1;
    return [
      (eye[0] + 0.3 - perch[0]) * k + 0.3 * Math.sin(Math.PI * at),
      (eye[1] + 0.5 - perch[1]) * k + 0.45 * Math.sin(Math.PI * at),
      (eye[2] + 0.1 - perch[2]) * k,
    ];
  };
  const a = way(u);
  const b = way(u + 0.02);
  const air = ramp(0, 0.12, u);
  return {
    offset: a,
    forward: unit([b[0] - a[0], (b[1] - a[1]) * 0.75, b[2] - a[2]]),
    bank: 0.35 * Math.sin(Math.PI * u),
    air,
    ...wingBeat(time * 13, mix(1, 0.75, u)),
  };
}

/** Coming home: glides down from the right and settles on the page. */
export const ARRIVAL = 1.5;
export function flyIn(t: number): Flight | null {
  if (t >= ARRIVAL) return null;
  const way = (at: number): Vec => {
    const left = (1 - clamp01(at / ARRIVAL)) ** 1.8;
    return [1.7 * left, 0.95 * left + 0.12 * Math.sin(Math.PI * left), 0.5 * left];
  };
  const a = way(Math.max(0, t));
  const b = way(Math.max(0, t) + 0.03);
  const near = ramp(0.6, 1, t / ARRIVAL);
  const beat = wingBeat(t * 14, mix(0.45, 1, near));
  const air = 1 - ramp(0.86, 1, t / ARRIVAL);
  return {
    offset: a,
    forward: unit([b[0] - a[0], (b[1] - a[1]) * 0.3 + 0.01 * near, b[2] - a[2]]),
    bank: -0.3 * (1 - near),
    air,
    flap: beat.flap * air,
    curl: beat.curl * air,
    neck: beat.neck * air,
  };
}

export const FLOCK_S = 5.7;
export interface FlockBird extends Beat {
  at: Vec;
  forward: Vec;
  bank: number;
  size: number;
  color: number;
}

/**
 * The flock after a win climbs out of the desk in a widening spiral. The screen
 * is `2 · halfWidth` wide and 4 units high, with its middle at the origin.
 */
export function flockAt(t: number, count: number, halfWidth: number): FlockBird[] {
  const birds: FlockBird[] = [];
  for (let i = 0; i < count; i += 1) {
    const last = i === count - 1;
    const u = (t - i * 0.16 - (last ? 0.25 : 0)) / (last ? 3.5 : 2.9);
    if (u <= 0 || u >= 1) continue;
    const way = (at: number): Vec => {
      const angle = i * 2.4 + at * 5.2;
      const r = halfWidth * (0.35 + 0.5 * at) * (last ? 0.8 : 1);
      return [
        Math.sin(angle) * r,
        mix(-2.5, 2.75, at * (0.55 + 0.45 * at)),
        Math.cos(angle) * r * 0.8,
      ];
    };
    const a = way(u);
    const b = way(u + 0.01);
    birds.push({
      at: a,
      forward: unit([b[0] - a[0], (b[1] - a[1]) * 0.8, b[2] - a[2]]),
      bank: 0.55,
      size: (last ? 0.5 : 0.25 + 0.07 * ((i * 5) % 3)) * ramp(0, 0.12, u),
      color: last ? -1 : i % 4,
      ...wingBeat(t * (last ? 11 : 15 + (i % 3)) + i * 1.9, last ? 0.95 : 0.8),
    });
  }
  return birds;
}

/** Half of the picture's height at distance 1. */
export const HALF_VIEW = Math.tan((15 * Math.PI) / 180);

/** The book on the menu, in pixels; `sky` is the free part above it where the crane flies. */
export const MENU_BOOK = { width: 384, height: 246, sky: 90, zoom: 0.86 };

/** How large the book is drawn and where its middle lies, in pixels of the picture. */
export function bookFrame(width: number, height: number, zoom = 1, headroom = 0) {
  const far = (Math.max(4, (4.6 / width) * height * (1 - headroom)) * zoom) / (1 - headroom);
  return {
    far,
    unit: height / (2 * far * HALF_VIEW),
    x: width / 2,
    y: height * (0.5 + headroom / 2),
  };
}

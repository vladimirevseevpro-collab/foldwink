/**
 * Folds the two crease patterns once and records the motion for
 * src/popup/origami.json. Usage: node scripts/popup/bake-origami.mjs
 * The patterns come from Origami Simulator (MIT, see THIRD_PARTY_NOTICES.md).
 */
import fs from "node:fs";
import { URL } from "node:url";
import { load, sim } from "./simulate.mjs";

const here = new URL("./patterns/", import.meta.url);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => a.map((x) => x / Math.hypot(...a));

/** `bodyAxis` turns head, tail and middle into the direction from beak to tail. */
function record(file, { steps, settle, keep, bodyAxis, eye }) {
  const pattern = load(new URL(file, here).pathname);
  const folding = sim(pattern);
  const frames = [[...folding.X]];
  // A hint of unevenness lets the flat sheet choose the right way to buckle.
  for (let i = 0; i < folding.X.length; i++)
    folding.X[i] += (((i * 7919) % 13) - 6) * 1e-4;
  for (let k = 1; k <= steps; k++) {
    folding.run((crease) => (crease.w * k) / steps, settle);
    frames.push([...folding.X]);
  }
  const { uv } = pattern;
  const at = (u, v) => uv.findIndex((p) => Math.hypot(p[0] - u, p[1] - v) < 0.01);
  const [head, wingA, tail, wingB, middle] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0.5, 0.5)];
  const local = keep.map((k) => {
    const point = (i) => frames[k].slice(i * 3, i * 3 + 3);
    const origin = point(middle);
    let wing = unit(sub(point(wingB), point(wingA)));
    let body = bodyAxis(point(head), point(tail), origin);
    body = unit(sub(body, wing.map((x) => x * dot(body, wing))));
    const up = cross(wing, body);
    return uv.flatMap((_, i) => {
      const v = sub(point(i), origin);
      return [dot(v, body), dot(v, up), dot(v, wing)].map((x) => Math.round(x * 1000));
    });
  });
  return {
    uv: uv.map((p) => p.map((x) => +x.toFixed(4))),
    tri: pattern.tri,
    creases: pattern.edges.filter((e) => e.k === "V" || e.k === "M").map((e) => [e.a, e.b]),
    frames: local,
    eye,
  };
}

const range = (from, to, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const bird = record("flappingBird.svg", {
  steps: 48,
  settle: 2500,
  keep: range(0, 48),
  bodyAxis: (head, tail) => unit(sub(tail, head)),
  eye: [
    [[4, 21, 22], [0.42, 0.2, 0.38], -1],
    [[4, 20, 19], [0.42, 0.38, 0.2], -1],
  ],
});
const crane = record("traditionalCrane.svg", {
  steps: 40,
  settle: 2500,
  keep: [...range(0, 20, 2), ...range(21, 28), ...range(30, 40, 2)],
  bodyAxis: (head, tail, middle) => sub(unit(sub(tail, middle)), unit(sub(head, middle))),
  eye: [
    [[12, 57, 58], [0.3, 0.35, 0.35], 1],
    [[12, 58, 48], [0.3, 0.35, 0.35], 1],
  ],
});
fs.writeFileSync(
  new URL("../../src/popup/origami.json", import.meta.url),
  JSON.stringify({ bird, crane }),
);

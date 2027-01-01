/**
 * Object Name : shapes
 * Description : The folded paper figures that solved groups turn into
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * Every figure is a handful of creased facets computed for one moment of its
 * life, so it can flap, swim or spin. The board paints them on a 2D canvas and
 * the pop-up book puts the same facets on real paper.
 */
import { craneMesh, type Triangle, type Vec3 } from "../fx/crane";
import type { Motif } from "./motifs";

export interface Facet {
  points: Triangle;
  /** 0 = the group's colour, 1 = the pale reverse of the paper, below 0 = darker. */
  pale: number;
}

/** How a figure leaves the board. */
export type Gait = "fly" | "swim" | "hop" | "rise" | "roll" | "drive";

const INK = -0.85;
const wave = (k: number, speed: number, phase = 0) => Math.sin(k * speed + phase);

type Shade = number | ((side: number) => number);

/** Facets from a raised middle to every edge of an outline: one dent in a sheet. */
function dent(middle: Vec3, rim: readonly Vec3[], shade: Shade, closed = true): Facet[] {
  const sides = closed ? rim.length : rim.length - 1;
  return Array.from({ length: sides }, (_, i) => ({
    points: [middle, rim[i], rim[(i + 1) % rim.length]] as Triangle,
    pale: typeof shade === "number" ? shade : shade(i),
  }));
}

const flat = (z: number, ...points: [number, number][]): Vec3[] =>
  points.map(([x, y]) => [x, y, z]);

const move = (facets: Facet[], change: (v: Vec3) => Vec3): Facet[] =>
  facets.map(({ points, pale }) => ({
    pale,
    points: points.map(change) as unknown as Triangle,
  }));

/** Swings a half sheet around the vertical line at x. */
const swing =
  (angle: number, x = 0) =>
  ([px, y, z]: Vec3): Vec3 => [
    x + (px - x) * Math.cos(angle) - z * Math.sin(angle),
    y,
    (px - x) * Math.sin(angle) + z * Math.cos(angle),
  ];

/** Turns in the plane of the picture. */
const spin =
  (angle: number, cx = 0, cy = 0) =>
  ([x, y, z]: Vec3): Vec3 => [
    cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
    cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle),
    z,
  ];

const mirrored = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

/** A half and its mirror image, both bent by the same angle. */
const pair = (half: Facet[], angle: number): Facet[] => {
  const bent = move(half, swing(angle));
  return [...bent, ...move(bent, mirrored)];
};

const ring = (n: number, radius: number, z = 0, from = 0): Vec3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i / n) * Math.PI * 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius, z];
  });

const dot = (x: number, y: number, z: number, r: number, pale = INK): Facet[] =>
  dent(
    [x, y, z],
    move(dent([0, 0, 0], ring(7, r), 0), ([a, b]) => [x + a, y + b, z]).map((f) => f.points[1]),
    pale,
  );

const strip = (a: Vec3, b: Vec3, width: number, pale: number): Facet[] => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const k = width / 2 / (Math.hypot(dx, dy) || 1);
  const at = ([x, y, z]: Vec3, side: number): Vec3 => [x - dy * k * side, y + dx * k * side, z];
  return [
    { points: [at(a, 1), at(a, -1), at(b, 1)], pale },
    { points: [at(a, -1), at(b, -1), at(b, 1)], pale },
  ];
};

interface Figure {
  gait: Gait;
  /** The figure at `k` seconds of its life. x right, y down, z towards the viewer. */
  mesh: (k: number) => Facet[];
}

const FIGURES: Record<Motif, Figure> = {
  crane: {
    gait: "fly",
    mesh: (k) =>
      craneMesh(0.25 + wave(k, 9.5) * 0.6).map((points, i) => ({
        points,
        pale: i % 12 > 8 ? 0.3 : 0,
      })),
  },

  bird: {
    gait: "fly",
    mesh: (k) => {
      const beat = wave(k, 13) * 0.75 + 0.35;
      const facets: Facet[] = [];
      for (const s of [1, -1]) {
        const body = flat(
          0,
          [0.98, -0.2],
          [0.62, -0.5],
          [0.3, -0.26],
          [-0.5, -0.1],
          [-1.05, -0.3],
          [-0.82, 0.06],
          [-0.1, 0.36],
          [0.5, 0.2],
        );
        facets.push(
          ...dent([0.2, 0, 0.2 * s], body, (i) => (i === 0 ? INK * 0.6 : i > 4 ? 0.75 : 0)),
        );
        const tip: Vec3 = [-0.35, -0.12 - Math.sin(beat) * 1.05, Math.cos(beat) * 1.05 * s];
        const elbow: Vec3 = [0.3, -0.12 - Math.sin(beat) * 0.5, Math.cos(beat) * 0.55 * s];
        facets.push(
          { points: [[0.42, -0.14, 0.12 * s], elbow, [-0.3, -0.06, 0.12 * s]], pale: 0 },
          { points: [elbow, tip, [-0.3, -0.06, 0.12 * s]], pale: 0.45 },
          ...dot(0.62, -0.3, 0.14 * s, 0.05),
        );
      }
      return facets;
    },
  },

  fish: {
    gait: "swim",
    mesh: (k) => {
      const bend = wave(k, 9) * 0.55;
      const facets: Facet[] = [];
      for (const s of [1, -1]) {
        const body = flat(
          0,
          [0.95, 0.05],
          [0.55, -0.34],
          [0.05, -0.48],
          [-0.52, -0.06],
          [-0.52, 0.08],
          [0.05, 0.46],
          [0.55, 0.34],
        );
        facets.push(
          ...dent([0.2, 0, 0.26 * s], body, (i) =>
            i > 3 ? 0.6 : i === 0 || i === 2 ? 0.14 : 0,
          ),
          ...dot(0.58, -0.08, 0.17 * s, 0.065),
          {
            points: [
              [0.2, 0.06, 0.26 * s],
              [-0.22, 0.26, (0.5 + wave(k, 5) * 0.12) * s],
              [0.02, 0.24, 0.22 * s],
            ],
            pale: 0.35,
          },
        );
      }
      const tail: Facet[] = [
        {
          points: [
            [-0.48, 0, 0],
            [-1.08, -0.5, 0.05],
            [-0.86, 0, -0.05],
          ],
          pale: 0.3,
        },
        {
          points: [
            [-0.48, 0, 0],
            [-0.86, 0, -0.05],
            [-1.08, 0.5, 0.05],
          ],
          pale: 0.1,
        },
      ];
      facets.push(...move(tail, swing(bend, -0.48)), {
        points: [
          [0.3, -0.42, 0],
          [-0.3, -0.72, bend * 0.1],
          [-0.28, -0.26, 0],
        ],
        pale: 0.3,
      });
      return facets;
    },
  },

  butterfly: {
    gait: "fly",
    mesh: (k) => {
      const upper = dent(
        [0.42, -0.36, 0.08],
        flat(0, [0.03, 0.02], [0.05, -0.28], [0.62, -0.86], [0.98, -0.66], [0.86, -0.14]),
        (i) => (i === 2 ? INK * 0.35 : i === 1 ? 0.35 : 0),
      );
      const lower = dent(
        [0.34, 0.34, 0.05],
        flat(0, [0.03, 0.02], [0.72, 0.02], [0.72, 0.42], [0.42, 0.8], [0.06, 0.34]),
        (i) => (i === 2 ? 0.1 : 0.55),
      );
      const open = 0.45 + wave(k, 11) * 0.5;
      return [
        ...pair([...upper, ...lower], open),
        ...dent(
          [0, 0, 0.1],
          flat(0, [0, -0.4], [0.07, -0.1], [0, 0.5], [-0.07, -0.1]),
          INK * 0.8,
        ),
        ...strip([0.01, -0.36, 0.02], [0.2, -0.72, 0.05], 0.03, INK),
        ...strip([-0.01, -0.36, 0.02], [-0.2, -0.72, 0.05], 0.03, INK),
      ];
    },
  },

  cat: {
    gait: "hop",
    mesh: (k) => {
      const tail = move(
        dent(
          [0.62, 0.3, -0.16],
          flat(
            -0.2,
            [0.3, 0.82],
            [0.6, 0.8],
            [0.9, 0.3],
            [0.78, -0.16],
            [0.62, 0.02],
            [0.66, 0.36],
          ),
          (i) => (i === 2 || i === 3 ? 0.7 : 0),
        ),
        spin(wave(k, 3.2) * 0.16, 0.3, 0.8),
      );
      const ear = wave(k, 1.7) > 0.9 ? 0.06 : 0;
      const head = [
        ...[1, -1].map(
          (s): Facet => ({
            points: [
              [0.14 * s, -0.66, 0.1],
              [0.46 * s, -0.98 + (s > 0 ? ear : 0), 0.02],
              [0.5 * s, -0.46, 0.08],
            ],
            pale: 0.25 * (s > 0 ? 1 : 0.4),
          }),
        ),
        ...dent(
          [0, -0.3, 0.42],
          flat(
            0.08,
            [0.2, -0.68],
            [0.52, -0.44],
            [0.46, -0.08],
            [0, 0.12],
            [-0.46, -0.08],
            [-0.52, -0.44],
            [-0.2, -0.68],
          ),
          (i) => (i === 2 || i === 3 ? 0.8 : i === 6 ? 0.25 : 0),
        ),
        ...dot(0.2, -0.36, 0.34, 0.055),
        ...dot(-0.2, -0.36, 0.34, 0.055),
        {
          points: [
            [-0.06, -0.22, 0.45],
            [0.06, -0.22, 0.45],
            [0, -0.14, 0.46],
          ],
          pale: INK,
        } as Facet,
      ];
      return [
        ...tail,
        ...dent(
          [0, 0.42, 0.2],
          flat(
            -0.05,
            [0.22, -0.1],
            [0.44, 0.5],
            [0.46, 0.9],
            [-0.46, 0.9],
            [-0.44, 0.5],
            [-0.22, -0.1],
          ),
          (i) => (i === 2 ? 0.7 : i === 5 ? 0.5 : 0),
        ),
        ...move(head, spin(wave(k, 2.1) * 0.07)),
      ];
    },
  },

  flower: {
    gait: "rise",
    mesh: (k) => {
      const open = 0.16 + wave(k, 1.9) * 0.05;
      const facets: Facet[] = [
        ...strip([0.02, 0.1, -0.1], [0.05, 1, -0.1], 0.07, INK * 0.4),
        ...dent(
          [0.3, 0.72, 0.04],
          flat(-0.08, [0.05, 0.88], [0.28, 0.58], [0.62, 0.5], [0.4, 0.82]),
          (i) => INK * (i % 2 ? 0.3 : 0.45),
        ),
      ];
      for (let i = 0; i < 6; i++) {
        const petal: Facet[] = [
          {
            points: [
              [0, 0, 0],
              [0.26, -0.42, open],
              [0, -0.82, open * 1.6],
            ],
            pale: 0.1,
          },
          {
            points: [
              [0, 0, 0],
              [0, -0.82, open * 1.6],
              [-0.26, -0.42, open],
            ],
            pale: 0.38,
          },
        ];
        facets.push(...move(petal, spin((i / 6) * Math.PI * 2 + wave(k, 1.2) * 0.08)));
      }
      return [
        ...move(facets.slice(8), ([x, y, z]) => [x, y - 0.18, z]),
        ...facets.slice(0, 8).map((f) => f),
        ...move(
          dent([0, 0, 0.3], ring(6, 0.17, 0.2), (i) => (i % 2 ? 0.95 : 0.75)),
          ([x, y, z]) => [x, y - 0.18, z],
        ),
      ];
    },
  },

  leaf: {
    gait: "rise",
    mesh: (k) => {
      const half = [
        ...dent(
          [0.26, 0.1, 0.05],
          flat(
            0,
            [0, -0.95],
            [0.3, -0.56],
            [0.52, -0.02],
            [0.4, 0.42],
            [0, 0.72],
            [0, 0.3],
            [0, -0.3],
          ),
          (i) => (i % 2 ? 0.22 : 0),
        ),
      ];
      return move(
        [
          ...pair(half, 0.5 + wave(k, 2.6) * 0.22),
          ...strip([0, 0.68, 0], [0.06, 1.04, 0], 0.07, INK * 0.5),
        ],
        spin(0.3 + wave(k, 1.7) * 0.18),
      );
    },
  },

  apple: {
    gait: "roll",
    mesh: () => [
      ...pair(
        dent(
          [0.36, 0.1, 0.36],
          [
            [0, -0.38, 0.3],
            [0.34, -0.56, 0.1],
            [0.74, -0.34, 0],
            [0.8, 0.14, 0],
            [0.54, 0.66, 0.02],
            [0.2, 0.8, 0.1],
            [0, 0.7, 0.34],
            [0, 0.1, 0.5],
          ],
          (i) => (i === 1 ? 0.5 : i === 0 || i === 7 ? 0.18 : 0),
        ),
        0,
      ),
      ...strip([0, -0.36, 0.2], [0.08, -0.82, 0.1], 0.08, INK * 0.8),
      ...dent(
        [0.34, -0.8, 0.16],
        flat(0.1, [0.08, -0.7], [0.3, -0.98], [0.62, -0.94], [0.4, -0.66]),
        (i) => INK * (i % 2 ? 0.3 : 0.5),
      ),
    ],
  },

  cup: {
    gait: "hop",
    mesh: (k) => {
      const top = -0.14;
      const rim = (i: number): Vec3 => {
        const a = (i / 8) * Math.PI * 2;
        return [Math.cos(a) * 0.62 - 0.1, top, Math.sin(a) * 0.5];
      };
      const foot = (i: number): Vec3 => {
        const a = (i / 8) * Math.PI * 2;
        return [Math.cos(a) * 0.38 - 0.1, 0.72, Math.sin(a) * 0.3];
      };
      const facets: Facet[] = [];
      for (let i = 0; i < 8; i++)
        facets.push(
          { points: [rim(i), rim(i + 1), foot(i)], pale: i % 2 ? 0.25 : 0 },
          { points: [rim(i + 1), foot(i + 1), foot(i)], pale: i % 2 ? 0.1 : 0 },
        );
      facets.push(
        ...dent(
          [-0.1, top + 0.05, 0],
          Array.from({ length: 8 }, (_, i) => rim(i)),
          INK * 0.6,
        ),
        ...strip([0.48, 0, 0], [0.86, 0.08, 0], 0.12, 0.4),
        ...strip([0.84, 0.02, 0], [0.76, 0.42, 0], 0.12, 0.3),
        ...strip([0.8, 0.38, 0], [0.38, 0.46, 0], 0.12, 0.4),
      );
      for (const [x, phase] of [
        [-0.3, 0],
        [0.1, 2],
      ])
        for (let i = 0; i < 3; i++) {
          const at = (j: number): Vec3 => [
            x + wave(k, 3, phase + j * 1.3) * 0.09,
            -0.3 - j * 0.24,
            0.05 * (j % 2),
          ];
          facets.push(...strip(at(i), at(i + 1), 0.1 - i * 0.025, 0.95));
        }
      return facets;
    },
  },

  boat: {
    gait: "swim",
    mesh: (k) =>
      move(
        [
          // The sail is the tip of the folded hat, behind the hull.
          {
            points: [
              [0, -0.9, 0],
              [0.5, 0.2, 0.1],
              [0, 0.2, 0.2],
            ],
            pale: 0.85,
          },
          {
            points: [
              [0, -0.9, 0],
              [0, 0.2, 0.2],
              [-0.5, 0.2, 0.1],
            ],
            pale: 0.6,
          },
          {
            points: [
              [-1.08, -0.08, 0],
              [0, 0.16, 0.34],
              [-0.56, 0.62, 0.05],
            ],
            pale: 0.12,
          },
          {
            points: [
              [1.08, -0.08, 0],
              [0.56, 0.62, 0.05],
              [0, 0.16, 0.34],
            ],
            pale: 0,
          },
          {
            points: [
              [0, 0.16, 0.34],
              [0.56, 0.62, 0.05],
              [-0.56, 0.62, 0.05],
            ],
            pale: 0.06,
          },
          {
            points: [
              [-1.08, -0.08, 0],
              [0, 0.16, -0.34],
              [1.08, -0.08, 0],
            ],
            pale: INK * 0.3,
          },
        ],
        spin(wave(k, 2.4) * 0.13, 0, 0.6),
      ),
  },

  balloon: {
    gait: "rise",
    mesh: (k) => {
      const levels: [number, number][] = [
        [-1, 0.05],
        [-0.82, 0.46],
        [-0.4, 0.68],
        [0.02, 0.5],
        [0.36, 0.17],
      ];
      const facets: Facet[] = [];
      const turn = k * 0.5;
      const at = (i: number, level: number): Vec3 => {
        const a = (i / 10) * Math.PI * 2 + turn;
        const [y, r] = levels[level];
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      };
      for (let i = 0; i < 10; i++)
        for (let l = 0; l < 4; l++) {
          const pale = i % 2 ? 0.85 : 0;
          facets.push(
            { points: [at(i, l), at(i + 1, l), at(i, l + 1)], pale },
            { points: [at(i + 1, l), at(i + 1, l + 1), at(i, l + 1)], pale: pale * 0.9 },
          );
        }
      facets.push(
        ...strip([-0.14, 0.3, 0], [-0.13, 0.74, 0], 0.05, INK),
        ...strip([0.14, 0.3, 0], [0.13, 0.74, 0], 0.05, INK),
        ...dent(
          [0, 0.86, 0.14],
          flat(0.02, [-0.18, 0.7], [0.18, 0.7], [0.14, 1], [-0.14, 1]),
          INK * 0.5,
        ),
      );
      return facets;
    },
  },

  car: {
    gait: "drive",
    mesh: (k) => {
      const facets: Facet[] = [];
      for (const s of [-1, 1]) {
        facets.push(
          ...dent(
            [0, 0.2, 0.3 * s],
            flat(
              0.24 * s,
              [-0.98, 0.46],
              [-1, 0.06],
              [-0.62, -0.02],
              [-0.34, -0.46],
              [0.3, -0.46],
              [0.6, -0.02],
              [1, 0.1],
              [0.98, 0.46],
            ),
            (i) => (i === 7 ? INK * 0.3 : i % 2 ? 0.12 : 0),
          ),
          ...dent(
            [-0.16, -0.18, 0.33 * s],
            flat(0.33 * s, [-0.42, -0.04], [-0.26, -0.34], [-0.04, -0.34], [-0.04, -0.04]),
            0.95,
          ),
          ...dent(
            [0.18, -0.18, 0.33 * s],
            flat(0.33 * s, [0.06, -0.04], [0.06, -0.34], [0.24, -0.34], [0.42, -0.04]),
            0.85,
          ),
        );
        for (const x of [-0.55, 0.55])
          facets.push(
            ...move(
              dent([0, 0, 0.36 * s], ring(8, 0.24, 0.33 * s, k * 6), (i) =>
                i % 2 ? INK : INK * 0.75,
              ),
              ([a, b, z]) => [x + a, b + 0.48, z],
            ),
            ...dot(x, 0.48, 0.38 * s, 0.08, 0.9),
          );
      }
      return facets;
    },
  },

  star: {
    gait: "rise",
    mesh: (k) => {
      const rim: Vec3[] = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 0.42 : 1;
        return [Math.cos(a) * r, Math.sin(a) * r, 0];
      });
      const facets = [0.3, -0.3].flatMap((z) =>
        dent([0, 0, z], rim, (i) => (i % 2 ? 0.45 : 0)),
      );
      return move(facets, (v) => spin(wave(k, 1.6) * 0.16)(swing(wave(k, 1.1) * 0.6)(v)));
    },
  },

  note: {
    gait: "fly",
    mesh: (k) => {
      const head = (x: number, y: number) =>
        move(
          dent([0, 0, 0.16], ring(7, 0.27), (i) => (i % 2 ? 0.25 : 0)),
          ([a, b, z]) => [x + a * 1.15, y + b * 0.82 - a * 0.25, z],
        );
      const facets = [
        ...head(-0.5, 0.62),
        ...head(0.46, 0.44),
        ...strip([-0.24, 0.56, 0.02], [-0.24, -0.66, 0.02], 0.1, 0.1),
        ...strip([0.72, 0.38, 0.02], [0.72, -0.84, 0.02], 0.1, 0.1),
        {
          points: [
            [-0.29, -0.7, 0.06],
            [0.77, -0.9, 0.06],
            [-0.29, -0.4, 0.02],
          ],
          pale: 0.35,
        } as Facet,
        {
          points: [
            [0.77, -0.9, 0.06],
            [0.77, -0.6, 0.02],
            [-0.29, -0.4, 0.02],
          ],
          pale: 0,
        } as Facet,
      ];
      return move(facets, spin(wave(k, 4) * 0.16));
    },
  },

  book: {
    gait: "fly",
    mesh: (k) => {
      const open = 0.35 + wave(k, 9) * 0.5;
      const leaf = (inset: number, lift: number, pale: number): Facet[] => [
        {
          points: [
            [0, -0.6 + inset, lift],
            [0.92 - inset, -0.6 + inset, lift],
            [0, 0.6 - inset, lift],
          ],
          pale,
        },
        {
          points: [
            [0.92 - inset, -0.6 + inset, lift],
            [0.92 - inset, 0.6 - inset, lift],
            [0, 0.6 - inset, lift],
          ],
          pale: pale * 0.92,
        },
      ];
      return [
        ...pair(leaf(0, 0, 0), open),
        ...pair(leaf(0.07, 0.05, 1), open + 0.07),
        ...pair(leaf(0.09, 0.08, 0.95), open + 0.3 + wave(k, 9, 1) * 0.12),
        ...pair(
          [-0.3, -0.06, 0.18].flatMap((y) =>
            strip([0.18, y, 0.1], [0.72, y, 0.1], 0.05, INK * 0.25),
          ),
          open + 0.3 + wave(k, 9, 1) * 0.12,
        ),
      ];
    },
  },

  house: {
    gait: "hop",
    mesh: () => {
      const facets: Facet[] = [
        ...dent(
          [0, 0.3, 0.44],
          flat(0.4, [-0.5, -0.1], [0.5, -0.1], [0.5, 0.82], [-0.5, 0.82]),
          (i) => (i % 2 ? 0.85 : 0.75),
        ),
        {
          points: [
            [-0.5, -0.1, 0.4],
            [0, -0.66, 0.4],
            [0.5, -0.1, 0.4],
          ],
          pale: 0.95,
        },
        ...dot(0, -0.28, 0.43, 0.1, INK * 0.5),
      ];
      for (const s of [-1, 1])
        facets.push(
          {
            points: [
              [0.5 * s, -0.1, 0.4],
              [0.5 * s, -0.1, -0.4],
              [0.5 * s, 0.82, 0.4],
            ],
            pale: 0.6,
          },
          {
            points: [
              [0.5 * s, -0.1, -0.4],
              [0.5 * s, 0.82, -0.4],
              [0.5 * s, 0.82, 0.4],
            ],
            pale: 0.6,
          },
          {
            points: [
              [0, -0.74, 0.5],
              [0.68 * s, 0.06, 0.5],
              [0, -0.74, -0.5],
            ],
            pale: 0,
          },
          {
            points: [
              [0.68 * s, 0.06, 0.5],
              [0.68 * s, 0.06, -0.5],
              [0, -0.74, -0.5],
            ],
            pale: 0.1,
          },
        );
      facets.push(
        {
          points: [
            [-0.14, 0.82, 0.46],
            [0.18, 0.82, 0.46],
            [-0.14, 0.34, 0.46],
          ],
          pale: INK * 0.45,
        },
        {
          points: [
            [0.18, 0.82, 0.46],
            [0.18, 0.34, 0.46],
            [-0.14, 0.34, 0.46],
          ],
          pale: INK * 0.35,
        },
        ...strip([0.34, -0.3, 0], [0.34, -0.86, 0], 0.18, 0.3),
      );
      return facets;
    },
  },

  crown: {
    gait: "hop",
    mesh: (k) => {
      const facets: Facet[] = [];
      const turn = wave(k, 1.3) * 0.5;
      const at = (i: number, y: number, r: number): Vec3 => {
        const a = (i / 7) * Math.PI * 2 + turn;
        return [Math.cos(a) * r, y, Math.sin(a) * r * 0.8];
      };
      for (let i = 0; i < 7; i++)
        facets.push(
          { points: [at(i, 0.14, 0.72), at(i + 1, 0.14, 0.72), at(i, 0.6, 0.66)], pale: 0.1 },
          { points: [at(i + 1, 0.14, 0.72), at(i + 1, 0.6, 0.66), at(i, 0.6, 0.66)], pale: 0 },
          {
            points: [at(i, 0.14, 0.72), at(i + 0.5, -0.72, 0.9), at(i + 0.5, 0.14, 0.74)],
            pale: 0.35,
          },
          {
            points: [at(i + 0.5, 0.14, 0.74), at(i + 0.5, -0.72, 0.9), at(i + 1, 0.14, 0.72)],
            pale: 0.1,
          },
          ...move(dot(0, 0, 0, 0.09, 0.95), ([x, y, z]) => {
            const tip = at(i + 0.5, -0.76, 0.91);
            return [tip[0] + x, tip[1] + y, tip[2] + z + 0.02];
          }),
        );
      return facets;
    },
  },

  ball: {
    gait: "roll",
    mesh: () => {
      const levels: [number, number][] = [
        [-0.85, 0],
        [-0.62, 0.58],
        [0, 0.85],
        [0.62, 0.58],
        [0.85, 0],
      ];
      const at = (i: number, l: number): Vec3 => {
        const a = ((i + l / 2) / 6) * Math.PI * 2;
        return [Math.cos(a) * levels[l][1], levels[l][0], Math.sin(a) * levels[l][1]];
      };
      return Array.from({ length: 24 }, (_, n): Facet[] => {
        const i = n % 6;
        const l = Math.floor(n / 6);
        return [
          { points: [at(i, l), at(i + 1, l), at(i, l + 1)], pale: i % 2 ? 0.8 : 0 },
          { points: [at(i + 1, l), at(i + 1, l + 1), at(i, l + 1)], pale: i % 2 ? 0.7 : 0.08 },
        ];
      }).flat();
    },
  },

  heart: {
    gait: "rise",
    mesh: (k) => {
      const beat = 1 + Math.max(0, wave(k, 6)) ** 4 * 0.14;
      const half = dent(
        [0.38, -0.14, 0.34],
        [
          [0, -0.34, 0.14],
          [0.26, -0.7, 0],
          [0.62, -0.72, 0],
          [0.9, -0.36, 0],
          [0.78, 0.08, 0],
          [0, 0.88, 0.02],
          [0, 0.2, 0.2],
        ],
        (i) => (i === 1 ? 0.45 : i === 0 || i === 6 ? 0.16 : 0),
      );
      return move(pair(half, wave(k, 1.3) * 0.1), ([x, y, z]) => [x * beat, y * beat, z]);
    },
  },

  shirt: {
    gait: "fly",
    mesh: (k) => {
      const sleeve = move(
        dent(
          [0.72, -0.3, 0.06],
          flat(0, [0.4, -0.66], [1.05, -0.3], [0.9, 0.06], [0.44, -0.12]),
          (i) => (i === 1 ? 0.7 : 0.1),
        ),
        spin(wave(k, 5) * 0.3 - 0.1, 0.42, -0.4),
      );
      const body = dent(
        [0.22, 0.1, 0.1],
        flat(0, [0, -0.36], [0.16, -0.72], [0.44, -0.66], [0.46, 0.78], [0, 0.78]),
        (i) => (i === 0 ? 0.9 : i === 3 ? 0.2 : 0),
      );
      return [
        ...pair([...sleeve, ...body], 0.22 + wave(k, 2.5) * 0.12),
        ...[-0.1, 0.18, 0.46].flatMap((y) => dot(0, y, 0.06, 0.045, 0.95)),
      ];
    },
  },

  mill: {
    gait: "rise",
    mesh: (k) => {
      const facets: Facet[] = strip([0, 0, -0.08], [0.04, 1.1, -0.08], 0.07, INK * 0.6);
      for (let i = 0; i < 4; i++) {
        const blade: Facet[] = [
          {
            points: [
              [0, 0, 0.03],
              [0, -0.8, 0],
              [0.56, -0.56, 0.02],
            ],
            pale: 0,
          },
          {
            points: [
              [0, 0, 0.14],
              [0.56, -0.56, 0.02],
              [0.34, -0.1, 0.24],
            ],
            pale: 0.85,
          },
        ];
        facets.push(...move(blade, spin((i / 4) * Math.PI * 2 + k * 3.4)));
      }
      return move([...facets, ...dot(0, 0, 0.26, 0.09, 0.95)], ([x, y, z]) => [x, y - 0.2, z]);
    },
  },

  umbrella: {
    gait: "rise",
    mesh: (k) => {
      const turn = k * 0.7;
      const rim = (i: number): Vec3 => {
        const a = (i / 8) * Math.PI * 2 + turn;
        return [Math.cos(a) * 0.95, 0.02 + (i % 1 ? -0.1 : 0), Math.sin(a) * 0.95];
      };
      const facets: Facet[] = [
        ...strip([0, -0.7, 0], [0, 0.72, 0], 0.06, INK * 0.7),
        ...strip([0, 0.7, 0], [0.2, 0.84, 0], 0.07, INK * 0.7),
        ...strip([0.19, 0.86, 0], [0.28, 0.68, 0], 0.07, INK * 0.7),
      ];
      for (let i = 0; i < 8; i++)
        facets.push(
          { points: [[0, -0.74, 0], rim(i), rim(i + 0.5)], pale: i % 2 ? 0.75 : 0 },
          { points: [[0, -0.74, 0], rim(i + 0.5), rim(i + 1)], pale: i % 2 ? 0.6 : 0.1 },
        );
      return facets;
    },
  },
};

export const gaitOf = (motif: Motif): Gait => FIGURES[motif].gait;

export const figureMesh = (motif: Motif, seconds: number): Facet[] =>
  FIGURES[motif].mesh(seconds);

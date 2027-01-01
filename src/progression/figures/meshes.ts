import { craneMesh, type Vec3 } from "../../fx/crane";

export interface Facet {
  points: readonly [Vec3, Vec3, Vec3];
  /** 0 = main colour, 1 = the pale reverse of the paper. */
  pale: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixVec = (a: Vec3, b: Vec3, t: number): Vec3 => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

/** Height of the desk plane the flat sheet rests on (y points down). */
const DESK = 0.2;

/** Where the four points of the folded crane come from: the sheet's corners. */
const SHEET_CORNERS: readonly Vec3[] = [
  [1, DESK, 0],
  [0, DESK, 1],
  [-1, DESK, 0],
  [0, DESK, -1],
];

/**
 * The crane growing out of a square sheet. At 0 only the sheet is there; while
 * it folds, its edges draw in and its corners become beak, wings and tail.
 */
export function companionMesh(fold: number, flap: number): Facet[] {
  const crane = craneMesh(flap);
  const wingTip = (side: 1 | -1): Vec3 => {
    const tip = crane
      .flat()
      .reduce((best, v) => (v[2] * side > best[2] * side ? v : best), crane[0][0]);
    return tip;
  };
  const targets: Vec3[] = [[1.08, -0.4, 0], wingTip(1), [-1.02, -0.44, 0], wingTip(-1)];
  const heart: Vec3 = [0, 0.08, 0];
  const facets: Facet[] = [];

  if (fold > 0) {
    for (const triangle of crane) {
      facets.push({
        points: triangle.map((v) =>
          mixVec([v[0] * 0.9, DESK - 0.01, v[2]], v, fold),
        ) as unknown as Facet["points"],
        pale: 0,
      });
    }
  }
  if (fold < 1) {
    const middle: Vec3 = mixVec([0, DESK, 0], heart, fold);
    const corners = SHEET_CORNERS.map((corner, i) => mixVec(corner, targets[i], fold));
    SHEET_CORNERS.forEach((corner, i) => {
      const next = SHEET_CORNERS[(i + 1) % 4];
      const edge = mixVec(
        [(corner[0] + next[0]) / 2, DESK, (corner[2] + next[2]) / 2],
        heart,
        Math.min(1, fold * 1.15),
      );
      facets.push(
        { points: [middle, corners[i], edge], pale: 0.9 - 0.8 * fold },
        { points: [middle, edge, corners[(i + 1) % 4]], pale: 0.7 - 0.6 * fold },
      );
    });
  }
  return facets;
}

type FoxFacet = readonly [pale: number, a: Vec3, b: Vec3, c: Vec3];

const FOX: readonly FoxFacet[] = [
  // Tail, behind the body, with its pale tip.
  [0, [0.1, 0.95, -0.3], [0.98, 0.62, -0.2], [0.5, 0.45, -0.3]],
  [0, [0.98, 0.62, -0.2], [0.9, 0.05, -0.12], [0.5, 0.45, -0.3]],
  [1, [0.9, 0.05, -0.12], [0.76, -0.38, -0.2], [0.63, 0.26, -0.24]],
  // Body.
  [0, [-0.14, -0.4, -0.12], [-0.6, 0.95, -0.02], [-0.16, 0.95, 0.2]],
  [1, [-0.14, -0.4, -0.1], [-0.16, 0.95, 0.2], [0.02, 0.95, 0.18]],
  [0, [-0.14, -0.4, -0.12], [0.02, 0.95, 0.18], [0.42, 0.95, -0.12]],
  // Ears.
  [0, [-0.58, -1.05, 0], [-0.66, -0.5, 0.02], [-0.26, -0.7, 0.14]],
  [0, [0.3, -1.05, 0], [0.38, -0.5, 0.02], [-0.02, -0.7, 0.14]],
  // Face: pale cheeks around a coloured blaze that ends in the snout.
  [1, [-0.66, -0.5, 0.02], [-0.26, -0.7, 0.14], [-0.14, -0.06, 0.46]],
  [0, [-0.26, -0.7, 0.14], [-0.14, -0.64, 0.24], [-0.14, -0.06, 0.46]],
  [0, [-0.14, -0.64, 0.24], [-0.02, -0.7, 0.14], [-0.14, -0.06, 0.46]],
  [1, [-0.02, -0.7, 0.14], [0.38, -0.5, 0.02], [-0.14, -0.06, 0.46]],
];

/** The same facets curled up: chin on the desk, the tail around the nose. */
const FOX_ASLEEP: readonly (readonly [Vec3, Vec3, Vec3])[] = [
  // Tail, now in front.
  [
    [0.36, 0.56, 0.55],
    [0.98, 0.5, 0.5],
    [0.94, 0.97, 0.5],
  ],
  [
    [0.94, 0.97, 0.5],
    [0.08, 0.97, 0.55],
    [0.36, 0.56, 0.55],
  ],
  [
    [0.36, 0.56, 0.55],
    [0.08, 0.97, 0.55],
    [-0.36, 0.86, 0.6],
  ],
  // Body, a low mound.
  [
    [0.3, 0.2, -0.12],
    [-0.5, 0.95, -0.02],
    [0.1, 0.95, 0.1],
  ],
  [
    [0.3, 0.2, -0.1],
    [0.1, 0.95, 0.1],
    [0.2, 0.95, 0.08],
  ],
  [
    [0.3, 0.2, -0.12],
    [0.2, 0.95, 0.08],
    [0.98, 0.95, -0.12],
  ],
  // Ears.
  [
    [-0.74, -0.24, 0],
    [-0.8, 0.28, 0.02],
    [-0.4, 0.07, 0.14],
  ],
  [
    [0.14, -0.24, 0],
    [0.24, 0.28, 0.02],
    [-0.16, 0.07, 0.14],
  ],
  // Face.
  [
    [-0.8, 0.28, 0.02],
    [-0.4, 0.07, 0.14],
    [-0.28, 0.84, 0.46],
  ],
  [
    [-0.4, 0.07, 0.14],
    [-0.28, 0.13, 0.24],
    [-0.28, 0.84, 0.46],
  ],
  [
    [-0.28, 0.13, 0.24],
    [-0.16, 0.07, 0.14],
    [-0.28, 0.84, 0.46],
  ],
  [
    [-0.16, 0.07, 0.14],
    [0.24, 0.28, 0.02],
    [-0.28, 0.84, 0.46],
  ],
];

const TAIL_FACETS = 3;

/** The fox sitting up (0) and curled up asleep (1). The tail comes round last. */
export function foxMesh(sleep: number): Facet[] {
  return FOX.map(([pale, ...awake], facet) => ({
    points: awake.map((v, i) =>
      mixVec(v, FOX_ASLEEP[facet][i], facet < TAIL_FACETS ? Math.max(0, sleep * 4 - 3) : sleep),
    ) as unknown as Facet["points"],
    pale,
  }));
}

type OwlFacet = readonly [pale: number, a: Vec3, b: Vec3, c: Vec3];

/** One half of the owl; the other is its mirror image. */
const OWL_HALF: readonly OwlFacet[] = [
  // Tail feathers under the perch line.
  [0, [0, 0.55, -0.25], [-0.24, 1, -0.2], [0, 0.95, -0.2]],
  // Flank and folded wing.
  [0, [-0.44, -0.16, -0.1], [-0.68, 0.34, -0.05], [-0.2, 0.9, 0.05]],
  [0.25, [-0.44, -0.16, 0], [-0.2, 0.9, 0.05], [-0.3, 0.1, 0.2]],
  // Breast.
  [1, [0, -0.08, 0.22], [-0.3, 0.1, 0.18], [-0.2, 0.9, 0.05]],
  [0.85, [0, -0.08, 0.22], [-0.2, 0.9, 0.05], [0, 0.95, 0.12]],
  // Head: crown, ear and cheek around a pale heart of a face.
  [0, [0, -0.72, 0.12], [-0.5, -0.94, 0], [-0.58, -0.42, 0]],
  [1, [0, -0.72, 0.14], [-0.58, -0.42, 0.06], [-0.02, -0.06, 0.34]],
  [0.3, [-0.58, -0.42, 0], [-0.44, -0.08, 0], [-0.02, -0.04, 0.3]],
  // Beak.
  [0.45, [0, -0.34, 0.5], [-0.07, -0.26, 0.38], [0, -0.12, 0.44]],
];

/** From here upwards the facets belong to the head, which sinks in sleep. */
const OWL_HEAD_FROM = 5;

export function owlMesh(sleep: number): Facet[] {
  const settle = (v: Vec3, facet: number): Vec3 =>
    facet >= OWL_HEAD_FROM
      ? [v[0] * (1 + sleep * 0.06), v[1] + sleep * 0.16, v[2] + sleep * 0.08]
      : [v[0] * (1 + sleep * 0.1), v[1] > 0.5 ? v[1] : v[1] + sleep * 0.1, v[2]];
  return OWL_HALF.flatMap(([pale, ...corners], facet) => {
    const half = corners.map((v) => settle(v, facet));
    return [
      { points: half as unknown as Facet["points"], pale },
      {
        points: half.map(([x, y, z]) => [-x, y, z]) as unknown as Facet["points"],
        pale: pale * 0.92,
      },
    ];
  });
}

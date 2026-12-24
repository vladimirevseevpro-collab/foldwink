/**
 * A folded crane as a tiny real 3D model: a couple of dozen triangles, rotated,
 * lit per facet and painted back to front on a 2D canvas.
 */

export type Vec3 = readonly [number, number, number];
export type Triangle = readonly [Vec3, Vec3, Vec3];

/** x = forward, y = down, z = towards the viewer. */
export function craneMesh(flap: number): Triangle[] {
  const nose: Vec3 = [0.36, 0, 0];
  const rump: Vec3 = [-0.3, 0, 0];
  const belly: Vec3 = [0.02, 0.34, 0];
  const ridge: Vec3 = [0.02, -0.12, 0];
  const beak: Vec3 = [1.08, -0.4, 0];
  const crown: Vec3 = [0.84, -0.62, 0];
  const tailTip: Vec3 = [-1.02, -0.44, 0];
  const mesh: Triangle[] = [];
  const lift = flap * 0.95 + 0.2;
  for (const s of [1, -1]) {
    const side: Vec3 = [0.02, 0.04, 0.17 * s];
    const neck: Vec3 = [0.2, 0.12, 0.08 * s];
    const cheek: Vec3 = [0.74, -0.44, 0.05 * s];
    const tail: Vec3 = [-0.18, 0.12, 0.08 * s];
    const front: Vec3 = [0.27, 0, 0.09 * s];
    const back: Vec3 = [-0.25, 0, 0.09 * s];
    // The outer half of the wing trails the inner one, so it bends as it beats.
    const elbow: Vec3 = [0.03, -Math.sin(lift) * 0.5 - 0.05, (0.1 + Math.cos(lift) * 0.5) * s];
    const tipAngle = lift * 1.35;
    const tip: Vec3 = [
      -0.12,
      elbow[1] - Math.sin(tipAngle) * 0.62,
      elbow[2] + Math.cos(tipAngle) * 0.62 * s,
    ];
    mesh.push(
      [nose, ridge, side],
      [rump, ridge, side],
      [nose, belly, side],
      [rump, belly, side],
      [neck, crown, nose],
      [neck, cheek, crown],
      [crown, beak, cheek],
      [tail, tailTip, rump],
      [tail, tailTip, belly],
      [front, elbow, back],
      [front, tip, elbow],
      [elbow, tip, back],
    );
  }
  return mesh;
}

/** Rotates by yaw (around the vertical), then pitch, then roll. */
export function rotate([x, y, z]: Vec3, yaw: number, pitch: number, roll: number): Vec3 {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
  const x2 = x1 * Math.cos(pitch) - y * Math.sin(pitch);
  const y2 = x1 * Math.sin(pitch) + y * Math.cos(pitch);
  return [
    x2,
    y2 * Math.cos(roll) - z1 * Math.sin(roll),
    y2 * Math.sin(roll) + z1 * Math.cos(roll),
  ];
}

const LIGHT: Vec3 = [-0.42, -0.72, 0.55];

/** Paper lets light through, so both faces are lit: 0 (edge-on) to 1. */
export function facetLight([a, b, c]: Triangle): number {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(n[0], n[1], n[2]) || 1;
  // Turn the normal to the viewer; faces lit from behind keep a soft glow.
  const facing = n[2] < 0 ? -1 : 1;
  const dot = ((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * facing) / length;
  return dot >= 0 ? dot : -dot * 0.45;
}

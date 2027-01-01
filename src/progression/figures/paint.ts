import { facetLight, rotate, type Triangle } from "../../fx/crane";
import type { Facet } from "./meshes";

type Rgb = readonly [number, number, number];

export function hexToRgb(hex: string, fallback: Rgb): Rgb {
  const match = /^#([0-9a-f]{6})$/iu.exec(hex.trim());
  if (!match) return fallback;
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const toward = (from: Rgb, to: Rgb, t: number): Rgb => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
];

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [18, 12, 9];
export const PALE_PAPER: Rgb = [247, 236, 215];

export interface PaintOptions {
  color: Rgb;
  yaw: number;
  tilt: number;
  /** 0 = lit paper, 1 = a dark silhouette. */
  shadow?: number;
  /** Light from inside the figure, 0 to 1. */
  glow?: number;
  /** Alternates a second tint over the facets, as if painted. */
  pattern?: boolean;
}

/** Paints facets back to front around the current origin; one unit is one unit. */
export function paintFigure(
  ctx: CanvasRenderingContext2D,
  facets: readonly Facet[],
  { color, yaw, tilt, shadow = 0, glow = 0, pattern = false }: PaintOptions,
): void {
  const placed = facets
    .map((facet, index) => {
      const points = facet.points.map((v) => rotate(v, yaw, 0, tilt)) as unknown as Triangle;
      return { points, facet, index, z: points[0][2] + points[1][2] + points[2][2] };
    })
    .sort((a, b) => a.z - b.z);
  for (const { points, facet, index } of placed) {
    let base =
      facet.pale < 0
        ? toward(color, BLACK, -facet.pale)
        : toward(color, PALE_PAPER, facet.pale);
    if (pattern && index % 3 === 1) base = toward(base, PALE_PAPER, 0.6);
    const light = facetLight(points) * 0.95 - 0.26 + glow * 0.45;
    let fill = light > 0 ? toward(base, WHITE, light) : toward(base, BLACK, -light);
    if (shadow > 0) fill = toward(fill, BLACK, shadow * 0.82);
    const css = `rgb(${fill.map((c) => Math.round(c)).join(",")})`;
    ctx.beginPath();
    points.forEach(([x, y, z], i) => {
      const depth = 6 / (6 - z);
      if (i === 0) ctx.moveTo(x * depth, y * depth);
      else ctx.lineTo(x * depth, y * depth);
    });
    ctx.closePath();
    ctx.fillStyle = css;
    ctx.fill();
    ctx.strokeStyle = css;
    ctx.lineWidth = 0.015;
    ctx.stroke();
  }
}

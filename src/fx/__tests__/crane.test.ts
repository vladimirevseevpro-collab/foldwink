import { describe, expect, it } from "vitest";
import { craneMesh, facetLight, rotate } from "../crane";
import { parseHex } from "../deskLight";

describe("paper crane model", () => {
  it("is mirror-symmetric and raises both wing tips on the upstroke", () => {
    const heights = (flap: number) => craneMesh(flap).map(([, tip]) => tip[1]);
    const mesh = craneMesh(0.5);
    const half = mesh.length / 2;
    for (let i = 0; i < half; i += 1) {
      mesh[i].forEach(([x, y, z], k) => {
        const [mx, my, mz] = mesh[i + half][k];
        expect([mx, my, Math.abs(mz)]).toEqual([x, y, Math.abs(z)]);
      });
    }
    // y points down, so a raised wing has a smaller minimum.
    expect(Math.min(...heights(1))).toBeLessThan(Math.min(...heights(-1)));
  });

  it("rotates without changing lengths", () => {
    const [x, y, z] = rotate([0.3, -0.5, 0.7], 1.1, -0.4, 2.3);
    expect(Math.hypot(x, y, z)).toBeCloseTo(Math.hypot(0.3, -0.5, 0.7));
  });

  it("keeps facet light in range, degenerate triangles included", () => {
    for (const facet of [
      ...craneMesh(0),
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ] as const,
    ]) {
      const light = facetLight(facet);
      expect(light).toBeGreaterThanOrEqual(0);
      expect(light).toBeLessThanOrEqual(1.001);
    }
  });

  it("parses ripple colours", () => {
    expect(parseHex("#ff0080")).toEqual([1, 0, 128 / 255]);
  });
});

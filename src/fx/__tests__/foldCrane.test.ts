import { describe, expect, it } from "vitest";
import { FOLD_TIMELINE, sheetMesh, smooth } from "../foldCrane";

const extent = (first: number, second: number, axis: 0 | 1) =>
  Math.max(...sheetMesh(first, second).flatMap((t) => t.map((v) => v[axis]))) -
  Math.min(...sheetMesh(first, second).flatMap((t) => t.map((v) => v[axis])));

describe("fold into a crane", () => {
  it("halves the sheet with each fold and keeps paper edges the same length", () => {
    expect(extent(0, 0, 1)).toBeCloseTo(2);
    expect(extent(1, 0, 1)).toBeCloseTo(1, 1);
    expect(extent(1, 0, 0)).toBeCloseTo(2);
    expect(extent(1, 1, 0)).toBeCloseTo(1, 1);
    for (const triangle of sheetMesh(0.4, 0.7)) {
      expect(Math.hypot(...triangle[0])).toBeCloseTo(1);
      expect(Math.hypot(...triangle[1])).toBeCloseTo(1);
    }
  });

  it("runs its stages in order and eases between fixed ends", () => {
    const marks = Object.values(FOLD_TIMELINE);
    expect([...marks].sort((a, b) => a - b)).toEqual(marks);
    expect([smooth(10, 20, 0), smooth(10, 20, 15), smooth(10, 20, 99)]).toEqual([0, 0.5, 1]);
  });
});

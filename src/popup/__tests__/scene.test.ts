import { describe, expect, it } from "vitest";
import { bookAt } from "../scene";
import { dot } from "../vec";

describe("pop-up book", () => {
  it("lies closed with both pages together and opens flat", () => {
    const closed = bookAt(0);
    const open = bookAt(1);
    expect(dot(closed.left.along, closed.right.along)).toBeGreaterThan(0.99);
    expect(dot(open.left.along, open.right.along)).toBeCloseTo(-1);
    expect(open.left.normal[1]).toBeCloseTo(1);
    expect(open.right.normal[1]).toBeCloseTo(1);
  });

  it("keeps the left board on the desk while the right one turns", () => {
    for (const open of [0, 0.3, 0.7, 1]) expect(bookAt(open).left.along[1]).toBeCloseTo(0);
  });
});

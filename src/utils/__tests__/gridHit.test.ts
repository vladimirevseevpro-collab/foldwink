/**
 * Object Name : gridHit.test
 * Description : Tests for finding the card cell under a tap
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * A tap on a card's rim or in the gap beside it must still find that card.
 */
import { describe, expect, it } from "vitest";
import { cellAt } from "../gridHit";

const cells = [0, 1, 2, 3].map((i) => ({
  left: (i % 2) * 108,
  top: Math.floor(i / 2) * 72,
  width: 100,
  height: 64,
}));

describe("cellAt", () => {
  it("finds the card under the middle and under the very edge", () => {
    expect(cellAt(cells, 50, 30, 5)).toBe(0);
    expect(cellAt(cells, 100, 64, 5)).toBe(0);
    expect(cellAt(cells, 108, 72, 5)).toBe(3);
  });

  it("gives the gap to the nearer card", () => {
    expect(cellAt(cells, 102, 30, 5)).toBe(0);
    expect(cellAt(cells, 107, 30, 5)).toBe(1);
  });

  it("finds nothing away from the cards", () => {
    expect(cellAt(cells, 220, 30, 5)).toBe(-1);
    expect(cellAt(cells, 50, -20, 5)).toBe(-1);
  });
});

/**
 * Object Name : flight.test
 * Description : Checks the timing and paths of the paper crane
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 02.01.2027
 * Purpose:
 * A flight must start and end where the figure stands and never jump between
 * two pictures, otherwise the crane would pop instead of fly.
 */
import { describe, expect, it } from "vitest";
import {
  BOARD,
  boardFlight,
  bookFrame,
  bookRound,
  FLOCK_S,
  flockAt,
  flyIn,
  foldingAt,
  ROUND,
  spring,
  wobble,
} from "../flight";

const length = (v: readonly number[]) => Math.hypot(...v);
const STEP = 1 / 60;

describe("paper flights", () => {
  it("folds crease by crease and is finished before the crane leaps", () => {
    expect(foldingAt(BOARD.gather)).toBe(0);
    expect(foldingAt(BOARD.folded)).toBe(1);
    expect(BOARD.folded).toBeLessThan(BOARD.leap);
    for (let t = 0; t < 2; t += STEP)
      expect(foldingAt(t + STEP)).toBeGreaterThanOrEqual(foldingAt(t));
  });

  it("leaves the board from its row and is off the screen at the end", () => {
    for (const side of [1, -1]) {
      const start = boardFlight(BOARD.leap, side, 390, 844);
      expect([start.x, start.y]).toEqual([0, 0].map((v) => expect.closeTo(v, 5)));
      const end = boardFlight(BOARD.end - 0.001, side, 390, 844);
      expect(Math.abs(end.x)).toBeGreaterThan(270);
      expect(end.fade).toBeLessThan(0.01);
    }
  });

  it("moves without jumps and keeps its directions whole", () => {
    for (let t = BOARD.leap; t < BOARD.end - STEP; t += STEP) {
      const a = boardFlight(t, 1, 390, 844);
      const b = boardFlight(t + STEP, 1, 390, 844);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(30);
      expect(length(a.forward)).toBeCloseTo(1);
    }
  });

  it("circles the book and comes back to the same spot", () => {
    expect(bookRound(-0.1)).toBeNull();
    expect(bookRound(ROUND)).toBeNull();
    expect(length(bookRound(0)!.offset)).toBeLessThan(0.01);
    expect(length(bookRound(ROUND - 0.01)!.offset)).toBeLessThan(0.02);
    expect(bookRound(ROUND / 2)!.offset[1]).toBeGreaterThan(0.3);
  });

  it("comes home to its page", () => {
    expect(length(flyIn(0)!.offset)).toBeGreaterThan(1.5);
    expect(length(flyIn(1.49)!.offset)).toBeLessThan(0.02);
    expect(flyIn(1.6)).toBeNull();
  });

  it("empties the sky after the flock", () => {
    expect(flockAt(0, 8, 0.92)).toHaveLength(0);
    expect(flockAt(1.8, 8, 0.92).length).toBeGreaterThan(5);
    expect(flockAt(FLOCK_S, 8, 0.92)).toHaveLength(0);
    expect(flockAt(FLOCK_S, 12, 3.2)).toHaveLength(0);
  });

  it("springs settle", () => {
    expect([spring(0), wobble(0, 1)]).toEqual([0, 0]);
    expect(spring(3)).toBeCloseTo(1, 3);
    expect(wobble(4, 1)).toBeCloseTo(0, 3);
  });

  it("keeps the book as large when the sky above it grows", () => {
    const plain = bookFrame(384, 246, 0.86);
    const sky = bookFrame(384, 336, 0.86, 90 / 336);
    expect(sky.unit).toBeCloseTo(plain.unit);
    expect(sky.y).toBeCloseTo(plain.y + 90);
  });
});

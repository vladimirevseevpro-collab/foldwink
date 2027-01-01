import { describe, expect, it } from "vitest";
import { composeTune, homeward, PARTS, PHRASE_STEPS, TUNE_STEPS } from "./melody";

describe("the tune of a puzzle", () => {
  const seeds = Array.from({ length: 200 }, (_, i) => `puzzle-${i}`);

  it("is the same every time and different between puzzles", () => {
    expect(composeTune("puzzle-1")).toEqual(composeTune("puzzle-1"));
    const openings = new Set(seeds.map((seed) => composeTune(seed).opening.join()));
    expect(openings.size).toBeGreaterThan(20);
  });

  it("stays in one scale and a comfortable range", () => {
    for (const seed of seeds)
      for (const { midi, step, length } of composeTune(seed).notes) {
        expect([0, 2, 4, 7, 9]).toContain(midi % 12);
        expect(midi).toBeGreaterThanOrEqual(36);
        expect(midi).toBeLessThanOrEqual(96);
        expect(step).toBeLessThanOrEqual(TUNE_STEPS + 1);
        expect(length).toBeGreaterThan(0);
      }
  });

  it("gives every instrument something to say in the first phrase", () => {
    for (const seed of seeds) {
      const { notes, opening } = composeTune(seed);
      for (const part of PARTS)
        expect(notes.some((n) => n.part === part && n.step < PHRASE_STEPS)).toBe(true);
      expect(opening).toHaveLength(4);
    }
  });

  it("cuts a short film version that starts at once and has every instrument", () => {
    for (const seed of ["a", "en-0001", "ru-0420"]) {
      const { notes } = homeward(composeTune(seed));
      expect(Math.min(...notes.map((note) => note.step))).toBe(0);
      expect(Math.max(...notes.map((note) => note.step))).toBeLessThan(TUNE_STEPS / 2 + 2);
      expect(new Set(notes.map((note) => note.part)).size).toBe(4);
    }
  });
});

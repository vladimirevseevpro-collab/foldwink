import { describe, expect, it } from "vitest";
import type { ActiveGame } from "../../types/game";
import type { Puzzle } from "../../types/puzzle";
import { helpUsed, warmPartner, abilityAllowed } from "../warmth";

const puzzle = {
  id: "p",
  title: "P",
  difficulty: "medium",
  groups: [1, 2, 3, 4].map((g) => ({
    id: `g${g}`,
    label: `G${g}`,
    items: [1, 2, 3, 4].map((i) => `${g}${i}`),
  })),
} as unknown as Puzzle;
const game = { mode: "standard", context: "practice", winkedGroupId: null } as ActiveGame;

describe("warmth", () => {
  it("warms a word of the same group, preferring one that is not selected", () => {
    expect(warmPartner(puzzle, [], [], "11")).toBe("12");
    expect(warmPartner(puzzle, [], ["11", "12"], "11")).toBe("13");
    expect(warmPartner(puzzle, [], ["12", "13", "14"], "11")).toBe("12");
    expect(warmPartner(puzzle, ["g1"], [], "11")).toBeNull();
    expect(warmPartner(puzzle, [], [], "unknown")).toBeNull();
  });

  it("stays out of easy and hard puzzles and of games that must be equal", () => {
    expect(abilityAllowed(game, puzzle)).toBe(true);
    expect(abilityAllowed(game, { ...puzzle, difficulty: "easy" })).toBe(false);
    expect(abilityAllowed(game, { ...puzzle, difficulty: "hard" })).toBe(false);
    expect(abilityAllowed({ ...game, mode: "daily", context: "daily" }, puzzle)).toBe(false);
    expect(abilityAllowed({ ...game, context: "duel" }, puzzle)).toBe(false);
    expect(abilityAllowed({ ...game, context: "mastery" }, puzzle)).toBe(false);
  });

  it("counts either ability as the one move of the game", () => {
    expect(helpUsed(game)).toBe(false);
    expect(helpUsed({ ...game, winkedGroupId: "g1" })).toBe(true);
    expect(helpUsed({ ...game, warmth: { from: "11", to: "12" } })).toBe(true);
  });
});

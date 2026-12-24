import { describe, expect, it } from "vitest";
import { strings } from "../../../i18n/strings";
import { FIRST_BOARD_ORDER, nextNudge, sameGroup, SUBMIT_NUDGE } from "../firstBoard";

const fruit = { label: "Fruit", items: ["a", "b", "c", "d"] } as const;
const sky = { label: "Sky", items: ["w", "x", "y", "z"] } as const;
const both = [fruit, sky];

describe("first board", () => {
  it("accepts only four cards of one group, in any order", () => {
    expect(sameGroup(both, ["d", "b", "a", "c"])).toBe(fruit);
    expect(sameGroup(both, ["a", "b", "c", "x"])).toBeNull();
    expect(sameGroup(both, ["a", "b", "c"])).toBeNull();
  });

  it("follows the group the player is after", () => {
    expect(nextNudge(both, [], false)).toBe("a");
    expect(nextNudge(both, ["x", "z", "a"], false)).toBe("w");
    expect(nextNudge([], [], false)).toBeNull();
  });

  it("lights Submit at four, then the odd card after a miss", () => {
    expect(nextNudge(both, ["a", "b", "c", "x"], false)).toBe(SUBMIT_NUDGE);
    expect(nextNudge(both, ["a", "b", "c", "x"], true)).toBe("x");
  });

  it("has eight different words in every language and deals each once", () => {
    expect([...FIRST_BOARD_ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const { onboarding } of Object.values(strings)) {
      expect(onboarding.demoGroups.map((g) => g.items.length)).toEqual([4, 4]);
      expect(new Set(onboarding.demoGroups.flatMap((g) => g.items)).size).toBe(8);
    }
  });
});

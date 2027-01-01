import { describe, expect, it } from "vitest";
import { COMPANION_FORMS, companionForm, craneFold, foldsAround } from "../companion";
import { companionMesh, foxMesh } from "../figures/meshes";

describe("companion crane", () => {
  it("changes form exactly at each threshold", () => {
    for (const [index, form] of COMPANION_FORMS.entries()) {
      expect(companionForm(form.threshold).id).toBe(form.id);
      if (index > 0) {
        expect(companionForm(form.threshold - 1).id).toBe(COMPANION_FORMS[index - 1].id);
      }
    }
  });

  it("starts flat, folds visibly after one game and is a crane at 1000", () => {
    expect(craneFold(0)).toBe(0);
    expect(craneFold(100)).toBeGreaterThan(0.15);
    expect(craneFold(1_000)).toBe(1);
    expect(craneFold(20_000)).toBe(1);
  });

  it("reports the same change before and after the reward is stored", () => {
    const receipt = { awarded: true, rewardKey: "k", xpGained: 100 };
    const pending = foldsAround({ xp: 300, consumedRewardKeys: [] }, receipt);
    const stored = foldsAround({ xp: 400, consumedRewardKeys: ["k"] }, receipt);
    expect(pending).toEqual({ before: 300, after: 400 });
    expect(stored).toEqual(pending);
    expect(foldsAround({ xp: 400 }, { ...receipt, awarded: false, xpGained: 0 })).toEqual({
      before: 400,
      after: 400,
    });
  });

  it("builds finite geometry at every stage of folding", () => {
    for (const t of [0, 0.3, 1]) {
      const numbers = [...companionMesh(t, 0.4), ...foxMesh(t)].flatMap((facet) =>
        facet.points.flat(),
      );
      expect(numbers.every(Number.isFinite)).toBe(true);
    }
  });
});

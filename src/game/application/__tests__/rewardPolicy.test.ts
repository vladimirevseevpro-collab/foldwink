import { describe, expect, it } from "vitest";
import {
  evaluateRewardPolicy,
  getRewardReceiptId,
  getUniqueSolveRewardKey,
  WIN_FOLDS,
  type RewardPolicyInput,
} from "../rewardPolicy";

const baseInput: RewardPolicyInput = {
  language: "en",
  lineageId: "official-001",
  context: "practice",
  result: "win",
  currentXp: 0,
  currentLevel: 1,
  consumedRewardKeys: [],
  run: { difficulty: "easy", mistakesUsed: 0, groupsFound: 4, unaided: false },
};
const CLEAN_EASY = WIN_FOLDS.easy[0];

describe("reward policy v2", () => {
  it("pays a win once with a deterministic immutable receipt", () => {
    const decision = evaluateRewardPolicy(baseInput);
    const rewardKey = "unique-solve:en:official-001";

    expect(decision.receipt).toEqual({
      schemaVersion: 2,
      receiptId: "reward-receipt:v2:unique-solve:en:official-001",
      rewardKey,
      awarded: true,
      xpGained: CLEAN_EASY,
      prevLevel: 1,
      newLevel: 2,
      reason: "awarded",
    });
    expect(decision.updatedProfile).toEqual({ xp: 100, level: 2 });
    expect(decision.consumedRewardKeys).toEqual([rewardKey]);
    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(decision.receipt)).toBe(true);
    expect(Object.isFrozen(decision.consumedRewardKeys)).toBe(true);
  });

  it("scales a win by difficulty and mistakes, and rewards unused help", () => {
    const folds = (run: Partial<RewardPolicyInput["run"]>) =>
      evaluateRewardPolicy({ ...baseInput, run: { ...baseInput.run, ...run } }).receipt
        .xpGained;

    expect(folds({ mistakesUsed: 3 })).toBe(40);
    expect(folds({ difficulty: "medium", mistakesUsed: 1 })).toBe(110);
    expect(folds({ difficulty: "medium", unaided: true })).toBe(170);
    expect(folds({ difficulty: "hard" })).toBe(250);
  });

  it("pays nothing and consumes nothing for an abandoned game", () => {
    const decision = evaluateRewardPolicy({ ...baseInput, result: "abandoned" });

    expect(decision.receipt).toMatchObject({
      awarded: false,
      xpGained: 0,
      reason: "abandoned",
    });
    expect(decision.consumedRewardKeys).toEqual([]);
  });

  it("blocks the same official lineage after its reward key was consumed (TEST-03)", () => {
    const first = evaluateRewardPolicy(baseInput);
    const replay = evaluateRewardPolicy({
      ...baseInput,
      context: "zen",
      currentXp: first.updatedProfile.xp,
      currentLevel: first.updatedProfile.level,
      consumedRewardKeys: first.consumedRewardKeys,
    });

    expect(replay.receipt).toMatchObject({
      awarded: false,
      xpGained: 0,
      reason: "already-consumed",
      rewardKey: first.receipt.rewardKey,
      receiptId: first.receipt.receiptId,
    });
    expect(replay.updatedProfile).toEqual(first.updatedProfile);
    expect(replay.consumedRewardKeys).toEqual(first.consumedRewardKeys);
  });

  it("pays found groups once after a loss and caps the later win (TEST-05)", () => {
    const run = { ...baseInput.run, mistakesUsed: 4, groupsFound: 2 };
    const loss = evaluateRewardPolicy({ ...baseInput, context: "daily", result: "loss", run });
    const carry = {
      ...baseInput,
      currentXp: loss.updatedProfile.xp,
      consumedRewardKeys: loss.consumedRewardKeys,
    };
    const secondLoss = evaluateRewardPolicy({ ...carry, result: "loss", run });
    const laterWin = evaluateRewardPolicy({ ...carry, priorEffort: loss.receipt.xpGained });

    expect(loss.receipt).toMatchObject({
      awarded: true,
      xpGained: 20,
      rewardKey: "attempt-effort:en:official-001",
    });
    expect(secondLoss.receipt).toMatchObject({ awarded: false, xpGained: 0 });
    expect(laterWin.receipt).toMatchObject({ awarded: true, xpGained: 20 });
    expect(laterWin.updatedProfile.xp).toBe(WIN_FOLDS.easy[3]);
  });

  it("pays nothing for losing a puzzle that is already solved", () => {
    const win = evaluateRewardPolicy(baseInput);
    const loss = evaluateRewardPolicy({
      ...baseInput,
      result: "loss",
      consumedRewardKeys: win.consumedRewardKeys,
    });
    expect(loss.receipt).toMatchObject({ awarded: false, reason: "already-consumed" });
  });

  it("allows all official eligible contexts, including base-only mastery", () => {
    for (const context of [
      "daily",
      "practice",
      "onboarding",
      "zen",
      "archive",
      "mastery",
    ] as const) {
      const decision = evaluateRewardPolicy({ ...baseInput, context });
      expect(decision.receipt).toMatchObject({ awarded: true, xpGained: CLEAN_EASY });
    }
  });

  it("rejects duel, custom, palimpsest, and unofficial lineages", () => {
    for (const context of ["duel", "custom", "palimpsest"] as const) {
      const decision = evaluateRewardPolicy({ ...baseInput, context });
      expect(decision.receipt).toMatchObject({
        awarded: false,
        xpGained: 0,
        reason: "ineligible-context",
      });
    }

    expect(
      evaluateRewardPolicy({ ...baseInput, officialLineage: false }).receipt,
    ).toMatchObject({
      awarded: false,
      xpGained: 0,
      reason: "unofficial-lineage",
    });
  });

  it("uses stable language-and-lineage identities and never lowers an existing level", () => {
    expect(getUniqueSolveRewardKey("de", "same-lineage")).toBe("unique-solve:de:same-lineage");
    expect(getRewardReceiptId("unique-solve:de:same-lineage")).toBe(
      "reward-receipt:v2:unique-solve:de:same-lineage",
    );

    const decision = evaluateRewardPolicy({ ...baseInput, currentXp: 0, currentLevel: 4 });
    expect(decision.receipt).toMatchObject({ prevLevel: 4, newLevel: 4 });
    expect(decision.updatedProfile).toEqual({ xp: CLEAN_EASY, level: 4 });
  });
});

import { describe, expect, it } from "vitest";
import { INITIAL_PROFILE } from "../archivistProfile";
import { bossApproach, FOX_BOSS, grantBossReward, isBossDefeated, OWL_BOSS } from "../bosses";

describe("bosses", () => {
  it("brings the fox closer with every solved puzzle and stops on the desk", () => {
    expect(bossApproach(0, FOX_BOSS)).toBe(0);
    expect(bossApproach(2, FOX_BOSS)).toBeCloseTo(0.4);
    expect(bossApproach(5, FOX_BOSS)).toBe(1);
    expect(bossApproach(50, FOX_BOSS)).toBe(1);
  });

  it("lets the owl come from the sixth to the twelfth puzzle", () => {
    expect(bossApproach(5, OWL_BOSS)).toBe(0);
    expect(bossApproach(6, OWL_BOSS)).toBeGreaterThan(0);
    expect(bossApproach(11, OWL_BOSS)).toBeLessThan(1);
    expect(bossApproach(12, OWL_BOSS)).toBe(1);
  });

  it("pays the first victory only, with a receipt that matches the total", () => {
    const beaten = grantBossReward({ ...INITIAL_PROFILE, xp: 420 }, FOX_BOSS);

    expect(isBossDefeated(beaten, FOX_BOSS)).toBe(true);
    expect(beaten.xp).toBe(720);
    expect(beaten.rewardReceipts?.["boss:fox"]?.xpGained).toBe(300);
    expect(grantBossReward(beaten, FOX_BOSS)).toBe(beaten);
  });
});

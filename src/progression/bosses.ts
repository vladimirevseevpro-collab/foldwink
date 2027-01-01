import {
  getRewardReceiptId,
  REWARD_POLICY_SCHEMA_VERSION,
} from "../game/application/rewardPolicy";
import type { ArchivistProfile } from "./types";

export interface Boss {
  id: string;
  /** Different puzzles solved when the beast is first heard of. */
  startsAt: number;
  /** Different puzzles to solve before the beast comes to the desk. */
  arrivesAfter: number;
  folds: number;
  rewardKey: string;
}

/** Chapter one: the sheet turns over and the same words regroup. */
export const FOX_BOSS: Boss = Object.freeze({
  id: "fox",
  startsAt: 0,
  arrivesAfter: 5,
  folds: 300,
  rewardKey: "boss:fox",
});

/** Chapter two: one night of three puzzles with four mistakes for all of them. */
export const OWL_BOSS: Boss = Object.freeze({
  id: "owl",
  startsAt: 5,
  arrivesAfter: 12,
  folds: 300,
  rewardKey: "boss:owl",
});

export function isBossDefeated(
  profile: Pick<ArchivistProfile, "consumedRewardKeys">,
  boss: Boss,
): boolean {
  return (profile.consumedRewardKeys ?? []).includes(boss.rewardKey);
}

/** 0 = nowhere to be seen, 1 = sitting on the desk. */
export function bossApproach(solvedCount: number, boss: Boss): number {
  const walked = Math.max(0, solvedCount - boss.startsAt);
  return Math.min(1, walked / (boss.arrivesAfter - boss.startsAt));
}

/** Pays the first victory over a boss; later victories return the profile unchanged. */
export function grantBossReward(profile: ArchivistProfile, boss: Boss): ArchivistProfile {
  if (isBossDefeated(profile, boss)) return profile;
  return {
    ...profile,
    version: 2,
    xp: profile.xp + boss.folds,
    consumedRewardKeys: [...(profile.consumedRewardKeys ?? []), boss.rewardKey],
    rewardReceipts: {
      ...(profile.rewardReceipts ?? {}),
      [boss.rewardKey]: {
        schemaVersion: REWARD_POLICY_SCHEMA_VERSION,
        receiptId: getRewardReceiptId(boss.rewardKey),
        rewardKey: boss.rewardKey,
        awarded: true,
        xpGained: boss.folds,
        prevLevel: profile.level,
        newLevel: profile.level,
        reason: "awarded",
      },
    },
  };
}

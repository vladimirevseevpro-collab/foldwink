/**
 * The paper crane the player raises. Folds are the profile's lifetime `xp`;
 * the forms only read them, so nothing extra has to be stored.
 */
export type CompanionFormId =
  | "sheet"
  | "fledgling"
  | "crane"
  | "flying"
  | "painted"
  | "lantern"
  | "thousand";

export interface CompanionForm {
  id: CompanionFormId;
  threshold: number;
}

export const COMPANION_FORMS: readonly CompanionForm[] = [
  { id: "sheet", threshold: 0 },
  { id: "fledgling", threshold: 300 },
  { id: "crane", threshold: 1_000 },
  { id: "flying", threshold: 2_500 },
  { id: "painted", threshold: 5_000 },
  { id: "lantern", threshold: 9_000 },
  { id: "thousand", threshold: 15_000 },
];

const CRANE_AT = 1_000;

/** Index into COMPANION_FORMS. */
export function companionStage(folds: number): number {
  let stage = 0;
  COMPANION_FORMS.forEach((form, index) => {
    if (folds >= form.threshold) stage = index;
  });
  return stage;
}

export function companionForm(folds: number): CompanionForm {
  return COMPANION_FORMS[companionStage(folds)];
}

/** 0 = flat sheet, 1 = finished crane. Eased so the very first game shows. */
export function craneFold(folds: number): number {
  const t = Math.min(1, Math.max(0, folds) / CRANE_AT);
  return Math.pow(t, 0.7);
}

/**
 * Folds before and after a reward. The stored profile may or may not contain
 * the reward yet, because it is written a moment after the game ends.
 */
export function foldsAround(
  profile: { xp: number; consumedRewardKeys?: readonly string[] },
  receipt: { awarded: boolean; rewardKey: string; xpGained: number },
): { before: number; after: number } {
  const gained = receipt.awarded ? receipt.xpGained : 0;
  const stored = !receipt.awarded || profile.consumedRewardKeys?.includes(receipt.rewardKey);
  const after = stored ? profile.xp : profile.xp + gained;
  return { before: after - gained, after };
}

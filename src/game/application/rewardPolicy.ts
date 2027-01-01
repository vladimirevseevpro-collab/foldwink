/**
 * The v2 reward decision is deliberately independent from persistence. A caller
 * must commit the returned receipt, profile values, and consumed keys together.
 */
export const REWARD_POLICY_SCHEMA_VERSION = 2;

export type RewardDifficulty = "easy" | "medium" | "hard" | "champion";

/**
 * Folds (stored as `xp`) for a win, indexed by mistakes used: 0, 1, 2, 3+.
 * Speed is deliberately absent, so the calm pace never costs anything.
 */
export const WIN_FOLDS: Readonly<Record<RewardDifficulty, readonly number[]>> = Object.freeze({
  easy: [100, 75, 55, 40],
  medium: [150, 110, 80, 60],
  hard: [250, 190, 140, 100],
  champion: [400, 300, 220, 160],
});
/** Folds per group found in a lost game. */
export const LOSS_GROUP_FOLDS: Readonly<Record<RewardDifficulty, number>> = Object.freeze({
  easy: 10,
  medium: 15,
  hard: 25,
  champion: 40,
});
/** Bonus for a win where help was on offer and stayed unused. */
export const UNAIDED_BONUS = 20;

/** The facts of the finished run that decide how many folds it is worth. */
export interface RewardRun {
  difficulty: RewardDifficulty;
  mistakesUsed: number;
  groupsFound: number;
  /** True only when an ability was available and the player did not use it. */
  unaided: boolean;
}

export type RewardLanguage = "en" | "ru" | "de";

export type RewardContext =
  | "daily"
  | "practice"
  | "onboarding"
  | "zen"
  | "mastery"
  | "archive"
  | "duel"
  | "custom"
  | "palimpsest";

export type RewardResult = "win" | "loss" | "abandoned";

export type RewardReason =
  | "awarded"
  | "abandoned"
  | "ineligible-context"
  | "unofficial-lineage"
  | "already-consumed";

export interface RewardPolicyInput {
  language: RewardLanguage;
  lineageId: string;
  context: RewardContext;
  result: RewardResult;
  currentXp: number;
  currentLevel: number;
  consumedRewardKeys: readonly string[];
  run: RewardRun;
  /** Folds already granted for an earlier loss on this puzzle, if any. */
  priorEffort?: number;
  /**
   * Custom imports cannot be reliably matched to an official editorial lineage.
   * Omit for catalogue-backed attempts; they are official by default.
   */
  officialLineage?: boolean;
}

export interface RewardReceipt {
  readonly schemaVersion: typeof REWARD_POLICY_SCHEMA_VERSION;
  readonly receiptId: string;
  readonly rewardKey: string;
  readonly awarded: boolean;
  readonly xpGained: number;
  readonly prevLevel: number;
  readonly newLevel: number;
  readonly reason: RewardReason;
}

export interface RewardProfileValues {
  readonly xp: number;
  readonly level: number;
}

export interface RewardPolicyDecision {
  readonly receipt: RewardReceipt;
  readonly updatedProfile: RewardProfileValues;
  readonly consumedRewardKeys: readonly string[];
}

const ELIGIBLE_CONTEXTS: ReadonlySet<RewardContext> = new Set([
  "daily",
  "practice",
  "onboarding",
  "zen",
  "mastery",
  "archive",
]);

export function getUniqueSolveRewardKey(language: RewardLanguage, lineageId: string): string {
  return `unique-solve:${language}:${lineageId}`;
}

export function getEffortRewardKey(language: RewardLanguage, lineageId: string): string {
  return `attempt-effort:${language}:${lineageId}`;
}

export function getRewardReceiptId(rewardKey: string): string {
  return `reward-receipt:v${REWARD_POLICY_SCHEMA_VERSION}:${rewardKey}`;
}

/**
 * Folds a run is worth. A loss reveals the answer, so a win after it is capped
 * at the narrowest win and pays only what the loss has not paid already.
 */
export function foldsForRun(
  result: "win" | "loss",
  run: RewardRun,
  afterLoss: boolean,
  priorEffort = 0,
): number {
  if (result === "loss") return run.groupsFound * LOSS_GROUP_FOLDS[run.difficulty];
  const ladder = WIN_FOLDS[run.difficulty];
  if (afterLoss) return Math.max(0, ladder[ladder.length - 1] - priorEffort);
  const base = ladder[Math.min(Math.max(0, run.mistakesUsed), ladder.length - 1)];
  return base + (run.unaided ? UNAIDED_BONUS : 0);
}

/**
 * Computes the folds for one finished game. Each puzzle pays for one win and,
 * before it, for one loss; replays pay nothing.
 */
export function evaluateRewardPolicy(input: RewardPolicyInput): RewardPolicyDecision {
  const solveKey = getUniqueSolveRewardKey(input.language, input.lineageId);
  const effortKey = getEffortRewardKey(input.language, input.lineageId);
  const rewardKey = input.result === "loss" ? effortKey : solveKey;
  const receiptId = getRewardReceiptId(rewardKey);
  const prevLevel = normalizeLevel(input.currentLevel);
  const currentXp = normalizeXp(input.currentXp);
  const alreadyConsumed =
    input.consumedRewardKeys.includes(solveKey) || input.consumedRewardKeys.includes(rewardKey);
  const reason = getReason(input, alreadyConsumed);
  const awarded = reason === "awarded";
  const xpGained =
    awarded && input.result !== "abandoned"
      ? foldsForRun(
          input.result,
          input.run,
          input.consumedRewardKeys.includes(effortKey),
          input.priorEffort,
        )
      : 0;
  const newXp = currentXp + xpGained;
  // A legacy profile may have a level ahead of its XP. v2 never revokes it.
  const newLevel = Math.max(prevLevel, getLevelFromXp(newXp));
  const consumedRewardKeys = awarded
    ? freezeArray([...input.consumedRewardKeys, rewardKey])
    : freezeArray([...input.consumedRewardKeys]);

  return Object.freeze({
    receipt: Object.freeze({
      schemaVersion: REWARD_POLICY_SCHEMA_VERSION,
      receiptId,
      rewardKey,
      awarded,
      xpGained,
      prevLevel,
      newLevel,
      reason,
    }),
    updatedProfile: Object.freeze({ xp: newXp, level: newLevel }),
    consumedRewardKeys,
  });
}

function getReason(input: RewardPolicyInput, alreadyConsumed: boolean): RewardReason {
  if (input.result === "abandoned") return "abandoned";
  if (input.officialLineage === false) return "unofficial-lineage";
  if (!ELIGIBLE_CONTEXTS.has(input.context)) return "ineligible-context";
  if (alreadyConsumed) return "already-consumed";
  return "awarded";
}

function normalizeXp(xp: number): number {
  return Number.isFinite(xp) ? Math.max(0, xp) : 0;
}

function normalizeLevel(level: number): number {
  return Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
}

function getLevelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

function freezeArray(values: string[]): readonly string[] {
  return Object.freeze(values);
}

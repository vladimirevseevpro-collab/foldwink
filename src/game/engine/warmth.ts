import type { ActiveGame } from "../types/game";
import type { Puzzle } from "../types/puzzle";

/** Two words of one group, warmed by the Fox's gift. */
export interface Warmth {
  from: string;
  to: string;
}

/**
 * A game has one special move. The player decides during play whether to spend
 * it on Wink or on an ability won from a boss.
 */
export function helpUsed(
  active: Pick<ActiveGame, "winkedGroupId" | "warmth" | "seam">,
): boolean {
  return active.winkedGroupId !== null || Boolean(active.warmth) || Boolean(active.seam);
}

/**
 * Abilities are offered wherever Wink is, except in games that have to be equal
 * for everyone: the Daily, duels and the Mastery trial.
 */
export function abilityAllowed(active: ActiveGame, puzzle: Puzzle): boolean {
  if (puzzle.difficulty !== "medium" || active.mode === "daily") return false;
  return !["daily", "duel", "mastery"].includes(active.context ?? "practice");
}

/**
 * The word that warms up together with `item`. Words the player has not picked
 * yet come first, so the move always tells them something new if it can.
 */
export function warmPartner(
  puzzle: Puzzle,
  solvedGroupIds: readonly string[],
  selection: readonly string[],
  item: string,
): string | null {
  const group = puzzle.groups.find((g) => g.items.includes(item));
  if (!group || solvedGroupIds.includes(group.id)) return null;
  const others = group.items.filter((other) => other !== item);
  return others.find((other) => !selection.includes(other)) ?? others[0] ?? null;
}

/**
 * Object Name : seam.ts
 * Description : The Golden Seam, the ability won from the Owl
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Mends the latest mistake: it no longer counts towards the loss, but it still
 * counts in the result. Shares the one move of a game with Wink and Warmth.
 */
import { MAX_MISTAKES, type ActiveGame } from "../types/game";
import type { Puzzle } from "../types/puzzle";
import { abilityAllowed, helpUsed } from "./warmth";

export function canMend(active: ActiveGame, puzzle: Puzzle): boolean {
  return (
    !active.result &&
    active.mistakesUsed > 0 &&
    abilityAllowed(active, puzzle) &&
    !helpUsed(active)
  );
}

/**
 * `mistakesUsed` always means "steps towards the loss", so saved games stay
 * readable by every version; the mended one is remembered by the flag.
 */
export function mendMistake(active: ActiveGame): ActiveGame {
  return {
    ...active,
    revision: (active.revision ?? 0) + 1,
    mistakesUsed: active.mistakesUsed - 1,
    seam: true,
  };
}

/** Every mistake the player really made, for the result and its folds. */
export function mistakesMade(active: Pick<ActiveGame, "mistakesUsed" | "seam">): number {
  return Math.min(MAX_MISTAKES, active.mistakesUsed + (active.seam ? 1 : 0));
}

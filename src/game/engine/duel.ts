/**
 * Object Name : duel.ts
 * Description : Who won a duel between friends
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Compares two results of the same puzzle. Speed never counts, so that the game
 * stays calm.
 */
import type { GameResult } from "../types/game";

export type DuelOutcome = "victory" | "tie" | "defeat";

export interface DuelSide {
  result: GameResult;
  mistakesUsed: number;
  /** Unknown in links from before challenges carried it. */
  winkUsed?: boolean;
  moves?: string;
}

/** Solving comes first, then fewer mistakes, then doing it without help. */
export function duelOutcome(mine: DuelSide, friend: DuelSide): DuelOutcome {
  if (mine.result !== friend.result) return mine.result === "win" ? "victory" : "defeat";
  if (mine.result === "loss") return "tie";
  if (mine.mistakesUsed !== friend.mistakesUsed)
    return mine.mistakesUsed < friend.mistakesUsed ? "victory" : "defeat";
  if (friend.winkUsed === undefined || mine.winkUsed === friend.winkUsed) return "tie";
  return mine.winkUsed ? "defeat" : "victory";
}

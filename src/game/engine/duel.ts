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
import { MAX_MISTAKES, type GameResult } from "../types/game";

export type DuelOutcome = "victory" | "tie" | "defeat";

export interface DuelSide {
  result: GameResult;
  mistakesUsed: number;
  /** Unknown in links from before challenges carried it. */
  winkUsed?: boolean;
  moves?: string;
}

interface DuelStart {
  challengerMistakes: number;
  challenge: { source: "legacy" | "challenge-v2"; creatorResult?: DuelSide };
}

/** What is known about the friend's game; links from before 2027 carry only mistakes. */
export function friendSide(duel: DuelStart | null): DuelSide | null {
  if (!duel) return null;
  const { source, creatorResult } = duel.challenge;
  if (creatorResult) return creatorResult;
  if (source !== "legacy") return null;
  return {
    result: duel.challengerMistakes >= MAX_MISTAKES ? "loss" : "win",
    mistakesUsed: duel.challengerMistakes,
  };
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

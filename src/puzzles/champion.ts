/**
 * Object Name : champion.ts
 * Description : Which boards make up the Champion deck, and which one comes next
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Champion boards are Hard boards with the ids 9901 to 9999. They live in the
 * same catalogue, so saves, duels and figures know them, but no other mode may
 * deal them. The id alone decides, so progress needs no field of its own.
 */
import type { Puzzle, PuzzleDifficulty } from "../game/types/puzzle";

export type PuzzleTier = PuzzleDifficulty | "champion";

export function isChampionId(puzzleId: string): boolean {
  return /^(?:puzzle|ru|de)-99(?!00)\d{2}$/u.test(puzzleId);
}

/**
 * New boards first, then the ones that got away, then the deck starts over.
 * `deck` is in playing order: the boards get harder towards the end.
 */
export function nextChampionPuzzle(
  deck: readonly Puzzle[],
  solvedIds: readonly string[],
  seenIds: readonly string[],
  lastId?: string,
): Puzzle | undefined {
  const fresh = deck.find(({ id }) => !seenIds.includes(id) && !solvedIds.includes(id));
  if (fresh) return fresh;
  const afterLast = deck.findIndex(({ id }) => id === lastId) + 1;
  const fromHere = [...deck.slice(afterLast), ...deck.slice(0, afterLast)];
  return fromHere.find(({ id }) => !solvedIds.includes(id)) ?? fromHere[0];
}

/** The level a player sees: Champion boards are stored as Hard ones. */
export function puzzleTier(puzzle: Pick<Puzzle, "id" | "difficulty">): PuzzleTier {
  return isChampionId(puzzle.id) ? "champion" : puzzle.difficulty;
}

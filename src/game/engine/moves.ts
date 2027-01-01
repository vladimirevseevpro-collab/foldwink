/**
 * Object Name : moves.ts
 * Description : The moves of a game as a short text
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Every submitted quartet is four hexadecimal digits: the places of its words in
 * the puzzle file. It is small enough to travel inside a challenge link.
 */
import type { Puzzle } from "../types/puzzle";

export interface Move {
  /** Words of the quartet with the group each really belongs to. */
  items: { word: string; group: number }[];
  correct: boolean;
}

/** Four groups, at most four mistakes and one mended by the Golden Seam. */
const MAX_MOVES = 9;
const SHAPE = new RegExp(`^(?:[0-9a-f]{4}){0,${MAX_MOVES}}$`, "u");

export function isMoves(value: unknown): value is string {
  return typeof value === "string" && SHAPE.test(value);
}

export function encodeMove(puzzle: Puzzle, words: readonly string[]): string {
  const places = puzzle.groups.flatMap((group) => group.items);
  return words
    .map((word) => places.indexOf(word))
    .sort((a, b) => a - b)
    .map((place) => place.toString(16))
    .join("");
}

export function decodeMoves(puzzle: Puzzle, moves: string): Move[] {
  const places = puzzle.groups.flatMap((group, index) =>
    group.items.map((word) => ({ word, group: index })),
  );
  return (moves.match(/.{4}/gu) ?? []).map((quartet) => {
    const items = [...quartet].map((digit) => places[Number.parseInt(digit, 16)]);
    return { items, correct: items.every((item) => item.group === items[0].group) };
  });
}

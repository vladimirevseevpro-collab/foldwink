/**
 * Object Name : duel.test.ts
 * Description : Moves and verdict of a duel
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Covers the text form of the moves, the verdict and the challenge link.
 */
import { describe, expect, it } from "vitest";
import {
  createChallengeUrl,
  decodeChallengeToken,
  hasDuelLink,
  type ChallengeCreatorResult,
} from "../../../share/challengeLink";
import type { Puzzle } from "../../types/puzzle";
import { duelOutcome, friendSide, type DuelSide } from "../duel";
import { decodeMoves, encodeMove, isMoves } from "../moves";

const puzzle = {
  id: "p",
  title: "P",
  difficulty: "medium",
  groups: [1, 2, 3, 4].map((g) => ({
    id: `g${g}`,
    label: `G${g}`,
    items: [1, 2, 3, 4].map((i) => `${g}${i}`),
  })),
} as unknown as Puzzle;

const win = (mistakesUsed: number, winkUsed?: boolean): DuelSide => ({
  result: "win",
  mistakesUsed,
  winkUsed,
});
const loss: DuelSide = { result: "loss", mistakesUsed: 4, winkUsed: false };

describe("moves", () => {
  it("returns the words and groups of every quartet in the order played", () => {
    const moves =
      encodeMove(puzzle, ["21", "13", "11", "12"]) +
      encodeMove(puzzle, ["44", "43", "42", "41"]);
    expect(moves).toBe("0124cdef");
    expect(isMoves(moves)).toBe(true);
    const [first, second] = decodeMoves(puzzle, moves);
    expect(first.correct).toBe(false);
    expect(first.items.map((item) => item.group)).toEqual([0, 0, 0, 1]);
    expect(second).toMatchObject({ correct: true });
    expect(second.items.map((item) => item.word)).toEqual(["41", "42", "43", "44"]);
  });

  it("refuses anything that is not whole quartets or is too long", () => {
    expect(isMoves("")).toBe(true);
    expect(isMoves("012")).toBe(false);
    expect(isMoves("012g")).toBe(false);
    expect(isMoves("0123".repeat(10))).toBe(false);
  });
});

describe("duel outcome", () => {
  it("counts solving, then mistakes, then help", () => {
    expect(duelOutcome(win(3), loss)).toBe("victory");
    expect(duelOutcome(loss, win(3))).toBe("defeat");
    expect(duelOutcome(loss, loss)).toBe("tie");
    expect(duelOutcome(win(0, true), win(1, false))).toBe("victory");
    expect(duelOutcome(win(1, false), win(1, true))).toBe("victory");
    expect(duelOutcome(win(1, true), win(1, false))).toBe("defeat");
    expect(duelOutcome(win(1, true), win(1))).toBe("tie");
  });
});

describe("challenge link with moves", () => {
  const ref = { language: "en", puzzleId: "p", lineageId: "p", contentVersion: "v1" } as const;
  const mine: ChallengeCreatorResult = {
    result: "win",
    mistakesUsed: 1,
    winkUsed: false,
    moves: "01240123456789abcdef",
  };

  it("carries the moves and, in an answer, both games", () => {
    const link = createChallengeUrl(ref, mine, "https://example.test/", {
      ...mine,
      mistakesUsed: 3,
    });
    expect(link.ok).toBe(true);
    if (!link.ok) return;
    const decoded = decodeChallengeToken(link.url.split("#")[1]);
    expect(decoded).toMatchObject({
      ok: true,
      payload: { creatorResult: { moves: mine.moves }, answered: { mistakesUsed: 3 } },
    });
  });

  it("rejects broken moves", () => {
    const link = createChallengeUrl(ref, { ...mine, moves: "zzzz" }, "https://example.test/");
    expect(link.ok && decodeChallengeToken(link.url.split("#")[1])).toEqual({
      ok: false,
      code: "invalid-schema",
    });
  });
});

describe("the friend's side of a duel", () => {
  it("reads new links, old links and links without a result", () => {
    const creatorResult: DuelSide = { result: "win", mistakesUsed: 1, winkUsed: true };
    const duel = (source: "legacy" | "challenge-v2", challengerMistakes: number) => ({
      challengerMistakes,
      challenge: { source },
    });
    expect(friendSide(null)).toBeNull();
    expect(
      friendSide({
        challengerMistakes: 1,
        challenge: { source: "challenge-v2", creatorResult },
      }),
    ).toEqual(creatorResult);
    expect(friendSide(duel("legacy", 2))).toEqual({ result: "win", mistakesUsed: 2 });
    expect(friendSide(duel("legacy", 4))).toEqual({ result: "loss", mistakesUsed: 4 });
    expect(friendSide(duel("challenge-v2", 0))).toBeNull();
  });

  it("recognises a duel in the address and nothing else", () => {
    const at = (search: string, hash = "") => hasDuelLink({ search, hash });
    expect(at("", "#c=abc")).toBe(true);
    expect(at("?m=1&vs=puzzle-1")).toBe(true);
    expect(at("?utm_source=vs", "#p=abc")).toBe(false);
    expect(at("")).toBe(false);
  });
});

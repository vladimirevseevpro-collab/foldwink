import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Puzzle } from "../../game/types/puzzle";
import type { EditorialManifest } from "../catalog/types";
import { isChampionId, nextChampionPuzzle, puzzleTier } from "../champion";

const ROOT = process.cwd();
const readJson = <T>(...parts: string[]): T =>
  JSON.parse(readFileSync(join(ROOT, ...parts), "utf8")) as T;

function championBoards(language: string): Puzzle[] {
  const directory = language === "en" ? "puzzles/pool" : `puzzles/${language}/pool`;
  return readdirSync(join(ROOT, directory))
    .filter((file) => isChampionId(file.replace(".json", "")))
    .map((file) => readJson<Puzzle>(directory, file));
}

/** Ways to split the board when false links and the phantom category count as real fits. */
function countSolutions(puzzle: Puzzle): number {
  const phantom = puzzle.meta?.phantom?.items ?? [];
  const choices = puzzle.groups.flatMap((group) =>
    group.items.map((item) => [
      group.id,
      ...(puzzle.meta?.alsoFits?.[item] ?? []),
      ...(phantom.includes(item) ? ["phantom"] : []),
    ]),
  );
  const ids = puzzle.groups.map((group) => group.id);
  const splits = [
    ids,
    ...(phantom.length
      ? ids.map((id) => ["phantom", ...ids.filter((other) => other !== id)])
      : []),
  ];
  const place = (room: Map<string, number>, index: number): number => {
    if (index === choices.length) return 1;
    return choices[index].reduce((total, id) => {
      const left = room.get(id) ?? 0;
      if (left === 0) return total;
      return total + place(new Map(room).set(id, left - 1), index + 1);
    }, 0);
  };
  return splits.reduce(
    (total, split) => total + place(new Map(split.map((id) => [id, 4])), 0),
    0,
  );
}

describe("champion boards", () => {
  for (const language of ["en", "ru", "de"]) {
    it(`${language}: ten explained boards with false links and one solution each`, () => {
      const boards = championBoards(language);
      expect(boards).toHaveLength(10);
      const editorial = readJson<EditorialManifest>(
        "puzzles/manifests",
        `editorial.${language}.json`,
      );
      for (const board of boards) {
        const words = board.groups.flatMap((group) => group.items as string[]);
        const links = Object.keys(board.meta?.alsoFits ?? {});
        const phantom = board.meta?.phantom?.items ?? [];
        expect(puzzleTier(board), board.id).toBe("champion");
        expect(board.difficulty, board.id).toBe("hard");
        expect(links.length + phantom.length, board.id).toBeGreaterThanOrEqual(1);
        for (const word of [...links, ...phantom]) expect(words, board.id).toContain(word);
        expect(
          board.groups.some((group) => group.note),
          board.id,
        ).toBe(true);
        expect(countSolutions(board), `${board.id} solutions`).toBe(1);
        expect(
          editorial.records.find((record) => record.puzzleRef.puzzleId === board.id)?.status,
        ).toBe("ready");
      }
    });

    it(`${language}: ships in chunks of its own, away from Daily and the starters`, () => {
      const manifest = readJson<{
        boot: { puzzleRefs: { puzzleId: string }[] };
        archive: { puzzleRefs: { puzzleId: string }[] }[];
        daily: { entries: { puzzleId: string }[] }[];
      }>("public/runtime-content/v1", `manifest.${language}.json`);
      const counts = manifest.archive.map(
        ({ puzzleRefs }) => puzzleRefs.filter((ref) => isChampionId(ref.puzzleId)).length,
      );
      expect(counts.at(-1)).toBe(10);
      expect(manifest.archive.at(-1)?.puzzleRefs).toHaveLength(10);
      expect(counts.slice(0, -1).every((count) => count === 0)).toBe(true);
      const dealt = [...manifest.boot.puzzleRefs, ...manifest.daily.flatMap((d) => d.entries)];
      expect(dealt.some((ref) => isChampionId(ref.puzzleId))).toBe(false);
    });
  }

  it("deals new boards first, then missed ones, then starts over", () => {
    const deck = ["a", "b", "c"].map((id) => ({ id }) as Puzzle);
    const next = (solved: string[], seen: string[], last?: string) =>
      nextChampionPuzzle(deck, solved, seen, last)?.id;
    expect(next([], [])).toBe("a");
    expect(next([], ["a"], "a")).toBe("b");
    expect(next(["b"], ["a", "b", "c"], "c")).toBe("a");
    expect(next(["b"], ["a", "b", "c"], "a")).toBe("c");
    expect(next(["a", "b", "c"], ["a", "b", "c"], "c")).toBe("a");
    expect(nextChampionPuzzle([], [], [])).toBeUndefined();
  });
});

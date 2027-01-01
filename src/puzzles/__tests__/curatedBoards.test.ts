import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Puzzle } from "../../game/types/puzzle";
import type { EditorialManifest } from "../catalog/types";

const ROOT = process.cwd();
const BATCH = "curated-2027-01";
const readJson = <T>(...parts: string[]): T =>
  JSON.parse(readFileSync(join(ROOT, ...parts), "utf8")) as T;

function curatedBoards(language: string): Puzzle[] {
  const directory = language === "en" ? "puzzles/pool" : `puzzles/${language}/pool`;
  return readdirSync(join(ROOT, directory))
    .filter((file) => file.endsWith(".json"))
    .map((file) => readJson<Puzzle>(directory, file))
    .filter((puzzle) => puzzle.meta?.batch === BATCH);
}

/** Ways to fill all four groups when declared false links count as real fits. */
function countSolutions(puzzle: Puzzle): number {
  const room = new Map<string, number>(puzzle.groups.map((group) => [group.id, 4]));
  const choices = puzzle.groups
    .flatMap((group) =>
      group.items.map((item) => [group.id, ...(puzzle.meta?.alsoFits?.[item] ?? [])]),
    )
    .sort((left, right) => left.length - right.length);
  const place = (index: number): number => {
    if (index === choices.length) return 1;
    let total = 0;
    for (const groupId of choices[index]) {
      const left = room.get(groupId) ?? 0;
      if (left === 0) continue;
      room.set(groupId, left - 1);
      total += place(index + 1);
      room.set(groupId, left);
    }
    return total;
  };
  return place(0);
}

describe("curated boards", () => {
  it("the counter notices a board with two answers", () => {
    const [board] = curatedBoards("en");
    const [first, second] = board.groups;
    const swappable: Puzzle = {
      ...board,
      meta: {
        alsoFits: { [first.items[0]]: [second.id], [second.items[0]]: [first.id] },
      },
    };
    expect(countSolutions(swappable)).toBe(2);
  });

  for (const language of ["en", "ru", "de"]) {
    const boards = curatedBoards(language);

    it(`${language} boards each have false links and exactly one solution`, () => {
      expect(boards).toHaveLength(20);
      for (const board of boards) {
        const links = Object.entries(board.meta?.alsoFits ?? {});
        const groupOf = new Map(
          board.groups.flatMap((group) => group.items.map((item) => [item, group.id])),
        );
        const groupIds = board.groups.map((group) => group.id);
        expect(links.length, `${board.id} false links`).toBeGreaterThanOrEqual(2);
        for (const [item, targets] of links) {
          expect(groupOf.has(item), `${board.id} unknown item ${item}`).toBe(true);
          for (const target of targets) {
            expect(groupIds, `${board.id} ${item}`).toContain(target);
            expect(target, `${board.id} ${item}`).not.toBe(groupOf.get(item));
          }
        }
        expect(countSolutions(board), `${board.id} solutions`).toBe(1);
      }
    });

    it(`${language} boards are reviewed and ship in the first archive chunk`, () => {
      const editorial = readJson<EditorialManifest>(
        "puzzles/manifests",
        `editorial.${language}.json`,
      );
      const status = new Map(
        editorial.records.map((record) => [record.puzzleRef.puzzleId, record.status]),
      );
      const runtime = readJson<{ archive: { puzzleRefs: { puzzleId: string }[] }[] }>(
        "public/runtime-content/v1",
        `manifest.${language}.json`,
      );
      const firstChunk = runtime.archive[0].puzzleRefs.map((ref) => ref.puzzleId);
      for (const board of boards) {
        expect(status.get(board.id), board.id).toBe("ready");
        expect(firstChunk).toContain(board.id);
      }
    });
  }
});

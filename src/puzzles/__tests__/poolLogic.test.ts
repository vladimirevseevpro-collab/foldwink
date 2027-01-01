import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Puzzle } from "../../game/types/puzzle";

const POOLS = { en: "puzzles/pool", ru: "puzzles/ru/pool", de: "puzzles/de/pool" };

/** What a script can check; meaning still needs a reader and a blind solve. */
describe("pool logic", () => {
  for (const [language, directory] of Object.entries(POOLS)) {
    const boards = readdirSync(join(process.cwd(), directory))
      .filter((file) => file.endsWith(".json"))
      .map(
        (file) =>
          JSON.parse(readFileSync(join(process.cwd(), directory, file), "utf8")) as Puzzle,
      );

    it(`${language} medium tabs never show the same hint twice`, () => {
      const repeated = boards.filter((board) => {
        if (board.difficulty !== "medium") return false;
        const hints = board.groups.flatMap((group) =>
          group.revealHint ? [group.revealHint.trim().toLowerCase()] : [],
        );
        return new Set(hints).size !== hints.length;
      });
      expect(repeated.map((board) => board.id)).toEqual([]);
    });

    it(`${language} boards never use one label for two groups`, () => {
      const repeated = boards.filter(
        (board) =>
          new Set(board.groups.map((group) => group.label.trim().toLowerCase())).size !== 4,
      );
      expect(repeated.map((board) => board.id)).toEqual([]);
    });
  }
});

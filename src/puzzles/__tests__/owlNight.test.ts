/**
 * Object Name : owlNight.test.ts
 * Description : Fairness of the Owl boards
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Every word that seems to fit a second group is listed here; the test proves
 * that still only one split of the board works.
 */
import { describe, expect, it } from "vitest";
import { OWL_NIGHTS, type OwlBoard } from "../owlNight";

/** word -> the other group (1-4) it may seem to belong to, per board. */
const TEMPTING: Record<keyof typeof OWL_NIGHTS, Record<string, number>[]> = {
  en: [
    { Firefly: 2, Candle: 3, Lantern: 3 },
    { Barn: 2, Scales: 4, Crab: 4 },
    { Cuckoo: 2, Hand: 3, Dial: 4 },
  ],
  ru: [
    { Светлячок: 2, Ворона: 1, Мотылёк: 2 },
    { Лира: 3, Лебедь: 1, Орёл: 1 },
    { Кукушка: 2, Стрелка: 3, Ласточка: 3, Игла: 1 },
  ],
  de: [
    { Glühwürmchen: 2, Creme: 2 },
    { Waage: 3, Krebs: 4 },
    { Kuckuck: 2, Zapfen: 1, Nadel: 3 },
  ],
};

function solutions(board: OwlBoard, tempting: Record<string, number>): number {
  const words = board.groups.flatMap((group, own) =>
    group.items.map((word) => [own, ...(word in tempting ? [tempting[word] - 1] : [])]),
  );
  const room = [4, 4, 4, 4];
  const place = (index: number): number => {
    if (index === words.length) return 1;
    let found = 0;
    for (const group of words[index]) {
      if (room[group] === 0) continue;
      room[group] -= 1;
      found += place(index + 1);
      room[group] += 1;
    }
    return found;
  };
  return place(0);
}

describe("owl nights", () => {
  for (const lang of ["en", "ru", "de"] as const) {
    it(`${lang}: three boards of sixteen different words with one solution each`, () => {
      const night = OWL_NIGHTS[lang];
      expect(night.boards).toHaveLength(3);
      night.boards.forEach((board, index) => {
        const words = board.groups.flatMap((group) => group.items);
        expect(board.groups).toHaveLength(4);
        expect(new Set(words).size).toBe(16);
        for (const word of Object.keys(TEMPTING[lang][index])) expect(words).toContain(word);
        expect(solutions(board, TEMPTING[lang][index])).toBe(1);
      });
      const all = night.boards.flatMap((b) => b.groups.flatMap((g) => g.items));
      expect(new Set(all).size).toBe(48);
    });
  }
});

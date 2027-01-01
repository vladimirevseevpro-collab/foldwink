import { describe, expect, it } from "vitest";
import { MOTIF_CODES, motifForGroup, motifFromCode, type Motif } from "../motifs";
import { livingFigures } from "../bookFigures";
import { figureMesh, gaitOf } from "../shapes";
import { journey } from "../../fx/foldCrane";

const MOTIFS = Object.keys(MOTIF_CODES) as Motif[];

describe("figures of solved groups", () => {
  it("reads the theme from labels in all three languages", () => {
    const labels: [string, Motif][] = [
      ["White fish", "fish"],
      ["Brass Instruments", "note"],
      ["Gemüse", "apple"],
      ["Fußballlegenden", "ball"],
      ["Полевые цветы", "flower"],
      ["Столицы Азии", "balloon"],
      ["Weather", "umbrella"],
      ["FIRE + ___", "book"],
      ["Sea mammals", "fish"],
      ["Tiere im Meer", "fish"],
      ["Инструменты мастера", "mill"],
      ["Домашний скот", "cat"],
      ["Reptiles", "crane"],
    ];
    for (const [label, motif] of labels) expect(motifForGroup({ label })).toBe(motif);
  });

  it("asks two cards to agree when the label is unclear, else folds the crane", () => {
    const label = "Well known";
    expect(motifForGroup({ label, items: ["Salmon", "Oak", "Tuna", "Iron"] })).toBe("fish");
    expect(motifForGroup({ label, items: ["Salmon", "Oak", "Lamp", "Iron"] })).toBe("crane");
  });

  it("gives every figure its own code", () => {
    for (const motif of MOTIFS) expect(motifFromCode(MOTIF_CODES[motif])).toBe(motif);
    expect(motifFromCode("?")).toBe("crane");
  });

  it("draws finite facets of a similar size at any moment", () => {
    for (const motif of MOTIFS)
      for (const seconds of [0, 0.7, 31.4]) {
        const numbers = figureMesh(motif, seconds).flatMap(({ points }) => points.flat());
        expect(numbers.every(Number.isFinite), motif).toBe(true);
        const reach = Math.max(...numbers.map(Math.abs));
        expect(reach, motif).toBeGreaterThan(0.8);
        expect(reach, motif).toBeLessThan(1.45);
      }
  });

  it("starts every way out at the folded packet and carries the figure away", () => {
    for (const motif of MOTIFS) {
      const from = journey(gaitOf(motif), 0, 60);
      const to = journey(gaitOf(motif), 1.9, 60);
      expect(Math.hypot(from.x, from.y), motif).toBeLessThan(60);
      expect(Math.hypot(to.x, to.y), motif).toBeGreaterThan(200);
    }
  });

  it("keeps the newest figures in the book, one of each kind and no second crane", () => {
    const map = { old: "fbau", new: "cfnf" };
    const motifs = (ids: string[]) => livingFigures(ids, map).map(({ motif }) => motif);
    expect(motifs(["old", "new"])).toEqual(["fish", "note", "bird", "cat", "cup"]);
    expect(motifs(["unknown"])).toEqual([]);
    expect(livingFigures(["new"], map)[0].color).not.toEqual(
      livingFigures(["old"], map)[0].color,
    );
  });
});

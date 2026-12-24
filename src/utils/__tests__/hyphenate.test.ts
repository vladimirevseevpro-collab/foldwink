import { describe, expect, it } from "vitest";
import { bestHyphenation } from "../hyphenate";

describe("bestHyphenation", () => {
  it("breaks long Russian words between syllables near the middle", () => {
    expect(bestHyphenation("Исследовательское")).toEqual(["Исследо", "вательское"]);
    expect(bestHyphenation("Громкоговоритель")).toEqual(["Громкого", "воритель"]);
  });

  it("keeps German letter groups together", () => {
    for (const word of [
      "Vorstellungsgespräch",
      "Gesellschaftsvertrag",
      "Lichtgeschwindigkeit",
    ]) {
      const [head, tail] = bestHyphenation(word) ?? ["", ""];
      expect(head + tail).toBe(word);
      expect(/s$/u.test(head) && /^ch/u.test(tail)).toBe(false);
      expect(/c$/u.test(head)).toBe(false);
    }
  });

  it("never strands a sign or fewer than three letters", () => {
    expect(bestHyphenation("дом")).toBeNull();
    const [, tail] = bestHyphenation("Программирование") ?? ["", ""];
    expect(tail.length).toBeGreaterThanOrEqual(3);
    expect(/^[ьъйы]/u.test(tail)).toBe(false);
  });
});

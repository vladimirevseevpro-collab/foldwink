import { describe, expect, it } from "vitest";
import { THEMES } from "../styles/themes";
import { SCENES } from "./ambience";

describe("room tones", () => {
  it("gives every desk theme its own quiet scene", () => {
    expect(Object.keys(SCENES).sort()).toEqual(THEMES.map((t) => t.id).sort());
    for (const scene of Object.values(SCENES)) {
      const total = scene.beds.reduce((sum, bed) => sum + bed.gain, 0);
      expect(total).toBeLessThan(0.35);
    }
  });
});

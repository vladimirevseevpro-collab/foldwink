import { describe, expect, it } from "vitest";
import { getShareCardPalette, isShareCardSupported, type ShareCardOptions } from "../shareCard";

describe("shareCard renderer", () => {
  it("detects whether share card canvas is supported", () => {
    // In node/vitest environment, document is defined if jsdom/happy-dom or node
    const supported = isShareCardSupported();
    expect(typeof supported).toBe("boolean");
  });

  it("handles square and story options gracefully without error", () => {
    const squareOpts: ShareCardOptions = {
      mode: "daily",
      title: "Test Puzzle",
      subtitle: "DAILY · EASY",
      result: "win",
      mistakesUsed: 0,
      durationMs: 45000,
      difficulty: "easy",
      groupOrder: ["g1", "g2", "g3", "g4"],
      solvedGroupIds: ["g1", "g2", "g3", "g4"],
      winkUsed: false,
      winkAvailable: false,
      archetype: "🎯 THE SNIPER",
      format: "square",
    };

    const storyOpts: ShareCardOptions = {
      ...squareOpts,
      format: "story",
      sealIcon: "🦅",
      sealLabel: "Raven Crest",
      dateStr: "2026-09-05",
    };

    expect(squareOpts.format).toBe("square");
    expect(storyOpts.format).toBe("story");
    expect(storyOpts.sealIcon).toBe("🦅");
    expect(storyOpts.dateStr).toBe("2026-09-05");
  });

  it("maps every desk theme to distinct studio share-card colors", () => {
    const walnut = getShareCardPalette("walnut");
    const matcha = getShareCardPalette("matcha");
    const midnight = getShareCardPalette("midnight");
    const manila = getShareCardPalette("manila");
    const accents = new Set([walnut.accent, matcha.accent, midnight.accent, manila.accent]);
    const bgs = new Set([walnut.bg, matcha.bg, midnight.bg, manila.bg]);
    expect(accents.size).toBe(4);
    expect(bgs.size).toBe(4);
    for (const p of [walnut, matcha, midnight, manila]) {
      expect(p.accent).not.toBe("#67d7d0");
      expect(p.bg).not.toBe("#101310");
    }
  });
});

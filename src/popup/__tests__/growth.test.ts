import { describe, expect, it } from "vitest";
import { COMPANION_FORMS } from "../../progression/companion";
import { birdPose, growthPose } from "../growth";
import origami from "../origami.json";

describe("crane growth", () => {
  it("folds the sheet a little with every game", () => {
    const frames = [0, 10, 75, 150, 299].map((folds) => birdPose(folds).frame);
    expect(frames).toEqual([...frames].sort((a, b) => a - b));
    expect(new Set(frames).size).toBe(frames.length);
  });

  it("gives every form a look of its own", () => {
    const looks = COMPANION_FORMS.map(({ threshold }) => JSON.stringify(birdPose(threshold)));
    expect(new Set(looks).size).toBe(COMPANION_FORMS.length);
  });

  it("starts and ends a growth exactly on the two poses", () => {
    expect(growthPose(75, 400, 0)).toEqual(birdPose(75));
    expect(growthPose(75, 400, 1)).toEqual(birdPose(400));
  });

  it("goes through a flat sheet when the model changes", () => {
    const steps = Array.from({ length: 41 }, (_, i) => growthPose(900, 1_100, i / 40));
    const first = steps.findIndex((pose) => pose.model === "crane");
    expect(steps[first].frame).toBeLessThan(1);
    expect(steps[first - 1].frame).toBeLessThan(3);
  });
});

describe("recorded folding", () => {
  it.each(["bird", "crane"] as const)(
    "keeps the paper of the %s within six per cent of its true size",
    (model) => {
      const { uv, tri, frames } = origami[model];
      const last = frames[frames.length - 1];
      for (const [a, b] of tri) {
        const flat = Math.hypot(uv[a][0] - uv[b][0], uv[a][1] - uv[b][1]) * 2_000;
        const folded = Math.hypot(...[0, 1, 2].map((i) => last[a * 3 + i] - last[b * 3 + i]));
        expect(Math.abs(folded - flat)).toBeLessThan(Math.max(12, flat * 0.06));
      }
    },
  );
});

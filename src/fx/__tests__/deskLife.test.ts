import { describe, expect, it } from "vitest";
import { leafFlight, sparkPath } from "../deskLife";

const place = (frame: Keyframe) =>
  /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/u.exec(String(frame.transform))!.slice(1).map(Number);

describe("motion behind the board", () => {
  it("lets a spark rise from the coals and burn out", () => {
    for (let i = 0; i < 20; i++) {
      const path = sparkPath(100, 800, 40, 2.5);
      expect(place(path[0])).toEqual([100, 800]);
      expect(place(path.at(-1)!)[1]).toBeLessThan(700);
      expect(Number(path[0].opacity)).toBe(0);
      expect(Number(path.at(-1)!.opacity)).toBe(0);
    }
  });

  it("lays a leaf down where it should, lets it rest and takes it away", () => {
    const times = { fall: 7, rest: 9, leave: 3 };
    const { leaf, shadow } = leafFlight(
      { x: 300, y: -90 },
      { x: 60, y: 400 },
      -150,
      0.8,
      times,
    );
    const offsets = leaf.map((frame) => Number(frame.offset));
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(1);
    const landed = leaf.findIndex((frame) => Math.abs(Number(frame.offset) - 7 / 19) < 1e-6);
    expect(place(leaf[landed])).toEqual([60, 400]);
    expect(leaf[landed + 1].transform).toBe(leaf[landed].transform);
    // Lying on the table, the shadow is close; in the air it is far.
    expect(place(shadow[landed])[0] - 60).toBeLessThan(5);
    expect(place(shadow[0])[1] + 90).toBeGreaterThan(40);
    expect(place(leaf.at(-1)!)[0]).toBe(-90);
  });
});

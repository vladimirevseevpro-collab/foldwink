import { describe, expect, it } from "vitest";
import { CRANE_FRAMES, deskFrame, pointerToDesk, tiltToDesk } from "../DeskScene";

describe("desk scene parallax mapping", () => {
  it("maps the pointer to [-1, 1] with the centre at 0", () => {
    expect(pointerToDesk(0, 0, 1000, 800)).toEqual({ x: -1, y: -1 });
    expect(pointerToDesk(500, 400, 1000, 800)).toEqual({ x: 0, y: 0 });
    expect(pointerToDesk(1000, 800, 1000, 800)).toEqual({ x: 1, y: 1 });
  });

  it("clamps out-of-window pointers and survives a zero-size viewport", () => {
    expect(pointerToDesk(5000, -300, 1000, 800)).toEqual({ x: 1, y: -1 });
    expect(pointerToDesk(10, 10, 0, 0)).toEqual({ x: 0, y: 0 });
  });

  it("treats a phone held at 45° as centre and clamps strong tilts", () => {
    expect(tiltToDesk(0, 45)).toEqual({ x: 0, y: 0 });
    expect(tiltToDesk(90, 180)).toEqual({ x: 1, y: 1 });
    expect(tiltToDesk(-90, -30)).toEqual({ x: -1, y: -1 });
  });

  it("picks the crane turntable frame from the horizontal offset", () => {
    expect(deskFrame(-1)).toBe(0);
    expect(deskFrame(0)).toBe(Math.floor(CRANE_FRAMES / 2));
    expect(deskFrame(1)).toBe(CRANE_FRAMES - 1);
    expect(deskFrame(7)).toBe(CRANE_FRAMES - 1);
  });
});

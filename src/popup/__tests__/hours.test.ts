import { describe, expect, it } from "vitest";
import { hoursAt } from "../hours";

const at = (month: number, hour: number, zone = "Europe/Berlin") =>
  hoursAt(new Date(2027, month - 1, 15, hour), zone);

describe("hours of the book", () => {
  it("is dark at midnight and light at noon all year", () => {
    for (let month = 1; month <= 12; month++) {
      expect(at(month, 0).night).toBe(1);
      expect(at(month, 12).night).toBe(0);
      expect(at(month, 23).night).toBe(1);
    }
  });

  it("gets dark earlier in winter than in summer", () => {
    expect(at(1, 20).night).toBe(1);
    expect(at(7, 20).night).toBe(0);
  });

  it("follows the seasons of both hemispheres", () => {
    expect([12, 2, 3, 6, 9, 11].map((m) => at(m, 12).season)).toEqual([
      "winter",
      "winter",
      "spring",
      "summer",
      "autumn",
      "autumn",
    ]);
    expect(at(1, 12, "Australia/Sydney").season).toBe("summer");
    expect(at(7, 12, "America/Santiago").season).toBe("winter");
  });
});

/**
 * Object Name : temporaryStorage.test.ts
 * Description : Storage that lasts until the game is closed
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * A blocked storage is replaced, a full one that can still be read is not.
 */
import { expect, it } from "vitest";
import { isUsable, memoryStorage } from "../temporaryStorage";

const refuse = () => {
  throw new Error("blocked");
};

it("tells a blocked storage from a full one", () => {
  const working = memoryStorage();
  const full = { ...memoryStorage(), length: 3, setItem: refuse };
  const sealed = { ...memoryStorage(), length: 0, setItem: refuse };
  expect(isUsable(() => working)).toBe(true);
  expect(working.length).toBe(0);
  expect(isUsable(() => full)).toBe(true);
  expect(isUsable(() => sealed)).toBe(false);
  expect(isUsable(() => null)).toBe(false);
  expect(isUsable(refuse)).toBe(false);
});

it("behaves like a browser storage", () => {
  const storage = memoryStorage();
  storage.setItem("a", "1");
  storage.setItem("b", "2");
  expect([storage.length, storage.key(1), storage.getItem("a")]).toEqual([2, "b", "1"]);
  storage.removeItem("a");
  expect(storage.getItem("a")).toBeNull();
  storage.clear();
  expect(storage.length).toBe(0);
});

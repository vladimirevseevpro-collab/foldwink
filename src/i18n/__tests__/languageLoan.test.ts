/**
 * Object Name : languageLoan.test.ts
 * Description : The language borrowed for a duel
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The own language always comes back, unless its puzzles cannot be loaded.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const load = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("../../puzzles/byLang", () => ({ ensureLangLoaded: load }));

const saved = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
});

const { borrowLanguage, returnLanguage } = await import("../languageLoan");
const { getLangSync, useLangStore } = await import("../useLanguage");

describe("language loan", () => {
  beforeEach(() => {
    saved.clear();
    load.mockReset().mockResolvedValue(undefined);
    useLangStore.getState().setLang("de");
  });

  it("gives the own language back after the duel", async () => {
    borrowLanguage("ru");
    expect(getLangSync()).toBe("ru");
    await returnLanguage();
    expect(getLangSync()).toBe("de");
    expect(load).toHaveBeenCalledWith("de");
  });

  it("remembers the first language through several duels", async () => {
    borrowLanguage("ru");
    borrowLanguage("en");
    await returnLanguage();
    expect(getLangSync()).toBe("de");
  });

  it("has nothing to return after a duel in the own language", async () => {
    borrowLanguage("ru");
    borrowLanguage("de");
    expect(getLangSync()).toBe("de");
    await returnLanguage();
    expect(load).not.toHaveBeenCalled();
  });

  it("keeps the borrowed language offline and tries again later", async () => {
    borrowLanguage("ru");
    load.mockRejectedValueOnce(new Error("offline"));
    await returnLanguage();
    expect(getLangSync()).toBe("ru");
    await returnLanguage();
    expect(getLangSync()).toBe("de");
  });

  it("does not interrupt a duel that started meanwhile", async () => {
    borrowLanguage("ru");
    let loaded = () => {};
    load.mockReturnValueOnce(new Promise<void>((resolve) => (loaded = resolve)));
    const returning = returnLanguage();
    borrowLanguage("en");
    loaded();
    await returning;
    expect(getLangSync()).toBe("en");
  });
});

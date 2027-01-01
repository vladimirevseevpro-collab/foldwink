/**
 * Object Name : useLanguage.test.ts
 * Description : The chosen language without a working storage
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Puzzles ask getLangSync, the screen asks the store: both must always agree.
 */
import { expect, it, vi } from "vitest";

it("keeps the chosen language when it cannot be saved", async () => {
  vi.stubGlobal("navigator", { language: "de-DE" });
  const blocked = () => {
    throw new Error("blocked");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  const { getLangSync, useLangStore } = await import("../useLanguage");
  expect(getLangSync()).toBe("de");
  useLangStore.getState().setLang("ru");
  expect(useLangStore.getState().lang).toBe("ru");
  expect(getLangSync()).toBe("ru");
});

/**
 * Object Name : no-storage-qa.mjs
 * Description : Playing where the browser may not save anything
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Private windows and apps that embed the game can block every storage. The
 * chosen language, the result screen and the progress still have to last while
 * the game stays open.
 */
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { BASE_URL, runCases } from "./lib/harness.mjs";

const json = async (path) => JSON.parse(await readFile(path, "utf8"));

async function readAll(dir) {
  const files = (await readdir(resolve(dir))).filter((name) => name.endsWith(".json"));
  return Promise.all(files.map((name) => json(resolve(dir, name))));
}

const POOL = { en: "puzzles/pool", de: "puzzles/de/pool", ru: "puzzles/ru/pool" };
const today = new Date().toLocaleDateString("sv");
const schedules = await readAll("puzzles/manifests");

async function dailyOf(language) {
  const entry = schedules
    .filter((manifest) => manifest.language === language)
    .flatMap((manifest) => manifest.entries ?? [])
    .find((item) => item.date === today);
  return (await readAll(POOL[language])).find((puzzle) => puzzle.id === entry.puzzleId);
}

/** Browsers refuse in two ways: reading throws, or there is nothing to read. */
async function blockStorage(page, how = "throws") {
  await page.addInitScript((how) => {
    for (const name of ["localStorage", "sessionStorage", "indexedDB"]) {
      Object.defineProperty(window, name, {
        configurable: true,
        get() {
          if (how === "missing") return undefined;
          throw new window.DOMException("blocked", "SecurityError");
        },
      });
    }
    Object.defineProperty(navigator, "language", { get: () => "de-DE" });
  }, how);
}

const choose = (page, code) => page.getByRole("button", { name: code, exact: true }).click();
const title = (page, text) =>
  page.locator("header h1", { hasText: text }).waitFor({ timeout: 5_000 });

async function leaveGame(page) {
  await page.getByTestId("game-back-sticky").click();
  await page.getByTestId("game-back-sticky").click();
  await page.getByTestId("menu-today-card").waitFor();
}

async function toMenu(page) {
  await page.goto(BASE_URL);
  // A tap skips the opening scene, where there is one.
  await page.getByTestId("onboarding").waitFor({ timeout: 20_000 });
  await page.getByRole("button", { name: "Überspringen" }).click();
  await leaveGame(page);
}

await runCases("no-storage", [
  ...["throws", "missing"].map((how) => ({
    name: `the chosen language also picks the puzzles (storage ${how})`,
    viewport: { width: 390, height: 844 },
    fn: async ({ page }) => {
      await blockStorage(page, how);
      await toMenu(page);
      for (const language of ["ru", "en", "de", "ru"]) {
        await choose(page, language.toUpperCase());
        await page.waitForFunction((code) => document.documentElement.lang === code, language);
        await page.getByTestId("menu-daily-action").click();
        await title(page, (await dailyOf(language)).title);
        await leaveGame(page);
      }
    },
  })),
  {
    name: "a win opens its result and counts until the game is closed",
    viewport: { width: 390, height: 844 },
    fn: async ({ page }) => {
      await blockStorage(page);
      await toMenu(page);
      const daily = await dailyOf("de");
      await page.getByTestId("menu-daily-action").click();
      for (const group of daily.groups) {
        for (const item of group.items) {
          await page.locator(`button[aria-label="${item}"]`).first().click();
        }
        await page.getByRole("button", { name: "Bestätigen", exact: true }).click();
      }
      await page.getByTestId("result-screen").waitFor({ timeout: 5_000 });
      await page.getByTestId("result-cta-stack").getByRole("button").first().click();
      await page.getByTestId("menu-storage-note").waitFor();
      const action = await page.getByTestId("menu-daily-action").innerText();
      if (!action.includes("Nochmal")) throw new Error(`the Daily is not done: ${action}`);
    },
  },
  {
    name: "a duel in another language gives the own one back",
    viewport: { width: 390, height: 844 },
    fn: async ({ page }) => {
      await blockStorage(page);
      const payload = {
        v: 2,
        kind: "official-challenge",
        puzzle: {
          language: "ru",
          puzzleId: "ru-0129",
          lineageId: "ru-0129",
          contentVersion: "catalog-2026-09-v1",
        },
        rulesVersion: 1,
        creatorResult: { result: "win", mistakesUsed: 1, winkUsed: false },
      };
      const token = Buffer.from(JSON.stringify(payload)).toString("base64url");
      await page.goto(`${BASE_URL}#c=${token}`);
      await title(page, "Морской словарь");
      await leaveGame(page);
      await page.waitForFunction(() => document.documentElement.lang === "de");
      await page.getByTestId("menu-daily-action").click();
      await title(page, (await dailyOf("de")).title);
    },
  },
]);

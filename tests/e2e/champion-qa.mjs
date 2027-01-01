/**
 * Object Name : champion-qa.mjs
 * Description : The Champion deck in the browser
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The deck stays shut until three Master wins, then deals its ten boards in
 * order in every language. Words fit on a phone, explanations follow the game,
 * a missed board comes back after the new ones.
 */
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runCases, seedLocalStorage, stubStats, waitForMenu, BASE_URL } from "./lib/harness.mjs";

const SHOTS = process.env.FOLDWINK_SHOTS;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const shot = (page, name, fullPage = false) =>
  SHOTS ? page.screenshot({ path: resolve(SHOTS, `${name}.png`), fullPage }) : undefined;
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};
const PHONE = { width: 390, height: 844 };
let submitLabel = "";
const SUBMIT = { en: "Submit", ru: "Подтвердить", de: "Bestätigen" };

const deck = (language) =>
  Promise.all(
    Array.from({ length: 10 }, async (_, index) => {
      const number = `99${String(index + 1).padStart(2, "0")}`;
      const file =
        language === "en"
          ? `puzzles/pool/puzzle-${number}.json`
          : `puzzles/${language}/pool/${language}-${number}.json`;
      return JSON.parse(await readFile(file, "utf8"));
    }),
  );

async function open(page, language, hardWins, solved = []) {
  await seedLocalStorage(page, {
    "foldwink:onboarded": true,
    "foldwink:lang": language,
    "foldwink:stats": {
      ...stubStats({ wins: 11 + hardWins, mediumWins: 6 }),
      hardWins,
      solvedPuzzleIds: solved,
    },
  });
  await page.goto(BASE_URL);
  await waitForMenu(page);
}

async function guess(page, words) {
  for (const word of words) await page.locator(`button[aria-label="${word}"]`).click();
  await page.getByRole("button", { name: submitLabel, exact: true }).click();
  await page.waitForTimeout(80);
}

const title = (page, text) => page.locator("header h1", { hasText: text }).waitFor();

await runCases("champion", [
  {
    name: "shows nothing before Master opens and a shut deck before three Master wins",
    viewport: PHONE,
    fn: async ({ page }) => {
      await open(page, "ru", 1);
      const champion = page.getByTestId("menu-practice-champion");
      check(await champion.isDisabled(), "the deck is open too early");
      await page.getByText("Ещё 2 победы на «Мастере»").waitFor();
      await shot(page, "menu-locked", true);
    },
  },
  ...["ru", "de", "en"].map((language) => ({
    name: `${language}: ten boards in order, every word fits, explanations follow`,
    viewport: language === "de" ? { width: 360, height: 740 } : PHONE,
    fn: async ({ page, consoleErrors }) => {
      submitLabel = SUBMIT[language];
      const boards = await deck(language);
      await open(page, language, 3);
      await page.getByTestId("menu-practice-hard").waitFor();
      await shot(page, `${language}-menu`, true);
      await page.getByTestId("menu-practice-champion").click();
      for (const [index, board] of boards.entries()) {
        await title(page, board.title);
        await page.waitForTimeout(450);
        const cut = await page.evaluate(
          (words) =>
            words.filter((word) => {
              const card = document.querySelector(`button[aria-label="${word}"]`);
              const box = card.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(card);
              return [...range.getClientRects()].some(
                (text) => text.width > 0 && (text.left < box.left - 1 || text.right > box.right + 1),
              );
            }),
          board.groups.flatMap((group) => group.items),
        );
        check(cut.length === 0, `${board.id} words leave their cards: ${cut}`);
        if (index === 3 || index === 5) await shot(page, `${language}-board-${index + 1}`);
        if (index === 0) {
          // The first board gets away: four wrong guesses.
          for (let row = 0; row < 4; row += 1) {
            await guess(page, board.groups.map((group) => group.items[row]));
            const clear = page.getByRole("button", { name: /^(Clear|Снять выбор|Auswahl löschen)$/u });
            if (row < 3 && (await clear.count())) await clear.first().click();
          }
        } else {
          for (const group of board.groups) await guess(page, group.items);
        }
        await page.getByTestId("result-screen").waitFor();
        check(
          (await page.getByTestId("result-group-note").count()) ===
            board.groups.filter((group) => group.note).length,
          `${board.id} has no explanations`,
        );
        if (index === 3) {
          await page.waitForTimeout(900);
          await shot(page, `${language}-result`, true);
        }
        await page.getByTestId("result-next-puzzle").click();
      }
      await title(page, boards[0].title);
      check(consoleErrors.length === 0, consoleErrors.join("; "));
    },
  })),
]);

/**
 * Object Name : owl-and-seam-qa.mjs
 * Description : The Owl fight and the Golden Seam in the browser
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Plays the whole night: shared mistakes, a lost night, a reload in the middle,
 * the victory and the ability it leaves, which is then used in a game.
 */
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import { runCases, seedLocalStorage, stubStats, BASE_URL } from "./lib/harness.mjs";

const SHOTS = process.env.FOLDWINK_SHOTS;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const shot = (page, name) =>
  SHOTS ? page.screenshot({ path: resolve(SHOTS, `${name}.png`) }) : undefined;

const NIGHT = [
  [
    ["Bat", "Badger", "Moth", "Firefly"],
    ["Lantern", "Candle", "Beacon", "Torch"],
    ["Fort", "Mid", "Over", "Good"],
    ["Nocturne", "Lullaby", "Serenade", "Ballad"],
  ],
  [
    ["Barn", "Snowy", "Tawny", "Screech"],
    ["Stable", "Silo", "Shed", "Coop"],
    ["Scales", "Twins", "Archer", "Crab"],
    ["Fin", "Gill", "Tail", "Bone"],
  ],
  [
    ["Hand", "Pendulum", "Dial", "Cuckoo"],
    ["Robin", "Wren", "Lark", "Thrush"],
    ["Shoulder", "Elbow", "Wrist", "Palm"],
    ["Needle", "Thimble", "Thread", "Patch"],
  ],
];

const check = (condition, message) => {
  if (!condition) throw new Error(message);
};

async function pick(page, words) {
  const modal = page.getByTestId("owl-modal");
  for (const word of words) {
    await modal.getByRole("button", { name: word, exact: true }).click();
  }
  await modal.getByRole("button", { name: "Submit", exact: true }).click();
  await page.waitForTimeout(60);
}

async function miss(page, board, row) {
  await pick(
    page,
    board.map((group) => group[row]),
  );
  await page.getByTestId("owl-modal").getByRole("button", { name: "Clear", exact: true }).click();
}

async function solveBoard(page, board) {
  for (const group of board) await pick(page, group);
}

const steps = (page) => page.getByTestId("owl-figure").getAttribute("data-steps");
const waitForSteps = (page, count) =>
  page.locator(`[data-testid="owl-figure"][data-steps="${count}"]`).waitFor();
/** The cards of the next board are on the table. */
const waitForBoard = (page, board) =>
  page
    .getByTestId("owl-modal")
    .getByRole("button", { name: board[0][0], exact: true })
    .waitFor();

async function seed(page, solved, keys) {
  const stats = {
    ...stubStats({ wins: solved }),
    solvedPuzzleIds: Array.from({ length: solved }, (_, index) => `seed-${index}`),
  };
  await seedLocalStorage(page, {
    "foldwink:onboarded": true,
    "foldwink:stats": stats,
    "foldwink:archivistProfile": {
      version: 2,
      level: 1,
      xp: 1500,
      consumedRewardKeys: keys,
      rewardReceipts: {},
    },
  });
}

await runCases("owl-and-seam", [
  {
    name: "the owl is heard of after the fox and comes closer, but does not open early",
    viewport: { width: 390, height: 844 },
    fn: async ({ page }) => {
      await seed(page, 9, ["boss:fox"]);
      await page.goto(BASE_URL);
      const owl = page.getByTestId("menu-owl");
      await owl.waitFor({ timeout: 20_000 });
      check((await owl.getAttribute("data-arrived")) === "false", "the owl arrived too early");
      await shot(page, "owl-menu-near");
      await owl.click({ position: { x: 86, y: 46 } });
      check((await page.getByTestId("owl-modal").count()) === 0, "the fight opened too early");
    },
  },
  {
    name: "nobody hears of the owl while the fox is awake",
    fn: async ({ page }) => {
      await seed(page, 30, []);
      await page.goto(BASE_URL);
      await page.getByTestId("menu-fox").waitFor({ timeout: 20_000 });
      check((await page.getByTestId("menu-owl").count()) === 0, "the owl came before its chapter");
    },
  },
  {
    name: "one night of three boards shares four mistakes, survives a reload and leaves the seam",
    viewport: { width: 390, height: 844 },
    fn: async ({ page, consoleErrors }) => {
      await seed(page, 12, ["boss:fox"]);
      await page.goto(BASE_URL);
      await page.getByTestId("menu-owl").waitFor({ timeout: 20_000 });
      await shot(page, "owl-menu");
      await page.getByTestId("menu-owl").click();
      const modal = page.getByTestId("owl-modal");
      await modal.waitFor();
      const used = () => modal.getByRole("status", { name: /mistake/iu }).getAttribute("aria-label");

      // A lost night: two mistakes on the first board, two on the second.
      await miss(page, NIGHT[0], 0);
      await miss(page, NIGHT[0], 1);
      const twoUsed = await used();
      await solveBoard(page, NIGHT[0]);
      await waitForBoard(page, NIGHT[1]);
      check((await used()) === twoUsed, "the mistakes were forgotten between the boards");
      await modal.getByText("The night goes on. So do the mistakes.").waitFor();
      await page.waitForTimeout(900);
      await shot(page, "owl-second-board");
      await miss(page, NIGHT[1], 0);
      await pick(
        page,
        NIGHT[1].map((group) => group[1]),
      );
      await page.getByTestId("owl-retry-button").click();
      await waitForBoard(page, NIGHT[0]);
      check((await steps(page)) === "0", "the night did not start over");

      await solveBoard(page, NIGHT[0]);
      await waitForBoard(page, NIGHT[1]);
      await pick(page, NIGHT[1][2]);
      await page.waitForTimeout(400);
      await page.reload();
      await page.getByTestId("menu-owl").click();
      await waitForSteps(page, 5);
      for (const index of [0, 1, 3]) await pick(page, NIGHT[1][index]);
      await waitForBoard(page, NIGHT[2]);
      await solveBoard(page, NIGHT[2]);
      await page.getByTestId("owl-completed-view").waitFor();
      await page.getByTestId("owl-gift").waitFor();
      await page.waitForTimeout(1500);
      await shot(page, "owl-end");
      await modal.getByRole("button", { name: "Back to the desk" }).click();
      check(consoleErrors.length === 0, consoleErrors.join("; "));
    },
  },
  {
    name: "the seam wakes with a mistake, mends it and takes the one move of the game",
    viewport: { width: 390, height: 844 },
    fn: async ({ page }) => {
      await seed(page, 12, ["boss:fox", "boss:owl"]);
      await page.goto(BASE_URL);
      await page.getByTestId("menu-practice-medium").click({ timeout: 20_000 });
      const seam = page.getByTestId("game-seam");
      await seam.waitFor();
      check((await seam.getAttribute("data-state")) === "resting", "the seam was awake too early");

      const cards = page.locator("[role=grid] [data-key]");
      await page.waitForTimeout(1200);
      const words = await cards.evaluateAll((list) => list.map((card) => card.dataset.key));
      const submit = page.getByRole("button", { name: "Submit", exact: true });
      const dots = page.getByRole("status", { name: /mistake/iu });
      const before = await dots.getAttribute("aria-label");
      // Some quartet of the first five words is wrong, whatever the puzzle is.
      for (const skip of [4, 3]) {
        await page.getByRole("button", { name: "Clear", exact: true }).click().catch(() => {});
        for (const [index, word] of words.slice(0, 5).entries()) {
          if (index !== skip) await page.locator(`[data-key="${word}"]`).click();
        }
        await submit.click();
        await page.waitForTimeout(600);
        if ((await dots.getAttribute("aria-label")) !== before) break;
      }
      check((await seam.getAttribute("data-state")) === "ready", "a mistake did not wake the seam");
      await shot(page, "seam-ready");
      await seam.click();
      await page.getByTestId("mended-mistake").waitFor();
      check((await dots.getAttribute("aria-label")) === before, "the mistake still counts");
      check((await seam.getAttribute("data-state")) === "spent", "the seam can be used twice");
      check(
        (await page.getByTestId("game-ember").getAttribute("data-state")) === "spent",
        "two moves in one game",
      );
      await page.waitForTimeout(500);
      await shot(page, "seam-mended");
    },
  },
]);

/**
 * Object Name : quick-taps-qa
 * Description : Two quick taps must always select two cards
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * Cards once glided in from stale places after the first tap, and a press on a
 * card's rim was lost when the card tilted away. Both dropped the second tap.
 */
import {
  BASE_URL,
  runCases,
  seedDismissedOnboarding,
  startEasyPractice,
  waitForMenu,
} from "./lib/harness.mjs";

const selected = (page) => page.locator('[data-key][aria-pressed="true"]').count();

function quickTaps(name, touch) {
  return {
    name,
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 844 },
    fn: async ({ page }) => {
      await seedDismissedOnboarding(page);
      await page.goto(BASE_URL);
      await waitForMenu(page);
      await startEasyPractice(page);
      await page.waitForTimeout(1500);
      const cards = page.locator("[data-key]");
      const cells = [];
      for (let i = 0; i < 16; i += 1) cells.push(await cards.nth(i).boundingBox());

      // The middle, then points 2 px inside each corner.
      const spots = [null, [0, 0], [1, 0], [0, 1], [1, 1]];
      const lost = [];
      for (const spot of spots) {
        for (let first = 0; first < 8; first += 1) {
          for (const index of [first, first + 5]) {
            const { x, y, width, height } = cells[index];
            await page.mouse.move(
              spot ? x + 2 + spot[0] * (width - 4) : x + width / 2,
              spot ? y + 2 + spot[1] * (height - 4) : y + height / 2,
            );
            await page.mouse.down();
            await page.waitForTimeout(spot ? 40 : 0);
            await page.mouse.up();
          }
          await page.waitForTimeout(60);
          if ((await selected(page)) !== 2) lost.push(`${first}+${first + 5} at ${spot ?? "middle"}`);
          await page.evaluate(() => {
            for (const card of document.querySelectorAll('[data-key][aria-pressed="true"]'))
              card.click();
          });
          await page.waitForTimeout(60);
        }
      }
      if (lost.length > 0) throw new Error(`${lost.length} of 40 pairs lost a tap: ${lost.join("; ")}`);
    },
  };
}

await runCases("quick-taps", [
  quickTaps("narrow board keeps both quick taps", true),
  quickTaps("wide board keeps both quick taps", false),
]);

import { expect, FUND, test } from "./site";

/** Each page, and whether it draws charts. */
const PAGES: [path: string, charts: boolean][] = [
  ["", true],
  ["explore/", true],
  [FUND, true],
  [`${FUND}performance/`, true],
  [`${FUND}risk/`, true],
  [`${FUND}peers/`, true],
  [`${FUND}portfolio/`, true],
  [`${FUND}drivers/`, true],
  [`${FUND}flows/`, true],
  ["lab/", true],
  ["compare/", true],
  ["industry/", true],
  ["methods/", false],
  ["ask/", false],
  ["category/flexi-cap/", false],
  ["about/", false],
  ["contact/", false],
  ["privacy/", false],
];

for (const [path, charts] of PAGES) {
  test(`/${path} loads and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    if (charts) await expect(page.locator("main svg text").first()).toBeAttached();

    // Scroll through, so charts further down load too.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await expect(page.getByText(/^Loading /)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "wider than the screen").toBeLessThanOrEqual(0);
  });
}

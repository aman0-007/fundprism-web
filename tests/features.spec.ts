import { expect, FUND, test } from "./site";

test("shortlist: star, keep after a reload, compare, remove", async ({ page }) => {
  await page.goto("explore/");
  const stars = page.getByRole("button", { name: /^Add .+ to your shortlist$/ });
  const list = page.locator("section", { has: page.getByRole("heading", { name: "Your shortlist" }) });
  await stars.first().click();
  await stars.first().click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.reload();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await list.getByRole("link", { name: "Compare them" }).click();
  await expect(page).toHaveURL(/compare\/\?f=[^,]+,[^,]+$/);
  await page.goBack();
  await list.getByRole("button").first().click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
});

test("rankings: change category and sort by another period", async ({ page }) => {
  await page.goto("explore/");
  await page.getByRole("button", { name: "Small Cap", exact: true }).click();
  const board = page.getByRole("region", { name: /^Rankings by period/ });
  await expect(board.getByRole("button", { name: /Small Cap Fund, 1Y/ }).first()).toBeAttached();
  await board.getByRole("button", { name: "5Y", exact: true }).click();
  await expect(board.locator("[aria-sort]")).toContainText("5Y");
  await expect(board.locator("[aria-sort]")).toBeInViewport();
});

test("rankings: phones start with 15 funds", async ({ page, isMobile }) => {
  test.skip(!isMobile, "desktops show every fund");
  await page.goto("explore/");
  const rows = page.getByRole("region", { name: /^Rankings by period/ }).locator("tbody tr:visible");
  await expect(rows).toHaveCount(15);
  await page.getByRole("button", { name: /^Show all \d+ funds$/ }).first().click();
  expect(await rows.count()).toBeGreaterThan(15);
});

test("switch to another fund", async ({ page }) => {
  await page.goto(FUND);
  await page.getByRole("button", { name: /^Switch( fund.*)?$/ }).filter({ visible: true }).click();
  await page.locator("dialog[open] input").fill("hdfc flexi");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/hdfc-flexi-cap/);
});

test("a figure shows its working", async ({ page }) => {
  await page.goto(`${FUND}risk/`);
  await page.locator(".evidence-value").first().click();
  await expect(page.locator("dialog.evidence-panel[open]")).toBeVisible();
});

test("Fund Lab: every calculation gives a result", async ({ page, isMobile }) => {
  await page.goto("lab/");
  const choice = page.locator("select").first();
  const answer = isMobile ? page.locator("#lab-answer") : page.locator("main");
  for (const value of await choice.locator("option").evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value))) {
    await choice.selectOption(value);
    await expect(answer, value).toContainText(/\d/);
    await expect(page.locator("main"), value).not.toContainText(/NaN|Infinity|undefined/);
  }
});

test("Fund Lab: a new amount changes the result", async ({ page, isMobile }) => {
  await page.goto("lab/");
  const answer = page.locator(isMobile ? "#lab-answer" : "main");
  await expect(answer).toContainText("₹");
  const before = await answer.innerText();
  await page.getByRole("form", { name: "Choices" }).locator("input").first().fill("25000");
  await page.keyboard.press("Tab");
  await expect.poll(() => answer.innerText()).not.toBe(before);
});

test("Ask Prism answers with the right fund", async ({ page }) => {
  await page.goto(`ask/?q=${encodeURIComponent("sharpe of hdfc flexi cap")}`);
  await expect(page.getByRole("heading", { name: "Sharpe ratio of HDFC Flexi Cap" })).toBeVisible();
});

test("Ask Prism answers for one year", async ({ page }) => {
  await page.goto(`ask/?q=${encodeURIComponent("Which flexi cap funds fell least in 2020")}`);
  await expect(page.getByRole("heading", { name: "Flexi Cap funds, smallest fall in 2020 first" })).toBeVisible();
  await page.goto(`ask/?q=${encodeURIComponent("Best small cap fund in 2023")}`);
  await expect(page.getByRole("heading", { name: "Small Cap funds, highest return in 2023 first" })).toBeVisible();
});

test("fund search hands a question to Ask Prism", async ({ page }) => {
  for (const start of ["", "ask/"]) {
    await page.goto(start);
    await page.getByRole("button", { name: "Search funds" }).first().click();
    await page.getByRole("combobox").fill("cheapest small cap funds");
    await page.getByRole("option", { name: /^Ask Prism/ }).click();
    await expect(page.getByRole("heading", { name: "Small Cap funds, cheapest first" })).toBeVisible();
  }
});

test("the tab icon is there for browsers that ask for it by its old name", async ({ request }) => {
  expect((await request.get("favicon.ico")).status()).toBe(200);
});

test("the theme button changes the theme and is remembered", async ({ page }) => {
  await page.goto("");
  const theme = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await theme();
  await page.getByRole("button", { name: /light and dark theme/ }).click();
  await expect.poll(theme).not.toBe(before);
  const after = await theme();
  await page.reload();
  expect(await theme()).toBe(after);
});

test("about: each stage shows its own figure", async ({ page }) => {
  await page.goto("about/");
  const stages = page.getByRole("group", { name: "Stages" });
  await stages.getByRole("button", { name: "Checked" }).click();
  await expect(page.getByRole("heading", { name: "Gaps stay gaps" })).toBeVisible();
  await expect(page.getByText(/^\d+ of \d+$/)).toBeVisible();
});

test("contact: the message is carried to GitHub", async ({ page }) => {
  await page.goto("contact/");
  await expect(page.getByRole("button", { name: "Continue on GitHub" })).toBeDisabled();
  await page.getByRole("button", { name: /^Fund, if it is about one/ }).click();
  await page.locator("dialog[open] input").fill("hdfc flexi");
  await page.keyboard.press("Enter");
  await page.getByLabel("Which figure, and what did you expect?").fill("The cost & rank look wrong");
  const link = new URL((await page.getByRole("link", { name: "Continue on GitHub" }).getAttribute("href"))!);
  expect(link.searchParams.get("problem")).toBe("The cost & rank look wrong");
  expect(link.searchParams.get("page")).toContain("/funds/hdfc-flexi-cap/");
});

test("privacy: shows what is saved and removes it", async ({ page }) => {
  await page.goto("explore/");
  await page.getByRole("button", { name: /^Add .+ to your shortlist$/ }).first().click();
  await page.goto("privacy/");
  await page.getByRole("button", { name: "Remove shortlist" }).click();
  await expect(page.getByText("Nothing is saved.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

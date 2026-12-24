import { expect, test as base } from "@playwright/test";

/** Every test also fails when a page reports an error. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
      page.on("console", (message) => {
        const file = message.location().url;
        // Chrome sometimes asks for /favicon.ico by itself. The site's icon is icon.svg.
        if (message.type() === "error" && !file.endsWith("/favicon.ico")) errors.push(`${page.url()} ${message.text()} ${file}`);
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const FUND = "funds/parag-parikh-flexi-cap/";

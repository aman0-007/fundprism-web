import { defineConfig } from "@playwright/test";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const url = `http://localhost:4173${base}/`;

/** Opens the built site (/out) in Chrome, on a phone and on a desktop. */
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: url, channel: "chrome", contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: "node tests/server.mjs", url, reuseExistingServer: !process.env.CI },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1366, height: 768 } } },
  ],
});

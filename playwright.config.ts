import { defineConfig, devices } from "@playwright/test";

// Plays the exported web version (npm run build:web → dist/) like a player would, on a phone-sized screen.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure", ...devices["iPhone 13"], browserName: "chromium" },
  webServer: {
    command: "npx serve dist -l 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});

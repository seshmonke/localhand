import { defineConfig, devices } from "@playwright/test";
import { requirePaginationStand } from "./e2e/orders-pagination-safety.js";

const baseURL = await requirePaginationStand(process.env.PLAYWRIGHT_BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["**/orders-pagination*.spec.ts"],
  outputDir: "test-results/orders-pagination",
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/orders-pagination-report.json" }]],
  use: {
    baseURL,
    locale: "ru-RU",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    {
      name: "chromium",
      use: devices["Desktop Chrome"],
    },
  ],
});

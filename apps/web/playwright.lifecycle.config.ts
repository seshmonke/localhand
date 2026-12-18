import { defineConfig, devices } from "@playwright/test";

/**
 * Browser e2e for the 08 manual delivery lifecycle. Flags are compile-time Vite
 * variables, so this config starts its own dev servers with the lifecycle flags
 * on (:5174 files off, :5175 files on). The API on :3000 must be started
 * separately without DELIVERY_PROVIDER (manual-only stack) and with the fake
 * payments provider; see apps/web/e2e/README.md.
 *
 * Run:
 *   pnpm --filter @localhand/web test:e2e:lifecycle
 *
 * The default `pnpm test:e2e` suite skips the flags-on tests and keeps the
 * flags-off axe scan.
 */
const baseURL = "http://127.0.0.1:5174";
process.env.PLAYWRIGHT_BASE_URL = baseURL;
process.env.LIFECYCLE_UI_FLAGS = "on";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

const viteEnv = {
  VITE_BUYER_CONFIRM_DELIVERED_ENABLED: "false",
  VITE_MANUAL_DELIVERY_ACK_ENABLED: "true",
  VITE_SELLER_DELIVER_ACTIONS_ENABLED: "true",
};

export default defineConfig({
  testDir: "./e2e",
  testMatch: [
    "**/lifecycle-flow.spec.ts",
    "**/lifecycle-a11y.spec.ts",
    "**/order-detail-a11y.spec.ts",
  ],
  outputDir: "test-results/lifecycle",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "ru-RU",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  webServer: [
    {
      command: "pnpm exec vite --port 5174 --strictPort --bypass-lock",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        ...viteEnv,
        VITE_MANUAL_EVIDENCE_FILES_ENABLED: "false",
      },
    },
    {
      command: "pnpm exec vite --port 5175 --strictPort --bypass-lock",
      url: "http://127.0.0.1:5175",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        ...viteEnv,
        VITE_MANUAL_EVIDENCE_FILES_ENABLED: "true",
      },
    },
  ],
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
  ],
});

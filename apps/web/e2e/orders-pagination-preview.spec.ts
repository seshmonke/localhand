import { expect, test, type Page } from "@playwright/test";
import { BASE_URL, seedBrowserSession } from "./helpers.js";
import {
  createPaginationFixtures,
  expectRenderedOrders,
  PAGE_SIZE,
  ROLES,
} from "./orders-pagination-helpers.js";

const RUNS = 5;
const BUDGET_MS = 2_500;
const CPU_RATE = 4;
const NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8),
  uploadThroughput: Math.round((750 * 1024) / 8),
  connectionType: "cellular4g",
} as const;

async function observeLcp(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let lcp = 0;
        const observer = new PerformanceObserver((entries) => {
          for (const entry of entries.getEntries()) lcp = entry.startTime;
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
        window.setTimeout(() => {
          observer.disconnect();
          resolve(Math.round(lcp));
        }, 500);
      }),
  );
}

test("lab LCP and real orders on both cursor preview routes", async ({
  browser,
  request,
}, testInfo) => {
  test.slow();
  // Match perf.spec.ts: enforce the gate on preview, not on dev's module graph.
  const enforced = new URL(BASE_URL).port === "4173" || process.env.PERF_ENFORCE === "1";
  const fixtures = await createPaginationFixtures(request);
  const results = [];

  for (const role of ["buyer", "seller"] as const) {
    const config =
      role === "buyer"
        ? {
            viewport: { width: 390, height: 844 },
            deviceScaleFactor: 2,
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1440, height: 900 } };
    const context = await browser.newContext({ baseURL: BASE_URL, locale: "ru-RU", ...config });
    try {
      const fixture = fixtures[role];
      await seedBrowserSession(context, fixture.session, null);
      const page = await context.newPage();
      const url = `${ROLES[role].list}?cursor=${fixture.nextCursor}`;
      const expected = fixture.ids.slice(PAGE_SIZE);
      // Same warm-up and CDP profile as perf.spec.ts; no real images.
      await page.goto(url, { waitUntil: "load" });
      await expectRenderedOrders(page, role, expected);
      const client = await context.newCDPSession(page);
      await client.send("Network.enable");
      await client.send("Network.emulateNetworkConditions", NETWORK);
      await client.send("Emulation.setCPUThrottlingRate", { rate: CPU_RATE });

      const runs: number[] = [];
      for (let run = 0; run < RUNS; run++) {
        const response = await page.goto(url, { waitUntil: "load" });
        expect(response?.status(), `${role} HTML status`).toBe(200);
        await expect(page).toHaveURL(url);
        await expectRenderedOrders(page, role, expected);
        runs.push(await observeLcp(page));
      }
      const p75 = [...runs].sort((a, b) => a - b)[Math.ceil(RUNS * 0.75) - 1]!;
      results.push({ role, url, viewport: config.viewport, runs, p75 });
    } finally {
      await context.close();
    }
  }

  await testInfo.attach("lcp-orders-pagination.json", {
    body: JSON.stringify(
      {
        kind: "local preview lab; not field or external deployment",
        base: BASE_URL,
        browser: `headless Chromium ${browser.version()}`,
        profile: { ...NETWORK, cpuRate: CPU_RATE, images: "placeholders" },
        budget: { enforced, limitMs: BUDGET_MS },
        results,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });
  for (const { role, runs, p75 } of results) {
    expect
      .soft(
        runs.every((sample) => sample > 0),
        `${role} LCP entries`,
      )
      .toBe(true);
    if (enforced) expect.soft(p75, `${role} preview lab p75`).toBeLessThan(BUDGET_MS);
  }
});

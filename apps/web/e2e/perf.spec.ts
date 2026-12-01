import { writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  BASE_URL,
  cartStateFor,
  createPublishedCatalog,
  DEFAULT_DIMENSIONS,
  findDeliveryOrigin,
  findDeliveryPoint,
  loginViaApi,
  seedBrowserSession,
  uniquePhone,
  type ApiSession,
  type CatalogFixture,
} from "./helpers.js";
import { createPaidDeliveryOrder } from "./payments-helpers.js";
import {
  createManualLifecycleFixture,
  deliveryProviderAvailable,
  prepareManualDeliveryReady,
} from "./lifecycle-helpers.js";

const RUNS = 5;
const LAB_LCP_BUDGET_MS = 2_500;

/**
 * The budget is a gate only for the built preview bundle (port 4173) or when
 * PERF_ENFORCE=1 is set explicitly. The unbundled dev server is informational:
 * it is slower by nature and must not hide a preview regression.
 */
function isPreviewOrForced(): boolean {
  if (process.env.PERF_ENFORCE === "1") {
    return true;
  }

  try {
    return new URL(BASE_URL).port === "4173";
  } catch {
    return false;
  }
}

// Lighthouse "mobileSlow4G" preset: 150 ms RTT, 1.6 Mbps down, 750 kbps up,
// 4x CPU slowdown. Applied through Chrome DevTools Protocol for this lab smoke.
// https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md
const SLOW_4G = {
  latency: 150,
  downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8),
  uploadThroughput: Math.round((750 * 1024) / 8),
};
const CPU_THROTTLE_RATE = 4;

type LabLcpResult = {
  url: string;
  runs: number[];
  labP75: number;
};

/**
 * Reads the final largest-contentful-paint entry of the current document via
 * PerformanceObserver. Entries are buffered, so the observer sees paints that
 * happened before it was registered.
 */
async function readLcp(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let largest = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            largest = entry.startTime;
          }
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
        window.setTimeout(() => {
          observer.disconnect();
          resolve(Math.round(largest));
        }, 500);
      }),
  );
}

async function measureLcp(page: Page, url: string): Promise<LabLcpResult> {
  const runs: number[] = [];

  for (let run = 0; run < RUNS; run += 1) {
    await page.goto(url, { waitUntil: "load" });
    const startTime = await readLcp(page);
    expect(startTime, `LCP entry on ${url} run ${run + 1}`).toBeGreaterThan(0);
    runs.push(startTime);
  }

  const sorted = [...runs].sort((left, right) => left - right);
  const labP75 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.75) - 1)] ?? 0;
  return { url, runs, labP75 };
}

async function enableLabThrottling(page: Page): Promise<void> {
  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: SLOW_4G.latency,
    downloadThroughput: SLOW_4G.downloadThroughput,
    uploadThroughput: SLOW_4G.uploadThroughput,
    connectionType: "cellular4g",
  });
  await client.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE_RATE });
}

/**
 * Lab smoke only, not a field Core Web Vitals measurement:
 * - loopback dev/preview stack, headless Chromium;
 * - CDP Slow 4G (150 ms RTT, 1.6 Mbps down / 750 kbps up) and 4x CPU;
 * - no real product images, only placeholder blocks;
 * - one machine and five navigations per page.
 *
 * The 2.5 s budget is enforced on preview (port 4173) or with PERF_ENFORCE=1;
 * the unbundled dev server is informational. These numbers are not field p75
 * and do not prove the DoD "average mobile" budget; field p75 needs RUM or
 * real-device/Lighthouse field data (backlog P3, owner exception required to
 * close without it).
 */
test("lab LCP smoke on catalog, checkout and lifecycle order pages", async ({
  browser,
  request,
}, testInfo) => {
  test.slow();

  // The lifecycle pages are measured on whichever stack the lab has: with a
  // carrier provider the paid delivery order shows the seller manual-track
  // form; without one the manual track/ship state shows the buyer ack and
  // seller deliver forms. Both are the changed 08 surfaces.
  const hasDelivery = await deliveryProviderAvailable(request);
  let catalog: CatalogFixture;
  let buyer: ApiSession;
  let orderId: number;
  if (hasDelivery) {
    const destination = await findDeliveryPoint(request);
    const origin = await findDeliveryOrigin(request);
    expect(origin.cityCode).not.toBe(destination.cityCode);
    catalog = await createPublishedCatalog(request, undefined, {
      dimensions: DEFAULT_DIMENSIONS,
      deliveryOrigin: {
        cdekCityCode: origin.cityCode,
        cdekCityName: origin.cityName,
        cdekShipmentPoint: origin.pointCode,
      },
    });
    buyer = await loginViaApi(request, uniquePhone());
    orderId = await createPaidDeliveryOrder(request, catalog, buyer);
  } else {
    const fixture = await createManualLifecycleFixture(request);
    catalog = fixture.catalog;
    buyer = fixture.buyer;
    orderId = fixture.orderId;
    await prepareManualDeliveryReady(request, fixture, "RA123456789RU");
  }
  const seller = catalog.seller;

  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "ru-RU",
  });
  const sellerContext = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: 1440, height: 900 },
    locale: "ru-RU",
  });

  try {
    await seedBrowserSession(context, buyer, cartStateFor(catalog));
    await seedBrowserSession(sellerContext, seller, null);
    const page = await context.newPage();
    const sellerPage = await sellerContext.newPage();

    // Warm up the dev server module graph before measuring, so the first run
    // reflects the page and not a cold transform of every module.
    await page.goto("/", { waitUntil: "load" });
    await sellerPage.goto(`/admin/orders/${orderId}`, { waitUntil: "load" });

    // CDP Slow 4G + 4x CPU: still a lab measurement, not field p75.
    await enableLabThrottling(page);
    await enableLabThrottling(sellerPage);

    const catalogLcp = await measureLcp(page, "/");
    const checkoutLcp = await measureLcp(page, "/checkout");
    const orderLcp = await measureLcp(page, `/orders/${orderId}`);
    const adminOrderLcp = await measureLcp(sellerPage, `/admin/orders/${orderId}`);

    const enforceBudget = isPreviewOrForced();
    const results = [catalogLcp, checkoutLcp, orderLcp, adminOrderLcp];

    const budget = {
      limit_ms: LAB_LCP_BUDGET_MS,
      enforced: enforceBudget,
      target: enforceBudget ? "preview-or-forced" : "dev-info",
      catalog_met: catalogLcp.labP75 < LAB_LCP_BUDGET_MS,
      checkout_met: checkoutLcp.labP75 < LAB_LCP_BUDGET_MS,
      order_met: orderLcp.labP75 < LAB_LCP_BUDGET_MS,
      admin_order_met: adminOrderLcp.labP75 < LAB_LCP_BUDGET_MS,
      note: enforceBudget
        ? "Enforced on the built preview bundle (or PERF_ENFORCE=1): every measured page must stay under the lab budget; a regression fails the run."
        : "Information only on the unbundled dev server: exceedance is recorded as an annotation and JSON fact, not a failure. The preview gate is the reference.",
    };

    for (const result of results) {
      if (result.labP75 >= LAB_LCP_BUDGET_MS) {
        const description = `${result.url}: lab p75 ${result.labP75} ms >= ${LAB_LCP_BUDGET_MS} ms`;
        testInfo.annotations.push({ type: "lab-lcp-over-budget", description });
        console.warn(`[lab-lcp-over-budget] ${description}`);
      }
    }

    const evidence = {
      kind: "lab",
      field_p75: false,
      generated_at: new Date().toISOString(),
      base: BASE_URL,
      budget,
      runs: RUNS,
      viewport: "390x844 @2x mobile (buyer), 1440x900 (seller admin)",
      conditions: {
        network: "CDP Slow 4G: 150 ms RTT, 1.6 Mbps down, 750 kbps up",
        cpu_throttling: "4x (CDP Emulation.setCPUThrottlingRate)",
        network_throttling: "CDP Network.emulateNetworkConditions (Lighthouse mobileSlow4G preset)",
        images: "placeholder blocks; no real product images",
        browser: "headless Chromium",
      },
      note: "Lab smoke only. Not field p75 and not the DoD average-mobile metric; field p75 requires RUM or real-device/Lighthouse field data (backlog P3).",
      metrics: {
        catalog: catalogLcp,
        checkout: checkoutLcp,
        order: orderLcp,
        admin_order: adminOrderLcp,
      },
    };
    const body = JSON.stringify(evidence, null, 2);
    await writeFile(testInfo.outputPath("lcp-results.json"), body);
    await testInfo.attach("lcp-results.json", { body, contentType: "application/json" });

    if (enforceBudget) {
      expect(catalogLcp.labP75, "catalog lab LCP p75 (preview gate)").toBeLessThan(
        LAB_LCP_BUDGET_MS,
      );
      expect(checkoutLcp.labP75, "checkout lab LCP p75 (preview gate)").toBeLessThan(
        LAB_LCP_BUDGET_MS,
      );
      expect(orderLcp.labP75, "order lab LCP p75 (preview gate)").toBeLessThan(LAB_LCP_BUDGET_MS);
      expect(adminOrderLcp.labP75, "admin order lab LCP p75 (preview gate)").toBeLessThan(
        LAB_LCP_BUDGET_MS,
      );
    }
  } finally {
    await context.close();
    await sellerContext.close();
  }
});

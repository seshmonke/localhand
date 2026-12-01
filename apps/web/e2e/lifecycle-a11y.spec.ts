import { writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { STUB_CARRIER, STUB_ORDER_ID, STUB_TRACK, stubSellerAdmin } from "./lifecycle-stubs.js";

/**
 * Permanent axe coverage for the 08 lifecycle admin page. Flags off/on,
 * manual deliver form waiting/ready/pending/error, files off/on, 320/1440,
 * light/dark. API responses are stubbed in the browser: this spec isolates
 * the real UI and needs no API, DB or external network.
 *
 * Flags-off scans run in the default suite against the flags-off web server.
 * Flags-on scans run via `test:e2e:lifecycle`, which starts Vite with
 * VITE_MANUAL_DELIVERY_ACK_ENABLED, VITE_SELLER_DELIVER_ACTIONS_ENABLED and
 * VITE_MANUAL_EVIDENCE_FILES_ENABLED=true on :5175 (files off on :5174).
 */
const FLAGS_ON = process.env.LIFECYCLE_UI_FLAGS === "on";
const FILES_ON_URL = "http://127.0.0.1:5175";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const VIEWPORTS = [
  { key: "320", width: 320, height: 900 },
  { key: "1440", width: 1440, height: 900 },
] as const;
const THEMES = ["light", "dark"] as const;
const ACK_HINT = "Без подтверждения отметить заказ доставленным нельзя.";
const READY_HINT = "Заказ можно отметить доставленным.";
const ERROR_TEXT = "Не хватает подтверждения условий доставки.";

type ScanResult = {
  url: string;
  testEngine: { name: string; version: string };
  violations: Array<{ id: string; impact: string | null; help: string; nodes: number }>;
};

async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  await page.emulateMedia({ colorScheme: theme });
  await page.evaluate((value) => {
    document.documentElement.setAttribute("data-theme", value);
    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  }, theme);
}

async function scan(page: Page, key: string, scans: Record<string, ScanResult>): Promise<void> {
  const analysis = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
  const serious = analysis.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  scans[key] = {
    url: page.url(),
    testEngine: { name: analysis.testEngine.name, version: analysis.testEngine.version },
    violations: analysis.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact ?? null,
      help: violation.help,
      nodes: violation.nodes.length,
    })),
  };
  expect(
    serious.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    })),
    key,
  ).toEqual([]);
}

async function attachEvidence(
  testInfo: TestInfo,
  scans: Record<string, ScanResult>,
  flags: "off" | "on",
): Promise<void> {
  const evidence = {
    generated_at: new Date().toISOString(),
    base: testInfo.project.use.baseURL ?? null,
    flags,
    tags: AXE_TAGS,
    scans,
  };
  const body = JSON.stringify(evidence, null, 2);
  await writeFile(testInfo.outputPath("axe-lifecycle.json"), body);
  await testInfo.attach("axe-lifecycle.json", { body, contentType: "application/json" });
}

test.describe("lifecycle admin page flags off", () => {
  test.beforeEach(() => {
    test.skip(FLAGS_ON, "flags-off scans run on the default flags-off web server");
  });

  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`admin order without deliver actions — ${theme} ${viewport.key}`, async ({
        page,
      }, testInfo) => {
        await stubSellerAdmin(page);
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/admin/orders/${STUB_ORDER_ID}`);
        const delivery = page.getByRole("region", { name: "Доставка" });
        await expect(delivery.getByText(new RegExp(`Продавец сообщил об.отправке`))).toBeVisible();
        await expect(page.getByRole("region", { name: "Завершение доставки" })).toHaveCount(0);
        await expect(page.getByText(`${STUB_CARRIER} · ${STUB_TRACK}`)).toBeVisible();
        await setTheme(page, theme);
        const scans: Record<string, ScanResult> = {};
        await scan(page, `flags-off-${viewport.key}-${theme}`, scans);
        await attachEvidence(testInfo, scans, "off");
      });
    }
  }
});

test.describe("lifecycle admin page flags on", () => {
  test.beforeEach(() => {
    test.skip(!FLAGS_ON, "requires LIFECYCLE_UI_FLAGS=on (test:e2e:lifecycle)");
  });

  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`manual deliver form waiting/ready/pending/error — ${theme} ${viewport.key}`, async ({
        page,
      }, testInfo) => {
        await stubSellerAdmin(page);
        let releaseDeliver: () => void = () => {};
        const deliverGate = new Promise<void>((resolve) => {
          releaseDeliver = resolve;
        });
        await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/deliver`, async (route) => {
          await deliverGate;
          await route.fulfill({ status: 409, json: { error: "acknowledgment_required" } });
        });

        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/admin/orders/${STUB_ORDER_ID}`);
        const deliver = page.getByRole("region", { name: "Завершение доставки" });
        await expect(deliver.getByText(ACK_HINT)).toBeVisible();
        await setTheme(page, theme);

        const scans: Record<string, ScanResult> = {};
        await scan(page, `flags-on-waiting-${viewport.key}-${theme}`, scans);

        await deliver.getByRole("checkbox").check();
        await expect(deliver.getByText(READY_HINT)).toBeVisible();
        await scan(page, `flags-on-ready-${viewport.key}-${theme}`, scans);

        const deliverButton = deliver.getByRole("button");
        await expect(deliverButton).toHaveCount(1);
        await deliverButton.click();
        await expect(deliverButton).toHaveAttribute("aria-busy", "true");
        await expect(deliverButton).toContainText("Отмечаем…");
        await scan(page, `flags-on-pending-${viewport.key}-${theme}`, scans);

        releaseDeliver();
        await expect(deliver.getByRole("alert")).toContainText(ERROR_TEXT);
        await scan(page, `flags-on-error-${viewport.key}-${theme}`, scans);

        await attachEvidence(testInfo, scans, "on");
      });
    }
  }
});

test.describe("lifecycle admin files on", () => {
  test.beforeEach(() => {
    test.skip(!FLAGS_ON, "requires LIFECYCLE_UI_FLAGS=on (test:e2e:lifecycle)");
  });

  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`receipt evidence selected — ${theme} ${viewport.key}`, async ({ page }, testInfo) => {
        await stubSellerAdmin(page);
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`${FILES_ON_URL}/admin/orders/${STUB_ORDER_ID}`);
        const deliver = page.getByRole("region", { name: "Завершение доставки" });
        await expect(deliver.getByRole("radiogroup", { name: "Тип доказательства" })).toBeVisible();
        await setTheme(page, theme);

        const scans: Record<string, ScanResult> = {};
        await scan(page, `files-on-track-${viewport.key}-${theme}`, scans);

        await deliver.getByRole("radio", { name: "Квитанция" }).check();
        await deliver.getByLabel("Файл").setInputFiles({
          name: "receipt.png",
          mimeType: "image/png",
          buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
        });
        await deliver.getByRole("checkbox").check();
        await scan(page, `files-on-receipt-${viewport.key}-${theme}`, scans);

        await attachEvidence(testInfo, scans, "on");
      });
    }
  }
});

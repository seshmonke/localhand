import { writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { STUB_ORDER_ID } from "./lifecycle-stubs.js";

/**
 * Permanent axe coverage for the buyer order detail lifecycle read path.
 * Responses are stubbed in the browser: no API, DB or external network.
 * Flags-off scans run in the default suite; flags-on scans (manual buyer
 * acknowledgment form) run via `test:e2e:lifecycle` on the flags-on Vite
 * server, mirroring `lifecycle-a11y.spec.ts`.
 */
const FLAGS_ON = process.env.LIFECYCLE_UI_FLAGS === "on";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const VIEWPORTS = [
  { key: "320", width: 320, height: 900 },
  { key: "1440", width: 1440, height: 900 },
] as const;
const THEMES = ["light", "dark"] as const;
const CREATED_AT = "2026-12-01T10:00:00.000Z";
const SHIPPED_AT = "2026-12-01T10:05:00.000Z";
const DELIVERED_AT = "2026-12-02T12:00:00.000Z";
const user = { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") };

type ScanResult = {
  url: string;
  testEngine: { name: string; version: string };
  violations: Array<{ id: string; impact: string | null; help: string; nodes: number }>;
};

type OrderState = "shipped" | "delivered";

function orderFor(state: OrderState) {
  return {
    id: STUB_ORDER_ID,
    shop: { slug: "demo-shop", name: "Демо-магазин" },
    status: state,
    totalKopecks: 420_000,
    buyerPhone: user.phone,
    comment: null,
    createdAt: CREATED_AT,
    shippedAt: SHIPPED_AT,
    deliveredAt: state === "delivered" ? DELIVERED_AT : null,
    delivery: {
      provider: "manual",
      status: state === "delivered" ? "delivered" : "seller_reported",
      cityCode: 0,
      cityName: "Не указан",
      pointCode: "manual",
      pointAddress: "Не указан",
      recipientName: "Не указан",
      tariffCode: null,
      tariffName: null,
      priceKopecks: 0,
      periodMin: null,
      periodMax: null,
      providerOrderId: null,
      providerNumber: null,
      carrier: "Почта России",
      trackNumber: "RA123456789RU",
      lastStatusCode: "MANUAL",
      lastStatusAt: state === "delivered" ? DELIVERED_AT : SHIPPED_AT,
    },
    items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
  };
}

async function stubBuyerOrder(page: Page, state: OrderState): Promise<void> {
  const events =
    state === "delivered"
      ? [
          {
            fromStatus: "paid",
            toStatus: "shipped",
            actorRole: "seller",
            occurredAt: SHIPPED_AT,
          },
          {
            fromStatus: "shipped",
            toStatus: "delivered",
            actorRole: "seller",
            occurredAt: DELIVERED_AT,
          },
        ]
      : [
          {
            fromStatus: "paid",
            toStatus: "shipped",
            actorRole: "seller",
            occurredAt: SHIPPED_AT,
          },
        ];
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } }));
  await page.route(new RegExp(`/api/orders/${STUB_ORDER_ID}(\\?|$)`), (route) =>
    route.fulfill({ json: { order: orderFor(state) } }),
  );
  await page.route(new RegExp(`/api/orders/${STUB_ORDER_ID}/payment(\\?|$)`), (route) =>
    route.fulfill({ json: { payment: null } }),
  );
  await page.route(new RegExp(`/api/orders/${STUB_ORDER_ID}/events(\\?|$)`), (route) =>
    route.fulfill({ json: { events } }),
  );
  await page.route(new RegExp(`/api/orders/${STUB_ORDER_ID}/manual-evidence(\\?|$)`), (route) =>
    route.fulfill({
      json: {
        evidence: [
          {
            type: "track",
            createdAt: SHIPPED_AT,
            previewUrl: null,
          },
        ],
      },
    }),
  );
}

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
  await writeFile(testInfo.outputPath("axe-order-detail.json"), body);
  await testInfo.attach("axe-order-detail.json", { body, contentType: "application/json" });
}

async function expectHistorySemantics(page: Page, expectedEvents: number): Promise<void> {
  const history = page.getByRole("region", { name: "История заказа" });
  await expect(history).toBeVisible();
  const list = history.getByRole("list");
  await expect(list).toHaveCount(1);
  expect(await list.evaluate((element) => element.tagName)).toBe("OL");
  await expect(list.getByRole("listitem")).toHaveCount(expectedEvents);
  const times = history.locator("time[datetime]");
  await expect(times).toHaveCount(expectedEvents);
}

test.describe("buyer order detail lifecycle flags off", () => {
  test.beforeEach(() => {
    test.skip(FLAGS_ON, "flags-off scans run on the default flags-off web server");
  });

  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`manual shipped read path — ${theme} ${viewport.key}`, async ({ page }, testInfo) => {
        await stubBuyerOrder(page, "shipped");
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/orders/${STUB_ORDER_ID}`);
        await expect(
          page.getByRole("heading", { level: 1, name: `Заказ №${STUB_ORDER_ID}` }),
        ).toBeVisible();
        await expect(page.getByRole("region", { name: "Доставка" })).toBeVisible();
        await expect(
          page.getByRole("region", { name: "Доказательства доставки" }).getByText("Трек"),
        ).toBeVisible();
        await expect(page.getByRole("region", { name: "Условия доставки продавцом" })).toHaveCount(
          0,
        );
        await expect(page.getByRole("region", { name: "Получение" })).toHaveCount(0);
        await expectHistorySemantics(page, 1);
        await setTheme(page, theme);

        const scans: Record<string, ScanResult> = {};
        await scan(page, `buyer-shipped-${viewport.key}-${theme}`, scans);
        await attachEvidence(testInfo, scans, "off");
      });

      test(`manual delivered read path — ${theme} ${viewport.key}`, async ({ page }, testInfo) => {
        await stubBuyerOrder(page, "delivered");
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/orders/${STUB_ORDER_ID}`);
        await expect(
          page.getByRole("heading", { level: 1, name: `Заказ №${STUB_ORDER_ID}` }),
        ).toBeVisible();
        await expect(
          page.getByRole("region", { name: "Доставка" }).getByText("Доставлено"),
        ).toBeVisible();
        await expect(
          page.getByRole("region", { name: "Доказательства доставки" }).getByText("Трек"),
        ).toBeVisible();
        await expect(page.getByRole("region", { name: "Условия доставки продавцом" })).toHaveCount(
          0,
        );
        await expectHistorySemantics(page, 2);
        await setTheme(page, theme);

        const scans: Record<string, ScanResult> = {};
        await scan(page, `buyer-delivered-${viewport.key}-${theme}`, scans);
        await attachEvidence(testInfo, scans, "off");
      });
    }
  }
});

test.describe("buyer order detail lifecycle flags on", () => {
  test.beforeEach(() => {
    test.skip(!FLAGS_ON, "requires LIFECYCLE_UI_FLAGS=on (test:e2e:lifecycle)");
  });

  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`manual shipped buyer ack form — ${theme} ${viewport.key}`, async ({
        page,
      }, testInfo) => {
        await stubBuyerOrder(page, "shipped");
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/orders/${STUB_ORDER_ID}`);
        await expect(
          page.getByRole("heading", { level: 1, name: `Заказ №${STUB_ORDER_ID}` }),
        ).toBeVisible();
        const ack = page.getByRole("region", { name: "Условия доставки продавцом" });
        await expect(ack).toBeVisible();
        await expect(ack.getByRole("checkbox")).toHaveCount(4);
        const submit = ack.getByRole("button", { name: "Подтвердить условия" });
        await expect(submit).toBeDisabled();
        const describedBy = await ack
          .getByRole("checkbox")
          .first()
          .getAttribute("aria-describedby");
        expect(describedBy).toBeTruthy();
        await expect(page.locator(`#${describedBy}`)).toBeVisible();
        await expectHistorySemantics(page, 1);
        await setTheme(page, theme);

        const scans: Record<string, ScanResult> = {};
        await scan(page, `buyer-ack-${viewport.key}-${theme}`, scans);
        await attachEvidence(testInfo, scans, "on");
      });
    }
  }
});

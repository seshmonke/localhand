import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Ad-hoc axe probe for S5-1a C2b. It stubs the seller order over HTTP so no
 * API, DB or external network is involved; Vite serves the real app.
 * :5174 = deliver on/files off; :5175 = deliver on/files on.
 */

const createdAt = "2026-12-01T10:00:00.000Z";
const delivery = {
  provider: "manual",
  status: "seller_reported",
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
  lastStatusAt: createdAt,
};
const order = {
  id: 4242,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "shipped",
  totalKopecks: 420_000,
  buyerPhone: ["+7", "000", "000", "00", "00"].join(""),
  comment: null,
  createdAt,
  shippedAt: createdAt,
  deliveredAt: null,
  delivery,
  items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
};

async function stubSellerOrder(page: Page) {
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") } } }),
  );
  await page.route("**/api/seller/orders/4242", (route) => route.fulfill({ json: { order } }));
  await page.route("**/api/seller/orders/4242/payment", (route) =>
    route.fulfill({ json: { payment: null } }),
  );
  await page.route("**/api/seller/orders/4242/events", (route) =>
    route.fulfill({ json: { events: [] } }),
  );
  await page.route("**/api/seller/orders/4242/delivery", (route) =>
    route.fulfill({ json: { delivery, events: [] } }),
  );
}

async function scan(page: Page, label: string) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
    .analyze();
  console.log(
    `AXE_SCAN ${JSON.stringify({
      label,
      violations: result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
      })),
    })}`,
  );
  expect(result.violations).toEqual([]);
}

for (const [theme, width] of [
  ["light", 320],
  ["dark", 320],
  ["light", 1440],
  ["dark", 1440],
] as const) {
  test(`manual evidence files off — ${theme} ${width}`, async ({ page }) => {
    await stubSellerOrder(page);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("http://127.0.0.1:5174/admin/orders/4242");
    await expect(page.getByRole("region", { name: "Завершение доставки" })).toBeVisible();
    await scan(page, `off-unchecked-${theme}-${width}`);
    await page.getByRole("checkbox").check();
    await scan(page, `off-checked-${theme}-${width}`);
  });

  test(`manual evidence files on — ${theme} ${width}`, async ({ page }) => {
    await stubSellerOrder(page);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("http://127.0.0.1:5175/admin/orders/4242");
    await expect(page.getByRole("region", { name: "Завершение доставки" })).toBeVisible();
    await scan(page, `on-track-${theme}-${width}`);
    await page.getByRole("radio", { name: "Чек" }).check();
    await page.getByRole("checkbox").check();
    await scan(page, `on-receipt-${theme}-${width}`);
  });
}

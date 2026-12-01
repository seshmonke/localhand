import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Ad-hoc axe probe for S5-2 cursor pagination. All API calls are stubbed, so
 * no API, DB or external network is involved; Vite serves the real app.
 */

const createdAt = "2026-12-01T10:00:00.000Z";
const order = {
  id: 4242,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "new",
  totalKopecks: 420_000,
  buyerPhone: ["+7", "000", "000", "00", "00"].join(""),
  comment: null,
  createdAt,
  shippedAt: null,
  deliveredAt: null,
  delivery: null,
  items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
};
const list = { orders: [order], total: 21, nextCursor: "next-cursor" };

async function stubBuyer(page: Page) {
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 7, phone: order.buyerPhone } } }),
  );
  await page.route(/\/api\/orders\/mine(\?|$)/, (route) => route.fulfill({ json: list }));
  await page.route("**/api/orders/4242/payment", (route) => route.fulfill({ json: { payment: null } }));
}

async function stubSeller(page: Page) {
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 7, phone: order.buyerPhone } } }),
  );
  await page.route("**/api/seller/shop", (route) =>
    route.fulfill({
      json: {
        shop: {
          id: 1,
          slug: "demo-shop",
          name: "Демо-магазин",
          description: null,
          cdekCityCode: null,
          cdekCityName: null,
          cdekShipmentPoint: null,
          status: "published",
        },
      },
    }),
  );
  await page.route(/\/api\/seller\/orders(\?|$)/, (route) => route.fulfill({ json: list }));
  await page.route("**/api/seller/orders/4242/payment", (route) =>
    route.fulfill({ json: { payment: null } }),
  );
}

async function scan(page: Page, label: string) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
    .analyze();
  const serious = result.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  console.log(
    `AXE_SCAN ${JSON.stringify({
      label,
      violations: result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
      })),
      serious: serious.length,
      overflow: await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    })}`,
  );
  expect(serious).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
}

for (const [theme, width] of [
  ["light", 320],
  ["dark", 320],
  ["light", 1440],
  ["dark", 1440],
] as const) {
  test(`buyer order list — ${theme} ${width}`, async ({ page }) => {
    await stubBuyer(page);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("http://127.0.0.1:5199/orders?cursor=fake-cursor");
    await expect(page.getByRole("navigation", { name: "Страницы заказов" })).toBeVisible();
    await scan(page, `buyer-${theme}-${width}`);
  });

  test(`seller order list — ${theme} ${width}`, async ({ page }) => {
    await stubSeller(page);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("http://127.0.0.1:5199/admin/orders?cursor=fake-cursor");
    await expect(page.getByRole("navigation", { name: "Страницы заказов" })).toBeVisible();
    await scan(page, `seller-${theme}-${width}`);
  });
}

import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { BUYER_TERMS_POLICY, SELLER_ACK_POLICY } from "@localhand/shared";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  BASE_URL,
  cartStateFor,
  createDeliveryOrder,
  createPublishedCatalog,
  ensureCatalogDeliveryReady,
  loginViaApi,
  seedBrowserSession,
  uniquePhone,
  type ApiSession,
  type CatalogFixture,
} from "./helpers.js";
import { connectPaymentsViaApi, payOrderViaFake } from "./payments-helpers.js";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

const pages = [
  { key: "catalog", path: "/", heading: /Секонд-хенд, винтаж и локальные бренды/ },
  { key: "cart", path: "/cart", heading: "Корзина" },
  { key: "checkout", path: "/checkout", heading: "Проверьте заказ" },
  { key: "orders", path: "/orders", heading: "Мои заказы" },
] as const;

const viewports = [
  { key: "320", width: 320, height: 800 },
  { key: "1440", width: 1440, height: 900 },
] as const;

const themes = ["light", "dark"] as const;

type ScanResult = {
  url: string;
  testEngine: { name: string; version: string };
  violations: Array<{ id: string; impact: string | null; help: string; nodes: number }>;
};

async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  await page.evaluate((value) => {
    document.documentElement.setAttribute("data-theme", value);
  }, theme);
  await page.waitForTimeout(100);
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
      help: violation.help,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    })),
    key,
  ).toEqual([]);
}

test("axe has no serious or critical findings on buyer pages in light and dark", async ({
  browser,
  request,
}, testInfo) => {
  test.slow();

  const catalog = await createPublishedCatalog(request);
  const buyer = await loginViaApi(request, uniquePhone());

  // Physical checkout requires a real delivery quote; a delivery-less stack
  // fails loudly in the helper instead of silently skipping delivery.
  const destination = await ensureCatalogDeliveryReady(request, catalog);
  const orderId = await createDeliveryOrder(request, catalog, buyer, destination);

  const product = catalog.products[0];
  if (!product) {
    throw new Error("catalog fixture did not create a product");
  }

  const targets = [
    ...pages,
    { key: "shop", path: `/shops/${catalog.shop.slug}`, heading: catalog.shop.name },
    { key: "product", path: `/products/${product.id}`, heading: product.name },
    { key: "order", path: `/orders/${orderId}`, heading: /Заказ №/ },
    { key: "not-found", path: "/e2e-not-found", heading: "Страница не найдена" },
  ];

  const scans: Record<string, ScanResult> = {};

  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({
        baseURL: BASE_URL,
        viewport: { width: viewport.width, height: viewport.height },
        locale: "ru-RU",
        colorScheme: theme,
      });
      try {
        await seedBrowserSession(context, buyer, cartStateFor(catalog));
        const page = await context.newPage();

        for (const target of targets) {
          await page.goto(target.path);
          await expect(page.getByRole("heading", { name: target.heading }).first()).toBeVisible();
          await setTheme(page, theme);
          await scan(page, `${target.key}-${viewport.key}-${theme}`, scans);
        }
      } finally {
        await context.close();
      }

      // /login redirects a signed-in browser away, so it needs an anonymous context.
      const loginContext = await browser.newContext({
        baseURL: BASE_URL,
        viewport: { width: viewport.width, height: viewport.height },
        locale: "ru-RU",
        colorScheme: theme,
      });
      try {
        const loginPage = await loginContext.newPage();
        await loginPage.goto("/login");
        await expect(loginPage.getByRole("heading", { level: 1, name: "Вход" })).toBeVisible();
        await setTheme(loginPage, theme);
        await scan(loginPage, `login-${viewport.key}-${theme}`, scans);
      } finally {
        await loginContext.close();
      }
    }
  }

  const evidence = {
    generated_at: new Date().toISOString(),
    base: BASE_URL,
    tags: AXE_TAGS,
    orderId: orderId ?? null,
    scans,
  };
  const body = JSON.stringify(evidence, null, 2);
  await writeFile(testInfo.outputPath("axe-results.json"), body);
  await testInfo.attach("axe-results.json", { body, contentType: "application/json" });
});

async function scanOrderState(
  browser: Browser,
  buyer: ApiSession,
  catalog: CatalogFixture,
  orderId: number,
  key: string,
  heading: string,
  scans: Record<string, ScanResult>,
  expectBuyerActions: boolean | null = null,
): Promise<void> {
  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({
        baseURL: BASE_URL,
        viewport: { width: viewport.width, height: viewport.height },
        locale: "ru-RU",
        colorScheme: theme,
      });
      try {
        await seedBrowserSession(context, buyer, cartStateFor(catalog));
        const page = await context.newPage();
        await page.goto(`/orders/${orderId}`);
        await expect(page.getByRole("heading", { name: /Заказ №/ })).toBeVisible();
        await expect(page.getByText(heading, { exact: true }).first()).toBeVisible();
        if (expectBuyerActions !== null) {
          await expect(
            page.getByRole("region", { name: "Условия доставки продавцом" }),
          ).toHaveCount(expectBuyerActions ? 1 : 0);
          await expect(page.getByRole("region", { name: "Получение" })).toHaveCount(
            expectBuyerActions ? 1 : 0,
          );
          await expect(page.getByRole("region", { name: "Доказательства доставки" })).toHaveCount(
            1,
          );
        }
        await setTheme(page, theme);
        await scan(page, `${key}-${viewport.key}-${theme}`, scans);
      } finally {
        await context.close();
      }
    }
  }
}

async function scanAdminOrderState(
  browser: Browser,
  seller: ApiSession,
  catalog: CatalogFixture,
  orderId: number,
  key: string,
  state: "paid" | "shipped",
  scans: Record<string, ScanResult>,
): Promise<void> {
  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({
        baseURL: BASE_URL,
        viewport: { width: viewport.width, height: viewport.height },
        locale: "ru-RU",
        colorScheme: theme,
      });
      try {
        await seedBrowserSession(context, seller, cartStateFor(catalog));
        const page = await context.newPage();
        await page.goto(`/admin/orders/${orderId}`);
        await expect(page.getByRole("heading", { level: 1, name: /Заказ №/ })).toBeVisible();
        const delivery = page.getByRole("region", { name: "Доставка" });
        await expect(delivery).toBeVisible();
        if (state === "paid") {
          await expect(page.getByRole("region", { name: "Отправка" })).toBeVisible();
        } else {
          await expect(delivery.getByText(/Продавец сообщил/)).toBeVisible();
          await expect(page.getByRole("region", { name: "История заказа" })).toBeVisible();
          await expect(page.getByRole("region", { name: "Отправка" })).toHaveCount(0);
          const deliverRegion = page.getByRole("region", { name: "Подтверждение доставки" });
          if (process.env.EXPECT_SELLER_DELIVER_UI === "1") {
            await expect(deliverRegion).toBeVisible();
            if (process.env.EXPECT_SELLER_FILES_UI === "1") {
              await expect(page.getByRole("radio", { name: "Квитанция" })).toBeVisible();
            }
          } else {
            await expect(deliverRegion).toHaveCount(0);
          }
        }
        await setTheme(page, theme);
        await scan(page, `${key}-${viewport.key}-${theme}`, scans);
      } finally {
        await context.close();
      }
    }
  }
}

test("axe has no serious or critical findings on the lifecycle order page", async ({
  browser,
  request,
}, testInfo) => {
  test.skip(process.env.LIFECYCLE_A11Y !== "1", "requires a delivery-less API fixture");
  test.slow();
  const catalog = await createPublishedCatalog(request);
  const buyer = await loginViaApi(request, uniquePhone());
  const checkout = await request.post("/api/checkout", {
    headers: { cookie: buyer.cookie },
    data: {
      items: catalog.products.map((product) => ({ productId: product.id })),
      clientCheckoutId: randomUUID(),
    },
  });
  expect(checkout.status(), await checkout.text()).toBe(201);
  const orderId = ((await checkout.json()) as { orders: Array<{ id: number }> }).orders[0]?.id;
  if (orderId === undefined) throw new Error("checkout did not create an order");
  await connectPaymentsViaApi(request, catalog.seller);
  await payOrderViaFake(request, buyer, orderId);
  const track = "RA123456789RU";
  const sellerHeaders = { cookie: catalog.seller.cookie };

  const manual = await request.patch(`/api/seller/orders/${orderId}/delivery`, {
    headers: sellerHeaders,
    data: { carrier: "Почта России", trackNumber: track },
  });
  expect(manual.status(), await manual.text()).toBe(200);
  const scans: Record<string, ScanResult> = {};
  await scanAdminOrderState(
    browser,
    catalog.seller,
    catalog,
    orderId,
    "admin-order-paid",
    "paid",
    scans,
  );

  const ship = await request.post(`/api/seller/orders/${orderId}/ship`, {
    headers: sellerHeaders,
    data: { trackNumber: track },
  });
  expect(ship.status(), await ship.text()).toBe(200);
  await scanAdminOrderState(
    browser,
    catalog.seller,
    catalog,
    orderId,
    "admin-order-shipped",
    "shipped",
    scans,
  );

  await scanOrderState(
    browser,
    buyer,
    catalog,
    orderId,
    "order-shipped",
    "Отправлен",
    scans,
    process.env.EXPECT_BUYER_ACK_UI === "1",
  );

  const sha = "a".repeat(64);
  for (const scope of ["platform_role", "seller_terms", "pii_transfer"] as const) {
    const ack = await request.post(`/api/orders/${orderId}/acknowledge`, {
      headers: { cookie: buyer.cookie },
      data: {
        scope,
        termsVersion: BUYER_TERMS_POLICY.version,
        termsHash: BUYER_TERMS_POLICY.hash,
        acknowledged: true,
      },
    });
    expect(ack.status(), await ack.text()).toBe(200);
  }
  const deliver = await request.post(`/api/seller/orders/${orderId}/deliver`, {
    headers: sellerHeaders,
    data: {
      evidenceType: "track",
      evidenceRef: track,
      evidenceSha256: sha,
      sellerAcknowledged: true,
      termsVersion: SELLER_ACK_POLICY.version,
      termsHash: SELLER_ACK_POLICY.hash,
    },
  });
  expect(deliver.status(), await deliver.text()).toBe(200);
  await scanOrderState(browser, buyer, catalog, orderId, "order-delivered", "Доставлен", scans);

  const body = JSON.stringify(scans);
  await testInfo.attach("axe-lifecycle-order-results.json", {
    body,
    contentType: "application/json",
  });
  expect(scans).not.toEqual({});
});

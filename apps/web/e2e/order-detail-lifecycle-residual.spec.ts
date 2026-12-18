import { expect, test, type Page } from "@playwright/test";
import { BASE_URL } from "./helpers.js";
import { STUB_ORDER_ID } from "./lifecycle-stubs.js";

/**
 * D4 browser residual for the buyer order detail lifecycle (change 08).
 * Every response is stubbed in the browser: no API, DB or external network.
 *
 * - carrier buyer confirm (two-step, empty POST, read-only, order/events
 *   refetch) and the `in_transit` guard require the lifecycle buyer-confirm
 *   UI flag on: run Vite with VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true and
 *   Playwright with LIFECYCLE_UI_FLAGS=on. Default flags stay off and the
 *   flags-on tests skip in the default `test:e2e` suite.
 * - foreign 404, DOM history semantics and manual evidence retry run with
 *   default flags off.
 *
 * C6 `order-detail-a11y.spec.ts` already checks history structure/counts and
 * axe; this spec asserts the D4 residual content/order/roles and lifecycle
 * actions without duplicating the axe scans. Backend carrier confirm stays in
 * the API e2e `delivery.e2e.db.test.ts`; this is the UI stub layer only.
 */
const FLAGS_ON = process.env.LIFECYCLE_UI_FLAGS === "on";
const user = { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") };
const ORDER_TITLE = `Заказ №${STUB_ORDER_ID}`;
const CREATED_AT = "2026-12-01T10:00:00.000Z";
const SHIPPED_AT = "2026-12-05T09:10:00.000Z";
const DELIVERED_AT = "2026-12-06T14:20:00.000Z";
const CDEK_TRACK = "CDEK123456789";
const MANUAL_TRACK = "RA123456789RU";
const PREVIEW_URL = "https://files.example.test/preview/clean-receipt?signature=demo";

const SHIPPED_EVENT = {
  fromStatus: "paid",
  toStatus: "shipped",
  actorRole: "seller",
  occurredAt: SHIPPED_AT,
} as const;

const BUYER_DELIVERED_EVENT = {
  fromStatus: "shipped",
  toStatus: "delivered",
  actorRole: "buyer",
  occurredAt: DELIVERED_AT,
} as const;

const SELLER_DELIVERED_EVENT = {
  fromStatus: "shipped",
  toStatus: "delivered",
  actorRole: "seller",
  occurredAt: DELIVERED_AT,
} as const;

type CdekState = "delivered" | "in_transit";

function cdekDelivery(status: CdekState) {
  return {
    provider: "cdek" as const,
    status,
    cityCode: 1,
    cityName: "Москва",
    pointCode: "MSK-STUB-1",
    pointAddress: "ПВЗ «Тестовый», ул. Примерная, 1",
    recipientName: "Иван Тестов",
    tariffCode: "136",
    tariffName: "Посылка склад-склад",
    priceKopecks: 35_000,
    periodMin: 2,
    periodMax: 4,
    providerOrderId: "cdek-stub-order-1",
    providerNumber: "CDEK0000001",
    carrier: "СДЭК",
    trackNumber: CDEK_TRACK,
    lastStatusCode: status === "delivered" ? "DELIVERED" : "IN_TRANSIT",
    lastStatusAt: status === "delivered" ? DELIVERED_AT : SHIPPED_AT,
  };
}

function cdekOrder(deliveryStatus: CdekState, orderStatus: "shipped" | "delivered") {
  return {
    id: STUB_ORDER_ID,
    shop: { slug: "demo-shop", name: "Демо-магазин" },
    status: orderStatus,
    totalKopecks: 420_000,
    buyerPhone: user.phone,
    comment: null,
    createdAt: CREATED_AT,
    shippedAt: SHIPPED_AT,
    deliveredAt: orderStatus === "delivered" ? DELIVERED_AT : null,
    delivery: cdekDelivery(deliveryStatus),
    items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
  };
}

function manualDeliveredOrder() {
  return {
    id: STUB_ORDER_ID,
    shop: { slug: "demo-shop", name: "Демо-магазин" },
    status: "delivered",
    totalKopecks: 420_000,
    buyerPhone: user.phone,
    comment: null,
    createdAt: CREATED_AT,
    shippedAt: SHIPPED_AT,
    deliveredAt: DELIVERED_AT,
    delivery: {
      provider: "manual" as const,
      status: "delivered" as const,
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
      trackNumber: MANUAL_TRACK,
      lastStatusCode: "MANUAL",
      lastStatusAt: DELIVERED_AT,
    },
    items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
  };
}

type CapturedRequest = { method: string; path: string; url: string };

function captureNetwork(page: Page): { requests: CapturedRequest[]; foreign: string[] } {
  const requests: CapturedRequest[] = [];
  const foreign: string[] = [];
  const origin = new URL(BASE_URL).origin;
  page.on("request", (event) => {
    const url = new URL(event.url());
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return;
    }
    requests.push({ method: event.method(), path: url.pathname, url: event.url() });
    if (url.origin !== origin) {
      foreign.push(event.url());
    }
  });
  return { requests, foreign };
}

function apiPattern(suffix = ""): RegExp {
  return new RegExp(`/api/orders/${STUB_ORDER_ID}${suffix}(\\?|$)`);
}

async function stubAuth(page: Page): Promise<void> {
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } }));
}

async function stubBuyerOrder(
  page: Page,
  order: unknown,
  events: ReadonlyArray<unknown>,
): Promise<void> {
  await stubAuth(page);
  await page.route(apiPattern(), (route) => route.fulfill({ json: { order } }));
  await page.route(apiPattern("/payment"), (route) => route.fulfill({ json: { payment: null } }));
  await page.route(apiPattern("/events"), (route) => route.fulfill({ json: { events } }));
}

test.describe("buyer carrier confirm (flags on)", () => {
  test.beforeEach(() => {
    test.skip(
      !FLAGS_ON,
      "requires Vite with VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true and LIFECYCLE_UI_FLAGS=on",
    );
  });

  test("CDEK delivered: two-step confirm posts an empty body, refetches and turns read-only", async ({
    page,
  }) => {
    let delivered = false;
    let orderReads = 0;
    let eventReads = 0;
    const posts: Array<{
      method: string;
      path: string;
      body: string | null;
      bodyLength: number;
      contentType: string | undefined;
    }> = [];
    const network = captureNetwork(page);

    await stubAuth(page);
    await page.route(apiPattern(), (route) => {
      orderReads += 1;
      const order = cdekOrder("delivered", delivered ? "delivered" : "shipped");
      return route.fulfill({ json: { order } });
    });
    await page.route(apiPattern("/payment"), (route) => route.fulfill({ json: { payment: null } }));
    await page.route(apiPattern("/events"), (route) => {
      eventReads += 1;
      return route.fulfill({
        json: {
          events: delivered ? [SHIPPED_EVENT, BUYER_DELIVERED_EVENT] : [SHIPPED_EVENT],
        },
      });
    });
    await page.route(apiPattern("/deliver"), (route) => {
      const request = route.request();
      posts.push({
        method: request.method(),
        path: new URL(request.url()).pathname,
        body: request.postData(),
        bodyLength: request.postDataBuffer()?.length ?? 0,
        contentType: request.headers()["content-type"],
      });
      delivered = true;
      return route.fulfill({ json: { order: cdekOrder("delivered", "delivered") } });
    });

    await page.goto(`/orders/${STUB_ORDER_ID}`);
    await expect(page.getByRole("heading", { level: 1, name: ORDER_TITLE })).toBeVisible();
    await expect(page.getByText("Отправлен", { exact: true })).toBeVisible();

    const actions = page.getByRole("region", { name: "Получение" });
    await expect(actions).toBeVisible();
    await expect(
      actions.getByText(
        "Подтверждение получения недоступно: после передачи товара заказ завершает продавец.",
      ),
    ).toHaveCount(0);
    const confirm = actions.getByRole("button", { name: "Подтвердить получение" });
    await expect(confirm).toBeVisible();
    await confirm.click();
    expect(posts, "the first click only opens the two-step confirmation").toHaveLength(0);

    await expect(actions.getByText("Подтвердите, что получили заказ.")).toBeVisible();
    const confirmYes = actions.getByRole("button", { name: "Да, получил" });
    await expect(confirmYes).toBeFocused();
    const orderReadsBefore = orderReads;
    const eventReadsBefore = eventReads;
    await confirmYes.click();

    await expect.poll(() => posts.length).toBe(1);
    expect(posts[0]).toMatchObject({
      method: "POST",
      path: `/api/orders/${STUB_ORDER_ID}/deliver`,
      bodyLength: 0,
      contentType: undefined,
    });
    expect(posts[0]?.body ?? "").toBe("");

    await expect(page.getByText("Доставлен", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Доставка" }).getByText("Доставлено"),
    ).toBeVisible();
    await expect(actions).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Подтвердить получение|Да, получил|Отмена/ }),
    ).toHaveCount(0);

    const history = page.getByRole("region", { name: "История заказа" });
    await expect(history.getByText("Отправлен → Доставлен")).toBeVisible();
    await expect(history.getByText(/Покупатель/)).toBeVisible();
    expect(orderReads, "confirm invalidates the order query").toBeGreaterThan(orderReadsBefore);
    expect(eventReads, "confirm invalidates the events query").toBeGreaterThan(eventReadsBefore);
    expect(network.foreign).toEqual([]);
  });

  test("CDEK in_transit: shows the waiting hint and no confirm button", async ({ page }) => {
    const network = captureNetwork(page);
    await stubBuyerOrder(page, cdekOrder("in_transit", "shipped"), [SHIPPED_EVENT]);

    await page.goto(`/orders/${STUB_ORDER_ID}`);
    await expect(page.getByRole("heading", { level: 1, name: ORDER_TITLE })).toBeVisible();
    await expect(page.getByRole("region", { name: "Доставка" }).getByText("В пути")).toBeVisible();

    const actions = page.getByRole("region", { name: "Получение" });
    await expect(actions).toBeVisible();
    const hint = actions.getByText("Подтверждение появится, когда перевозчик сообщит о доставке.");
    await expect(hint).toBeVisible();
    await expect(hint).toHaveAttribute("aria-live", "polite");
    await expect(actions.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Подтвердить получение" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Да, получил" })).toHaveCount(0);
    expect(network.requests.filter((request) => request.method === "POST")).toEqual([]);
  });
});

test.describe("order detail lifecycle residual (route stubs)", () => {
  test("DOM history uses an ordered ol/li/time list with actor roles", async ({ page }) => {
    await stubBuyerOrder(page, cdekOrder("delivered", "delivered"), [
      SHIPPED_EVENT,
      BUYER_DELIVERED_EVENT,
    ]);

    await page.goto(`/orders/${STUB_ORDER_ID}`);
    const history = page.getByRole("region", { name: "История заказа" });
    await expect(history).toBeVisible();

    const list = history.getByRole("list");
    await expect(list).toHaveCount(1);
    expect(await list.evaluate((element) => element.tagName)).toBe("OL");
    await expect(list).toHaveAttribute("aria-live", "polite");

    const items = history.getByRole("listitem");
    await expect(items).toHaveCount(2);
    expect(await items.nth(0).evaluate((element) => element.tagName)).toBe("LI");
    expect(await items.nth(1).evaluate((element) => element.tagName)).toBe("LI");

    await expect(items.nth(0)).toContainText("Оплачен → Отправлен");
    await expect(items.nth(0)).toContainText("Продавец");
    await expect(items.nth(1)).toContainText("Отправлен → Доставлен");
    await expect(items.nth(1)).toContainText("Покупатель");

    const times = history.locator("li time[datetime]");
    await expect(times).toHaveCount(2);
    await expect(times.nth(0)).toHaveAttribute("datetime", SHIPPED_AT);
    await expect(times.nth(1)).toHaveAttribute("datetime", DELIVERED_AT);
    const timeTexts = await times.allTextContents();
    expect(timeTexts.every((text) => text.trim().length > 0)).toBe(true);
    await expect(history).not.toContainText(/actorUserId|actor_user_id|buyerPhone/);
  });

  test("foreign buyer order 404 shows not-found without data or actions", async ({ page }) => {
    const network = captureNetwork(page);
    await stubAuth(page);
    await page.route(apiPattern(), (route) =>
      route.fulfill({ status: 404, json: { error: "not_found" } }),
    );

    await page.goto(`/orders/${STUB_ORDER_ID}`);
    await expect(page.getByRole("heading", { name: "Заказ не найден" })).toBeVisible();
    await expect(
      page.getByText(
        "Заказ виден только тому номеру, с которого его оформили. Проверьте, с каким номером вы вошли.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "К заказам" })).toHaveAttribute("href", "/orders");
    await expect(page.getByText("Куртка 90-х")).toHaveCount(0);
    for (const region of ["Доставка", "История заказа", "Получение", "Доказательства доставки"]) {
      await expect(page.getByRole("region", { name: region })).toHaveCount(0);
    }
    await expect(
      page.getByRole("button", { name: /Подтвердить|Оплатить|Повторить|Да, получил/ }),
    ).toHaveCount(0);

    const orderApi = network.requests.filter((request) =>
      request.path.startsWith(`/api/orders/${STUB_ORDER_ID}`),
    );
    expect(orderApi.map((request) => `${request.method} ${request.path}`)).toEqual([
      `GET /api/orders/${STUB_ORDER_ID}`,
    ]);
    expect(network.foreign).toEqual([]);
  });

  test("foreign seller order 404 shows not-found without lifecycle actions", async ({ page }) => {
    const network = captureNetwork(page);
    await stubAuth(page);
    await page.route(new RegExp(`/api/seller/orders/${STUB_ORDER_ID}(\\?|$)`), (route) =>
      route.fulfill({ status: 404, json: { error: "not_found" } }),
    );

    await page.goto(`/admin/orders/${STUB_ORDER_ID}`);
    await expect(page.getByRole("heading", { name: "Заказ не найден" })).toBeVisible();
    await expect(
      page.getByText("Заказ оформлен в другом магазине или ссылка устарела."),
    ).toBeVisible();
    await expect(page.getByText("Куртка 90-х")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Доставка" })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Отметить отправленным|Отметить доставленным/ }),
    ).toHaveCount(0);

    const sellerOrderApi = network.requests.filter((request) =>
      request.path.startsWith(`/api/seller/orders/${STUB_ORDER_ID}`),
    );
    expect(sellerOrderApi.map((request) => `${request.method} ${request.path}`)).toEqual([
      `GET /api/seller/orders/${STUB_ORDER_ID}`,
    ]);
    expect(network.foreign).toEqual([]);
  });

  test("manual evidence retry after 500 shows clean preview without storage key or PII", async ({
    page,
  }) => {
    const network = captureNetwork(page);
    let evidenceReads = 0;
    await stubAuth(page);
    await page.route(apiPattern(), (route) =>
      route.fulfill({ json: { order: manualDeliveredOrder() } }),
    );
    await page.route(apiPattern("/payment"), (route) => route.fulfill({ json: { payment: null } }));
    await page.route(apiPattern("/events"), (route) =>
      route.fulfill({ json: { events: [SHIPPED_EVENT, SELLER_DELIVERED_EVENT] } }),
    );
    await page.route(apiPattern("/manual-evidence"), (route) => {
      evidenceReads += 1;
      if (evidenceReads === 1) {
        return route.fulfill({ status: 500, json: { error: "internal_error" } });
      }
      return route.fulfill({
        json: {
          evidence: [
            { type: "receipt", createdAt: DELIVERED_AT, previewUrl: PREVIEW_URL },
            { type: "track", createdAt: SHIPPED_AT, previewUrl: null },
          ],
        },
      });
    });

    await page.goto(`/orders/${STUB_ORDER_ID}`);
    const evidence = page.getByRole("region", { name: "Доказательства доставки" });
    await expect(evidence).toBeVisible();
    const errorText = evidence.getByText("Доказательства не загрузились. Попробуйте ещё раз.");
    await expect(errorText).toBeVisible();
    const retry = evidence.getByRole("button", { name: "Повторить" });
    await expect(retry).toBeVisible();
    await expect(evidence.getByRole("link")).toHaveCount(0);

    await retry.click();
    await expect(evidence.getByText("Квитанция")).toBeVisible();
    await expect(evidence.getByText("Трек")).toBeVisible();
    const preview = evidence.getByRole("link", { name: "Открыть файл: Квитанция" });
    await expect(preview).toHaveAttribute("href", PREVIEW_URL);
    await expect(evidence.getByRole("link")).toHaveCount(1);
    await expect(errorText).toHaveCount(0);
    await expect(retry).toHaveCount(0);
    expect(evidenceReads).toBe(2);

    const text = (await evidence.textContent()) ?? "";
    expect(text).not.toMatch(/storageKey|storage_key|sha256|actor/i);
    expect(text).not.toContain(MANUAL_TRACK);
    expect(text).not.toContain(user.phone);
    const markup = await evidence.innerHTML();
    expect(markup).not.toMatch(/storageKey|storage_key|sha256|actorUserId/i);
    expect(
      network.requests.filter(
        (request) =>
          request.url.includes("files.example.test") ||
          /\/manual-evidence\/\d+\//.test(request.path),
      ),
    ).toEqual([]);
    expect(network.foreign).toEqual([]);
  });
});

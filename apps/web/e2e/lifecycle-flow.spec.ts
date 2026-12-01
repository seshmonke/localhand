import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { BUYER_TERMS_HASH, BUYER_TERMS_VERSION, SELLER_ACK_POLICY } from "@localhand/shared";
import { BASE_URL, seedBrowserSession } from "./helpers.js";
import {
  acknowledgeBuyerTermsViaApi,
  createManualLifecycleFixture,
  exhaustSellerLifecycleLimit,
  getSellerOrder,
  prepareManualDeliveryReady,
  saveManualTrackViaApi,
  shipManualOrderViaApi,
} from "./lifecycle-helpers.js";
import {
  STUB_CARRIER,
  STUB_CREATED_AT,
  STUB_ORDER,
  STUB_ORDER_ID,
  STUB_TRACK,
  stubSellerAdmin,
} from "./lifecycle-stubs.js";

/**
 * Manual delivery lifecycle (08) browser e2e. The API must run without
 * DELIVERY_PROVIDER (manual-only stack) so a paid order has no carrier
 * snapshot; the seller then registers a manual track. Flags:
 * VITE_MANUAL_DELIVERY_ACK_ENABLED and VITE_SELLER_DELIVER_ACTIONS_ENABLED on.
 *
 * Run with `pnpm --filter @localhand/web test:e2e:lifecycle` (starts Vite with
 * the flags on) and a manual-only API on :3000. The default `test:e2e` suite
 * skips this file.
 */
const FLAGS_ON = process.env.LIFECYCLE_UI_FLAGS === "on";
const TRACK = STUB_TRACK;
const CARRIER = STUB_CARRIER;
const MANUAL_ACK_TEXT = "Не хватает подтверждения условий доставки.";
const RATE_LIMIT_TEXT = "Слишком много попыток. Подождите минуту и повторите.";

test.describe("manual delivery lifecycle (flags on)", () => {
  test.beforeEach(() => {
    test.skip(!FLAGS_ON, "requires LIFECYCLE_UI_FLAGS=on (test:e2e:lifecycle)");
  });

  test("seller track + ship, buyer BUYER ack, seller ack -> delivered read-only", async ({
    browser,
    request,
  }) => {
    test.slow();
    const fixture = await createManualLifecycleFixture(request);
    const sellerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    const buyerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    await seedBrowserSession(sellerContext, fixture.catalog.seller, null);
    await seedBrowserSession(buyerContext, fixture.buyer, null);
    const sellerPage = await sellerContext.newPage();
    const buyerPage = await buyerContext.newPage();
    const foreignRequests: string[] = [];
    const uploadRequests: string[] = [];
    watchNetwork(sellerPage, foreignRequests, uploadRequests);
    watchNetwork(buyerPage, foreignRequests, uploadRequests);

    try {
      await sellerPage.goto(`/admin/orders/${fixture.orderId}`);
      const delivery = sellerPage.getByRole("region", { name: "Доставка" });
      await expect(delivery.getByRole("heading", { name: "Ручной трек" })).toBeVisible();

      // Keyboard: carrier -> Shift+Tab -> carrier, Tab -> track, Enter submits.
      await sellerPage.getByLabel("Перевозчик").fill(CARRIER);
      const trackInput = sellerPage.getByLabel("Трек", { exact: true });
      await trackInput.focus();
      await sellerPage.keyboard.press("Shift+Tab");
      await expect(sellerPage.getByLabel("Перевозчик")).toBeFocused();
      await sellerPage.keyboard.press("Tab");
      await expect(trackInput).toBeFocused();
      await sellerPage.keyboard.type(TRACK);
      await sellerPage.keyboard.press("Enter");
      await expect(delivery.getByText("Ручной трек сохранён.", { exact: true })).toBeVisible();
      await expect(delivery.getByText("Доставка продавцом", { exact: true })).toBeVisible();
      await expect(delivery.getByRole("heading", { name: "Ручной трек" })).toHaveCount(0);

      const ship = delivery.getByRole("region", { name: "Отправка" });
      await expect(ship).toBeVisible();
      await expect(ship.getByLabel("Трек", { exact: true })).toHaveValue(TRACK);
      const shipButton = ship.getByRole("button", { name: "Отметить отправленным" });
      await expect(shipButton).toBeEnabled();
      await shipButton.focus();
      await sellerPage.keyboard.press("Space");
      await expect(sellerPage.getByText("Заказ отмечен отправленным.")).toBeVisible();
      await expect(delivery.getByText(/Продавец сообщил об.отправке/)).toBeVisible();

      const shippedOrder = await getSellerOrder(request, fixture.catalog.seller, fixture.orderId);
      expect(shippedOrder.status).toBe("shipped");
      expect(shippedOrder.delivery).toMatchObject({
        provider: "manual",
        status: "seller_reported",
        carrier: CARRIER,
        trackNumber: TRACK,
      });

      await buyerPage.goto(`/orders/${fixture.orderId}`);
      const ack = buyerPage.getByRole("region", { name: "Условия доставки продавцом" });
      await expect(ack).toBeVisible();
      const ackBodies: Array<Record<string, unknown>> = [];
      buyerPage.on("request", (event) => {
        if (
          event.method() === "POST" &&
          event.url().includes(`/api/orders/${fixture.orderId}/acknowledge`)
        ) {
          ackBodies.push(event.postDataJSON() as Record<string, unknown>);
        }
      });

      // Keyboard: three required checkboxes with Space/Tab, then Enter submits.
      const ackCheckboxes = ack.getByRole("checkbox");
      await expect(ackCheckboxes).toHaveCount(4);
      await ackCheckboxes.nth(0).focus();
      await buyerPage.keyboard.press("Space");
      await buyerPage.keyboard.press("Tab");
      await buyerPage.keyboard.press("Space");
      await buyerPage.keyboard.press("Tab");
      await buyerPage.keyboard.press("Space");
      await buyerPage.keyboard.press("Tab");
      await buyerPage.keyboard.press("Tab");
      const ackSubmit = ack.getByRole("button", { name: "Подтвердить условия" });
      await expect(ackSubmit).toBeEnabled();
      await ackSubmit.focus();
      await buyerPage.keyboard.press("Enter");
      await expect(ack.getByText("Подтверждение сохранено.")).toBeVisible();
      expect(ackBodies).toHaveLength(3);
      expect(ackBodies.map((body) => body.scope)).toEqual([
        "platform_role",
        "seller_terms",
        "pii_transfer",
      ]);
      for (const body of ackBodies) {
        expect(body.termsVersion).toBe(BUYER_TERMS_VERSION);
        expect(body.termsHash).toBe(BUYER_TERMS_HASH);
        expect(body.acknowledged).toBe(true);
      }

      await sellerPage.bringToFront();
      const deliver = delivery.getByRole("region", { name: "Завершение доставки" });
      await expect(deliver).toBeVisible();
      await expect(deliver.getByRole("radio")).toHaveCount(0);
      await expect(deliver.locator('input[type="file"]')).toHaveCount(0);
      const sellerAck = deliver.getByRole("checkbox");
      await sellerAck.focus();
      await sellerPage.keyboard.press("Space");
      await expect(deliver.getByText("Заказ можно отметить доставленным.")).toBeVisible();

      const deliverBodies: Array<Record<string, unknown>> = [];
      sellerPage.on("request", (event) => {
        if (
          event.method() === "POST" &&
          event.url().includes(`/api/seller/orders/${fixture.orderId}/deliver`)
        ) {
          deliverBodies.push(event.postDataJSON() as Record<string, unknown>);
        }
      });
      const deliverButton = deliver.getByRole("button", { name: "Отметить доставленным" });
      await expect(deliverButton).toBeEnabled();
      await deliverButton.focus();
      await sellerPage.keyboard.press("Enter");
      const success = sellerPage.getByText("Заказ отмечен доставленным.", { exact: true });
      await expect(success).toBeVisible();
      await expect(success).toBeFocused();
      await expect(delivery.getByText("Доставлено", { exact: true })).toBeVisible();
      await expect(delivery.getByRole("region", { name: "Отправка" })).toHaveCount(0);
      await expect(delivery.getByRole("region", { name: "Завершение доставки" })).toHaveCount(0);
      await expect(delivery.getByText(`${CARRIER} · ${TRACK}`)).toBeVisible();

      expect(deliverBodies).toHaveLength(1);
      expect(deliverBodies[0]).toMatchObject({
        evidenceType: "track",
        evidenceRef: TRACK,
        evidenceSha256: createHash("sha256").update(TRACK).digest("hex"),
        sellerAcknowledged: true,
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
      });

      const deliveredOrder = await getSellerOrder(request, fixture.catalog.seller, fixture.orderId);
      expect(deliveredOrder.status).toBe("delivered");
      expect(deliveredOrder.delivery).toMatchObject({
        provider: "manual",
        status: "delivered",
        trackNumber: TRACK,
      });
      const events = await request.get(`/api/seller/orders/${fixture.orderId}/events`, {
        headers: { cookie: fixture.catalog.seller.cookie },
      });
      expect(events.status(), await events.text()).toBe(200);
      const eventPayload = (await events.json()) as {
        events: Array<{ fromStatus: string; toStatus: string }>;
      };
      expect(eventPayload.events.map((event) => `${event.fromStatus}->${event.toStatus}`)).toEqual(
        expect.arrayContaining(["paid->shipped", "shipped->delivered"]),
      );

      await buyerPage.reload();
      await expect(buyerPage.getByText("Доставлено", { exact: true })).toBeVisible();
      await expect(
        buyerPage.getByRole("region", { name: "Условия доставки продавцом" }),
      ).toHaveCount(0);
      await expect(buyerPage.getByText(`${CARRIER} · ${TRACK}`)).toBeVisible();

      expect(foreignRequests, "browser e2e must not call outside the local web origin").toEqual([]);
      expect(uploadRequests, "files off must not request an evidence upload").toEqual([]);
    } finally {
      await sellerContext.close();
      await buyerContext.close();
    }
  });

  test("buyer ack missing returns 409, no false success, retry after ack", async ({
    browser,
    request,
  }) => {
    test.slow();
    const fixture = await createManualLifecycleFixture(request);
    await saveManualTrackViaApi(request, fixture.catalog.seller, fixture.orderId, TRACK);
    await shipManualOrderViaApi(request, fixture.catalog.seller, fixture.orderId, TRACK);
    const sellerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    await seedBrowserSession(sellerContext, fixture.catalog.seller, null);
    const sellerPage = await sellerContext.newPage();

    try {
      await sellerPage.goto(`/admin/orders/${fixture.orderId}`);
      const deliver = sellerPage.getByRole("region", { name: "Завершение доставки" });
      await deliver.getByRole("checkbox").check();
      await deliver.getByRole("button", { name: "Отметить доставленным" }).click();
      const alert = deliver.getByRole("alert");
      await expect(alert).toContainText(MANUAL_ACK_TEXT);
      await expect(sellerPage.getByText("Заказ отмечен доставленным.")).toHaveCount(0);
      expect((await getSellerOrder(request, fixture.catalog.seller, fixture.orderId)).status).toBe(
        "shipped",
      );

      await acknowledgeBuyerTermsViaApi(request, fixture.buyer, fixture.orderId);
      await deliver.getByRole("button", { name: "Отметить доставленным" }).click();
      await expect(
        sellerPage.getByText("Заказ отмечен доставленным.", { exact: true }),
      ).toBeVisible();
      expect((await getSellerOrder(request, fixture.catalog.seller, fixture.orderId)).status).toBe(
        "delivered",
      );
    } finally {
      await sellerContext.close();
    }
  });

  test("rate limited deliver shows 429, keeps the order shipped", async ({ browser, request }) => {
    test.slow();
    const fixture = await createManualLifecycleFixture(request);
    await prepareManualDeliveryReady(request, fixture, TRACK);
    await exhaustSellerLifecycleLimit(request, fixture.catalog.seller, fixture.orderId);
    const sellerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    await seedBrowserSession(sellerContext, fixture.catalog.seller, null);
    const sellerPage = await sellerContext.newPage();

    try {
      await sellerPage.goto(`/admin/orders/${fixture.orderId}`);
      const deliver = sellerPage.getByRole("region", { name: "Завершение доставки" });
      await deliver.getByRole("checkbox").check();
      await deliver.getByRole("button", { name: "Отметить доставленным" }).click();
      await expect(deliver.getByRole("alert")).toContainText(RATE_LIMIT_TEXT);
      await expect(sellerPage.getByText("Заказ отмечен доставленным.")).toHaveCount(0);
      expect((await getSellerOrder(request, fixture.catalog.seller, fixture.orderId)).status).toBe(
        "shipped",
      );
    } finally {
      await sellerContext.close();
    }
  });

  test("session expired on deliver leaves the order shipped and offers login", async ({
    browser,
    request,
  }) => {
    test.slow();
    const fixture = await createManualLifecycleFixture(request);
    await prepareManualDeliveryReady(request, fixture, TRACK);
    const sellerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    await seedBrowserSession(sellerContext, fixture.catalog.seller, null);
    const sellerPage = await sellerContext.newPage();

    try {
      await sellerPage.goto(`/admin/orders/${fixture.orderId}`);
      const deliver = sellerPage.getByRole("region", { name: "Завершение доставки" });
      await deliver.getByRole("checkbox").check();
      await sellerContext.clearCookies();
      await deliver.getByRole("button", { name: "Отметить доставленным" }).click();
      await expect(sellerPage.getByRole("heading", { name: "Сессия истекла" })).toBeVisible();
      await expect(sellerPage.getByRole("button", { name: "Войти" })).toBeVisible();
      await expect(sellerPage.getByText("Заказ отмечен доставленным.")).toHaveCount(0);
      expect((await getSellerOrder(request, fixture.catalog.seller, fixture.orderId)).status).toBe(
        "shipped",
      );
    } finally {
      await sellerContext.close();
    }
  });

  test("session expired on buyer ack shows the inline error, no success", async ({
    browser,
    request,
  }) => {
    test.slow();
    const fixture = await createManualLifecycleFixture(request);
    await saveManualTrackViaApi(request, fixture.catalog.seller, fixture.orderId, TRACK);
    await shipManualOrderViaApi(request, fixture.catalog.seller, fixture.orderId, TRACK);
    const buyerContext = await browser.newContext({
      baseURL: BASE_URL,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    await seedBrowserSession(buyerContext, fixture.buyer, null);
    const buyerPage = await buyerContext.newPage();

    try {
      await buyerPage.route(`**/api/orders/${fixture.orderId}/acknowledge`, (route) =>
        route.fulfill({ status: 401, json: { error: "unauthorized" } }),
      );
      await buyerPage.goto(`/orders/${fixture.orderId}`);
      const ack = buyerPage.getByRole("region", { name: "Условия доставки продавцом" });
      await expect(ack).toBeVisible();
      const checkboxes = ack.getByRole("checkbox");
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      await checkboxes.nth(2).check();
      await ack.getByRole("button", { name: "Подтвердить условия" }).click();
      await expect(ack.getByRole("alert")).toContainText("Сессия истекла. Войдите снова.");
      await expect(ack.getByText("Подтверждение сохранено.")).toHaveCount(0);
    } finally {
      await buyerContext.close();
    }
  });

  test("files on shows the file input and the mock upload path, without S3", async ({
    browser,
  }) => {
    test.slow();
    const file = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const storageKey = `manual-evidence/${STUB_ORDER_ID}/d4-mock-receipt`;
    const uploadUrl = "http://127.0.0.1:5175/mock-upload/d4-receipt";
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:5175",
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    const page = await context.newPage();
    const deliverBodies: Array<Record<string, unknown>> = [];
    const putRequests: Array<{
      contentType: string | undefined;
      length: number;
      hasCookie: boolean;
      hasAuthorization: boolean;
    }> = [];
    await stubSellerAdmin(page);
    await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/manual-evidence/upload-url`, (route) =>
      route.fulfill({
        status: 200,
        json: {
          storageKey,
          uploadUrl,
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
        },
      }),
    );
    await page.route(uploadUrl, (route) => {
      const headers = route.request().headers();
      putRequests.push({
        contentType: headers["content-type"],
        length: route.request().postDataBuffer()?.length ?? 0,
        hasCookie: headers["cookie"] !== undefined,
        hasAuthorization: headers["authorization"] !== undefined,
      });
      return route.fulfill({ status: 200, body: "" });
    });
    await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/deliver`, (route) => {
      deliverBodies.push(route.request().postDataJSON() as Record<string, unknown>);
      return route.fulfill({
        status: 200,
        json: { order: { ...STUB_ORDER, status: "delivered", deliveredAt: STUB_CREATED_AT } },
      });
    });

    try {
      await page.goto(`http://127.0.0.1:5175/admin/orders/${STUB_ORDER_ID}`);
      const deliver = page.getByRole("region", { name: "Завершение доставки" });
      await expect(deliver.getByRole("radiogroup", { name: "Тип доказательства" })).toBeVisible();
      await deliver.getByRole("radio", { name: "Квитанция" }).check();
      const fileInput = deliver.getByLabel("Файл");
      await expect(fileInput).toBeVisible();
      await fileInput.setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: file });
      await deliver.getByRole("checkbox").check();
      const deliverButton = deliver.getByRole("button", { name: "Отметить доставленным" });
      await expect(deliverButton).toBeEnabled();
      await deliverButton.click();
      await expect(page.getByText("Заказ отмечен доставленным.", { exact: true })).toBeVisible();

      expect(putRequests).toHaveLength(1);
      expect(putRequests[0]?.contentType).toBe("image/png");
      expect(putRequests[0]?.length).toBe(file.length);
      expect(putRequests[0]?.hasCookie, "signed PUT must not send the session cookie").toBe(false);
      expect(
        putRequests[0]?.hasAuthorization,
        "signed PUT must not send an Authorization header",
      ).toBe(false);
      expect(deliverBodies).toHaveLength(1);
      expect(deliverBodies[0]).toMatchObject({
        evidenceType: "receipt",
        evidenceRef: storageKey,
        evidenceSha256: createHash("sha256").update(file).digest("hex"),
        sellerAcknowledged: true,
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
      });
    } finally {
      await context.close();
    }
  });
});

function watchNetwork(page: Page, foreignRequests: string[], uploadRequests: string[]): void {
  const origin = new URL(BASE_URL).origin;
  page.on("request", (event) => {
    const url = new URL(event.url());
    if (url.protocol === "http:" || url.protocol === "https:") {
      if (url.origin !== origin) {
        foreignRequests.push(event.url());
      }
      if (url.pathname.endsWith("/manual-evidence/upload-url")) {
        uploadRequests.push(event.url());
      }
    }
  });
}

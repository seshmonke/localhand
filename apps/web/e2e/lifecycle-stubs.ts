import type { Page } from "@playwright/test";

/** Shared seller admin stubs for the lifecycle UI specs (no API/DB). */
export const STUB_ORDER_ID = 4242;
export const STUB_CREATED_AT = "2026-12-01T10:00:00.000Z";
export const STUB_TRACK = "RA123456789RU";
export const STUB_CARRIER = "Почта России";

export const STUB_DELIVERY = {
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
  carrier: STUB_CARRIER,
  trackNumber: STUB_TRACK,
  lastStatusCode: "MANUAL",
  lastStatusAt: STUB_CREATED_AT,
};

export const STUB_ORDER = {
  id: STUB_ORDER_ID,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "shipped",
  totalKopecks: 420_000,
  buyerPhone: ["+7", "000", "000", "00", "00"].join(""),
  comment: null,
  createdAt: STUB_CREATED_AT,
  shippedAt: STUB_CREATED_AT,
  deliveredAt: null,
  delivery: STUB_DELIVERY,
  items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
};

export type StubOrder = typeof STUB_ORDER;

/**
 * Seller order page responses for a manual `seller_reported` delivery.
 * Routes are fulfilled in the browser, so axe specs need neither the API nor
 * the DB. `order` and `delivery` are mutable for the mock-upload success.
 */
export async function stubSellerAdmin(
  page: Page,
  order: StubOrder = STUB_ORDER,
  delivery: typeof STUB_DELIVERY = STUB_DELIVERY,
): Promise<void> {
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") } } }),
  );
  await page.route(`**/api/seller/orders/${STUB_ORDER_ID}`, (route) =>
    route.fulfill({ json: { order } }),
  );
  await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/payment`, (route) =>
    route.fulfill({ json: { payment: null } }),
  );
  await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/events`, (route) =>
    route.fulfill({ json: { events: [] } }),
  );
  await page.route(`**/api/seller/orders/${STUB_ORDER_ID}/delivery`, (route) =>
    route.fulfill({ json: { delivery, events: [] } }),
  );
}

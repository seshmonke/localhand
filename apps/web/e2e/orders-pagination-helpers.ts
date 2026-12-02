import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { CheckoutResponseSchema, OrderListResponseSchema } from "@localhand/shared";
import {
  BASE_URL,
  createPublishedCatalog,
  DEFAULT_DIMENSIONS,
  DEFAULT_RECIPIENT_NAME,
  findDeliveryOrigin,
  findDeliveryPoint,
  loginViaApi,
  requireDevSmsProvider,
  type ApiSession,
} from "./helpers.js";
import { deliveryProviderAvailable } from "./lifecycle-helpers.js";

export const ROLES = {
  buyer: { list: "/orders", api: "/api/orders/mine", detail: /^Подробнее$/ },
  seller: { list: "/admin/orders", api: "/api/seller/orders", detail: /^Открыть( заказ)?$/ },
} as const;
export type OrderRole = keyof typeof ROLES;

export const LIST_LABEL = "Страницы заказов";
export const PAGE_SIZE = 20;

export type PaginationFixture = {
  session: ApiSession;
  emptySession: ApiSession;
  ids: number[];
  nextCursor: string;
  earlyCursor: string;
};

/** Real checkout only. Three shops yield 25 buyer orders in nine checkouts; two
 * other buyers bring the primary shop to 25 without bypassing the rate limit. */
export async function createPaginationFixtures(
  request: APIRequestContext,
): Promise<Record<OrderRole, PaginationFixture>> {
  expect(new URL(BASE_URL).hostname, "use a dedicated loopback test stack").toMatch(
    /^(localhost|127\.0\.0\.1)$/,
  );
  await requireDevSmsProvider(request);
  const withDelivery = await deliveryProviderAvailable(request);
  const destination = withDelivery ? await findDeliveryPoint(request) : null;
  const origin = withDelivery ? await findDeliveryOrigin(request) : null;
  const options = origin
    ? {
        dimensions: DEFAULT_DIMENSIONS,
        deliveryOrigin: {
          cdekCityCode: origin.cityCode,
          cdekCityName: origin.cityName,
          cdekShipmentPoint: origin.pointCode,
        },
      }
    : {};

  const catalogs = [];
  for (const name of ["E2E Куртка", "E2E Шарф", "E2E Шапка"]) {
    catalogs.push(await createPublishedCatalog(request, [name], options));
  }
  const primary = catalogs[0]!;
  const emptyShop = await createPublishedCatalog(request, [], options);
  const buyer = await loginViaApi(request);
  const otherBuyers = [await loginViaApi(request), await loginViaApi(request)];

  async function checkoutData(productIds: number[]) {
    const items = productIds.map((productId) => ({ productId }));
    if (!destination) return { items };
    const { cityCode, pointCode } = destination;
    const quote = await request.post("/api/delivery/quote", {
      data: { items, cityCode, pointCode },
    });
    expect(quote.status(), "fixture delivery quote").toBe(200);
    const { quoteToken } = (await quote.json()) as { quoteToken: string };
    return {
      items,
      delivery: { cityCode, pointCode, quoteToken, recipientName: DEFAULT_RECIPIENT_NAME },
    };
  }

  const allShops = await checkoutData(catalogs.map((catalog) => catalog.products[0]!.id));
  const oneShop = await checkoutData([primary.products[0]!.id]);
  const ids = { buyer: [] as number[], seller: [] as number[] };

  async function checkout(session: ApiSession, data: typeof allShops) {
    const response = await request.post("/api/checkout", {
      headers: { cookie: session.cookie },
      data: { ...data, clientCheckoutId: randomUUID() },
    });
    expect(response.status(), "fixture checkout").toBe(201);
    const { orders } = CheckoutResponseSchema.parse(await response.json());
    expect(orders).toHaveLength(data.items.length);
    for (const order of orders) {
      if (session === buyer) ids.buyer.push(order.id);
      if (order.shop.slug === primary.shop.slug) ids.seller.push(order.id);
    }
  }

  for (let i = 0; i < 8; i++) await checkout(buyer, allShops);
  await checkout(buyer, oneShop);
  for (const otherBuyer of otherBuyers) {
    for (let i = 0; i < 8; i++) await checkout(otherBuyer, oneShop);
  }

  async function fixture(role: OrderRole, session: ApiSession, emptySession: ApiSession) {
    const expected = ids[role].sort((a, b) => b - a);
    expect(expected).toHaveLength(25);
    async function cursorAt(limit: number) {
      const response = await request.get(`${ROLES[role].api}?limit=${limit}`, {
        headers: { cookie: session.cookie },
      });
      expect(response.status(), `${role} cursor fixture`).toBe(200);
      const result = OrderListResponseSchema.parse(await response.json());
      expect(result.total).toBe(25);
      expect(result.orders.map((order) => order.id)).toEqual(expected.slice(0, limit));
      expect(result.nextCursor).not.toBeNull();
      return result.nextCursor!;
    }
    return {
      session,
      emptySession,
      ids: expected,
      nextCursor: await cursorAt(PAGE_SIZE),
      earlyCursor: await cursorAt(1),
    };
  }

  return {
    buyer: await fixture("buyer", buyer, emptyShop.seller),
    seller: await fixture("seller", primary.seller, emptyShop.seller),
  };
}

export function detailLinks(page: Page, role: OrderRole) {
  return page.getByRole("region", { name: LIST_LABEL }).getByRole("link", {
    name: ROLES[role].detail,
  });
}

export async function expectRenderedOrders(page: Page, role: OrderRole, ids: number[]) {
  const links = detailLinks(page, role);
  const hrefs = ids.map((id) => `${ROLES[role].list}/${id}`);
  await expect
    .poll(() => links.evaluateAll((elements) => elements.map((e) => e.getAttribute("href"))))
    .toEqual(hrefs);
}

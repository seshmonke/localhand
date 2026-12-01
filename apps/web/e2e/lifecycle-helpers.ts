import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext } from "@playwright/test";
import { BUYER_TERMS_HASH, BUYER_TERMS_VERSION, type OrderStatus } from "@localhand/shared";
import {
  createPublishedCatalog,
  loginViaApi,
  uniquePhone,
  type ApiSession,
  type CatalogFixture,
} from "./helpers.js";
import { connectPaymentsViaApi, payOrderViaFake } from "./payments-helpers.js";

/**
 * Manual delivery lifecycle (08) fixtures. The manual track/handover flow is a
 * fallback for a stack without a carrier provider: the seller registers a
 * manual delivery after checkout, so the API must run with DELIVERY_PROVIDER
 * unset for these specs. The regular delivery specs need the fake provider and
 * therefore run against a differently configured API.
 */

export type ManualLifecycleFixture = {
  catalog: CatalogFixture;
  buyer: ApiSession;
  orderId: number;
};

export type LifecycleOrder = {
  id: number;
  status: OrderStatus;
  delivery: {
    provider: string;
    status: string;
    carrier: string | null;
    trackNumber: string | null;
    providerOrderId: string | null;
  } | null;
};

/** True when the stack has a configured carrier/delivery provider. */
export async function deliveryProviderAvailable(request: APIRequestContext): Promise<boolean> {
  const response = await request.get("/api/delivery/cities?query=");
  if (response.status() === 200) {
    return true;
  }
  if (response.status() === 502) {
    return false;
  }
  throw new Error(
    `GET /api/delivery/cities returned HTTP ${response.status()}: ${await response.text()}`,
  );
}

export async function requireManualOnlyStack(request: APIRequestContext): Promise<void> {
  if (await deliveryProviderAvailable(request)) {
    throw new Error(
      "the manual lifecycle e2e needs an API without DELIVERY_PROVIDER: " +
        "manual track is inserted for an order without a carrier delivery snapshot. " +
        "Restart the API with DELIVERY_PROVIDER unset and keep the fake payments provider on.",
    );
  }
}

/**
 * Paid order without a delivery snapshot (checkout without `delivery`), which
 * is the state the manual fallback starts from. Uses the real checkout and the
 * fake payment provider; no direct DB writes.
 */
export async function createPaidOrderWithoutDelivery(
  request: APIRequestContext,
  catalog: CatalogFixture,
  buyer: ApiSession,
): Promise<number> {
  const response = await request.post("/api/checkout", {
    headers: { cookie: buyer.cookie },
    data: {
      items: catalog.products.map((product) => ({ productId: product.id })),
      clientCheckoutId: randomUUID(),
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  const payload = (await response.json()) as {
    orders: Array<{ id: number; delivery: unknown }>;
  };
  const order = payload.orders[0];
  expect(order?.delivery, "manual lifecycle fixture must start without a delivery").toBeNull();
  if (!order) {
    throw new Error("checkout did not return an order");
  }

  await payOrderViaFake(request, buyer, order.id);
  return order.id;
}

export async function createManualLifecycleFixture(
  request: APIRequestContext,
): Promise<ManualLifecycleFixture> {
  await requireManualOnlyStack(request);
  const catalog = await createPublishedCatalog(request, ["E2E Ручная доставка"]);
  const buyer = await loginViaApi(request, uniquePhone());
  await connectPaymentsViaApi(request, catalog.seller);
  const orderId = await createPaidOrderWithoutDelivery(request, catalog, buyer);
  return { catalog, buyer, orderId };
}

export async function saveManualTrackViaApi(
  request: APIRequestContext,
  seller: ApiSession,
  orderId: number,
  trackNumber: string,
  carrier = "Почта России",
): Promise<void> {
  const response = await request.patch(`/api/seller/orders/${orderId}/delivery`, {
    headers: { cookie: seller.cookie },
    data: { carrier, trackNumber },
  });
  expect(response.status(), await response.text()).toBe(200);
}

export async function shipManualOrderViaApi(
  request: APIRequestContext,
  seller: ApiSession,
  orderId: number,
  trackNumber: string,
): Promise<void> {
  const response = await request.post(`/api/seller/orders/${orderId}/ship`, {
    headers: { cookie: seller.cookie },
    data: { trackNumber },
  });
  expect(response.status(), await response.text()).toBe(200);
}

export const BUYER_ACK_SCOPES = ["platform_role", "seller_terms", "pii_transfer"] as const;

/** Records the three required BUYER policy acknowledgments through the API. */
export async function acknowledgeBuyerTermsViaApi(
  request: APIRequestContext,
  buyer: ApiSession,
  orderId: number,
): Promise<void> {
  for (const scope of BUYER_ACK_SCOPES) {
    const response = await request.post(`/api/orders/${orderId}/acknowledge`, {
      headers: { cookie: buyer.cookie },
      data: {
        scope,
        termsVersion: BUYER_TERMS_VERSION,
        termsHash: BUYER_TERMS_HASH,
        acknowledged: true,
      },
    });
    expect(response.status(), await response.text()).toBe(200);
  }
}

/** Manual delivery in `seller_reported` with the buyer ack already recorded. */
export async function prepareManualDeliveryReady(
  request: APIRequestContext,
  fixture: ManualLifecycleFixture,
  trackNumber: string,
): Promise<void> {
  await saveManualTrackViaApi(request, fixture.catalog.seller, fixture.orderId, trackNumber);
  await shipManualOrderViaApi(request, fixture.catalog.seller, fixture.orderId, trackNumber);
  await acknowledgeBuyerTermsViaApi(request, fixture.buyer, fixture.orderId);
}

export async function getSellerOrder(
  request: APIRequestContext,
  seller: ApiSession,
  orderId: number,
): Promise<LifecycleOrder> {
  const response = await request.get(`/api/seller/orders/${orderId}`, {
    headers: { cookie: seller.cookie },
  });
  expect(response.status(), await response.text()).toBe(200);
  return ((await response.json()) as { order: LifecycleOrder }).order;
}

/**
 * Exhausts the per-user seller lifecycle rate limit (30/min). The replay ship
 * requests are idempotent and do not change the order. Returns the number of
 * requests sent, including the 429.
 */
export async function exhaustSellerLifecycleLimit(
  request: APIRequestContext,
  seller: ApiSession,
  orderId: number,
): Promise<number> {
  let sent = 0;
  for (; sent < 31; sent += 1) {
    const response = await request.post(`/api/seller/orders/${orderId}/ship`, {
      headers: { cookie: seller.cookie },
    });
    if (response.status() === 429) {
      return sent + 1;
    }
    expect(response.status(), await response.text()).toBe(200);
  }
  throw new Error("seller lifecycle rate limit was not reached");
}

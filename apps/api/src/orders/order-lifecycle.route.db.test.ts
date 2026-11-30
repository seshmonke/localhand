import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE_NAME } from "../auth/session.js";

const testDatabaseUrl = process.env.DATABASE_URL_TEST;
const describeWithDb = testDatabaseUrl ? describe : describe.skip;
const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));
const routeSource = readFileSync(new URL("./order-lifecycle.route.ts", import.meta.url), "utf8");
const serviceSource = readFileSync(
  new URL("./order-lifecycle.service.ts", import.meta.url),
  "utf8",
);

type AppModule = typeof import("../app.js");
type DbClientModule = typeof import("../db/client.js");
type TestApp = ReturnType<AppModule["buildApp"]>;
type Session = { id: number; phone: string; cookie: string };

let appModule!: AppModule;
let app!: TestApp;
let dbClient!: DbClientModule;
let userSequence = 0;

function pool() {
  return dbClient.requirePool();
}

function nextPhone(): string {
  userSequence += 1;
  return `+7999${String(userSequence).padStart(7, "0")}`;
}

function cookieFor(id: number): string {
  return `${SESSION_COOKIE_NAME}=${app.jwt.sign({ sub: id })}`;
}

async function createUser(): Promise<Session> {
  const phone = nextPhone();
  const result = await pool().query<{ id: number }>(
    "INSERT INTO users (phone) VALUES ($1) RETURNING id",
    [phone],
  );
  const id = result.rows[0]?.id as number;
  return { id, phone, cookie: cookieFor(id) };
}

type Seller = Session & { shopId: number };

async function createSeller(): Promise<Seller> {
  const user = await createUser();
  const seller = await pool().query<{ id: number }>(
    "INSERT INTO sellers (display_name, user_id) VALUES ('Тестовый продавец', $1) RETURNING id",
    [user.id],
  );
  const shop = await pool().query<{ id: number }>(
    "INSERT INTO shops (seller_id, slug, name, status) VALUES ($1, $2, 'Тестовый магазин', 'published') RETURNING id",
    [seller.rows[0]?.id, `shop-${randomUUID().slice(0, 8)}`],
  );
  return { ...user, shopId: shop.rows[0]?.id as number };
}

type DeliveryFixture = { provider: string; status: string; trackNumber?: string | null };

function manualDelivery(
  status = "manual",
  trackNumber: string | null = "TRACK-1",
): DeliveryFixture {
  return { provider: "manual", status, trackNumber };
}

function cdekDelivery(status: string, trackNumber: string | null = "CDEK-TRACK"): DeliveryFixture {
  return { provider: "cdek", status, trackNumber };
}

async function createOrder(
  buyer: Session,
  shopId: number,
  status: string,
  delivery?: DeliveryFixture,
): Promise<number> {
  const shippedAt = status === "shipped" || status === "delivered" ? new Date() : null;
  const deliveredAt = status === "delivered" ? new Date() : null;
  const created = await pool().query<{ id: number }>(
    `INSERT INTO orders (buyer_user_id, shop_id, status, total_kopecks, buyer_phone, client_checkout_id, shipped_at, delivered_at)
     VALUES ($1, $2, $3, 100000, $4, $5, $6, $7)
     RETURNING id`,
    [buyer.id, shopId, status, buyer.phone, randomUUID(), shippedAt, deliveredAt],
  );
  const orderId = created.rows[0]?.id as number;
  await pool().query(
    "INSERT INTO order_items (order_id, product_id, name, price_kopecks, quantity) VALUES ($1, NULL, 'Товар', 100000, 1)",
    [orderId],
  );
  if (delivery) {
    await pool().query(
      `INSERT INTO order_deliveries
         (order_id, provider, status, city_code, city_name, point_code, point_address,
          recipient_name, recipient_phone, price_kopecks, carrier, track_number,
          provider_order_id, provider_number, last_status_code, last_status_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Иван Тестов', $8, $9, $10, $11, $12, $13, $14, now())`,
      [
        orderId,
        delivery.provider,
        delivery.status,
        delivery.provider === "manual" ? 0 : 44,
        delivery.provider === "manual" ? "—" : "Москва",
        delivery.provider === "manual" ? "manual" : "SPB001",
        delivery.provider === "manual" ? "—" : "ПВЗ",
        buyer.phone,
        delivery.provider === "manual" ? 0 : 38_000,
        delivery.provider === "manual" ? "Почта" : null,
        delivery.trackNumber ?? null,
        delivery.provider === "manual" ? null : `cdek-${randomUUID()}`,
        delivery.provider === "manual" ? null : `num-${randomUUID().slice(0, 8)}`,
        delivery.provider === "manual" ? "MANUAL" : "CREATED",
      ],
    );
  }
  return orderId;
}

function call(user: Session | null, method: "GET" | "POST", url: string, payload?: unknown) {
  return app.inject({
    method,
    url,
    ...(user ? { headers: { cookie: user.cookie } } : {}),
    ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }),
  });
}

async function orderRow(orderId: number) {
  const result = await pool().query<{
    status: string;
    shipped_at: Date | null;
    delivered_at: Date | null;
  }>("SELECT status, shipped_at, delivered_at FROM orders WHERE id = $1", [orderId]);
  return result.rows[0];
}

async function deliveryRow(orderId: number) {
  const result = await pool().query<{ status: string; track_number: string | null }>(
    "SELECT status, track_number FROM order_deliveries WHERE order_id = $1",
    [orderId],
  );
  return result.rows[0];
}

async function count(table: string, orderId: number, extra = ""): Promise<number> {
  const result = await pool().query<{ count: number }>(
    `SELECT count(*)::int AS count FROM ${table} WHERE order_id = $1 ${extra}`,
    [orderId],
  );
  return result.rows[0]?.count ?? 0;
}

async function countDeliveryEvents(orderId: number, extra = ""): Promise<number> {
  const result = await pool().query<{ count: number }>(
    `SELECT count(*)::int AS count
       FROM delivery_events event
       JOIN order_deliveries delivery ON delivery.id = event.delivery_id
      WHERE delivery.order_id = $1 ${extra}`,
    [orderId],
  );
  return result.rows[0]?.count ?? 0;
}

describeWithDb("order lifecycle API core", () => {
  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }
    process.env.DATABASE_URL = testDatabaseUrl;
    dbClient = await import("../db/client.js");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(dbClient.requireDb(), { migrationsFolder });
    appModule = await import("../app.js");
    app = appModule.buildApp({ reconcile: false, deliveryReconcile: false });
    await app.ready();
  });

  afterAll(async () => {
    await app?.close();
    await dbClient?.requirePool().end();
  });

  beforeEach(async () => {
    await pool().query(
      "TRUNCATE TABLE order_terms_acknowledgments, order_manual_evidence, order_status_events, delivery_events, order_deliveries, payments, seller_payment_accounts, order_items, orders, products, shops, sellers, users, otp_codes CASCADE",
    );
  });

  it("rejects missing sessions and foreign orders with 401/404 and no-store", async () => {
    const seller = await createSeller();
    const intruder = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid", manualDelivery());

    for (const [method, url] of [
      ["POST", `/seller/orders/${orderId}/ship`],
      ["GET", `/seller/orders/${orderId}/events`],
      ["POST", `/orders/${orderId}/deliver`],
      ["GET", `/orders/${orderId}/events`],
    ] as const) {
      const response = await call(null, method, url);
      expect(response.statusCode).toBe(401);
      expect(response.headers["cache-control"]).toBe("no-store");
    }

    for (const [method, url] of [
      ["POST", `/seller/orders/${orderId}/ship`],
      ["POST", `/seller/orders/${orderId}/deliver`],
      ["GET", `/seller/orders/${orderId}/events`],
      ["POST", `/orders/${orderId}/deliver`],
      ["GET", `/orders/${orderId}/events`],
    ] as const) {
      const response = await call(intruder, method, url);
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: "not_found" });
    }
    expect((await orderRow(orderId))?.status).toBe("paid");
  });

  it("ships a manual order in one transaction, binds the track and replays as a no-op", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid", manualDelivery());

    const mismatch = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(mismatch.statusCode).toBe(400);
    expect(mismatch.json()).toEqual({ error: "track_mismatch" });
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect(await count("order_status_events", orderId)).toBe(0);

    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
    });
    expect(shipped.statusCode).toBe(200);
    const shippedAt = shipped.json<{ order: { status: string; shippedAt: string } }>().order
      .shippedAt;
    expect(shipped.json().order.status).toBe("shipped");
    expect(shippedAt).toEqual(expect.any(String));

    expect(await orderRow(orderId)).toMatchObject({ status: "shipped" });
    expect((await deliveryRow(orderId))?.status).toBe("seller_reported");
    expect((await deliveryRow(orderId))?.track_number).toBe("TRACK-1");
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await countDeliveryEvents(orderId, "AND event.status_code = 'seller_reported'")).toBe(1);

    const replay = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
    });
    expect(replay.statusCode).toBe(200);
    expect(replay.json<{ order: { shippedAt: string } }>().order.shippedAt).toBe(shippedAt);
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await countDeliveryEvents(orderId)).toBe(1);
  });

  it("rejects manual ship without a track, from unpaid states and with a client status", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const cases: Array<{ status: string; delivery: DeliveryFixture | null; code: string }> = [
      { status: "paid", delivery: null, code: "shipment_required" },
      { status: "paid", delivery: manualDelivery("canceled"), code: "shipment_required" },
      { status: "paid", delivery: manualDelivery("failed"), code: "shipment_required" },
      { status: "new", delivery: manualDelivery(), code: "order_not_paid" },
      {
        status: "delivered",
        delivery: cdekDelivery("delivered"),
        code: "invalid_order_transition",
      },
    ];

    for (const item of cases) {
      const orderId = await createOrder(
        buyer,
        seller.shopId,
        item.status,
        item.delivery ?? undefined,
      );
      const response = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ error: item.code });
      expect((await orderRow(orderId))?.status).toBe(item.status);
      expect(await count("order_status_events", orderId)).toBe(0);
    }

    const orderId = await createOrder(buyer, seller.shopId, "paid", manualDelivery());
    const body = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      status: "delivered",
    });
    expect(body.statusCode).toBe(400);
    expect(body.json()).toEqual({ error: "invalid_request" });
    expect((await orderRow(orderId))?.status).toBe("paid");
  });

  it("ships CDEK only after a real handoff and never accepts a body track", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid", cdekDelivery("created"));

    const created = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
    expect(created.statusCode).toBe(409);
    expect(created.json()).toEqual({ error: "delivery_not_in_transit" });

    const withBody = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(withBody.statusCode).toBe(400);
    expect(withBody.json()).toEqual({ error: "invalid_request" });
    expect((await orderRow(orderId))?.status).toBe("paid");

    await pool().query("UPDATE order_deliveries SET status = 'in_transit' WHERE order_id = $1", [
      orderId,
    ]);
    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
    expect(shipped.statusCode).toBe(200);
    expect(shipped.json().order.status).toBe("shipped");
    expect((await deliveryRow(orderId))?.status).toBe("in_transit");
    expect(await count("order_status_events", orderId)).toBe(1);

    const replay = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
    expect(replay.statusCode).toBe(200);
    expect(await count("order_status_events", orderId)).toBe(1);
  });

  it("lets the buyer confirm only a tracked delivery marked delivered", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "shipped", cdekDelivery("in_transit"));

    const early = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(early.statusCode).toBe(409);
    expect(early.json()).toEqual({ error: "delivery_not_delivered" });

    const manualOrder = await createOrder(
      buyer,
      seller.shopId,
      "shipped",
      manualDelivery("seller_reported"),
    );
    const manual = await call(buyer, "POST", `/orders/${manualOrder}/deliver`);
    expect(manual.statusCode).toBe(409);
    expect(manual.json()).toEqual({ error: "buyer_confirm_unavailable" });

    const paidOrder = await createOrder(buyer, seller.shopId, "paid", cdekDelivery("delivered"));
    const notShipped = await call(buyer, "POST", `/orders/${paidOrder}/deliver`);
    expect(notShipped.statusCode).toBe(409);
    expect(notShipped.json()).toEqual({ error: "order_not_shipped" });

    const withStatus = await call(buyer, "POST", `/orders/${orderId}/deliver`, {
      status: "delivered",
    });
    expect(withStatus.statusCode).toBe(400);
    expect(withStatus.json()).toEqual({ error: "invalid_request" });

    await pool().query("UPDATE order_deliveries SET status = 'delivered' WHERE order_id = $1", [
      orderId,
    ]);
    const delivered = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(delivered.json().order.deliveredAt).toEqual(expect.any(String));
    expect(await count("order_status_events", orderId)).toBe(1);
    expect((await orderRow(orderId))?.status).toBe("delivered");

    const replay = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(replay.statusCode).toBe(200);
    expect(await count("order_status_events", orderId)).toBe(1);
  });

  it("lets the seller confirm a carrier delivery", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "shipped", cdekDelivery("in_transit"));

    const early = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
    expect(early.statusCode).toBe(409);
    expect(early.json()).toEqual({ error: "delivery_not_delivered" });

    await pool().query("UPDATE order_deliveries SET status = 'delivered' WHERE order_id = $1", [
      orderId,
    ]);
    const delivered = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await count("order_status_events", orderId, "AND actor_role = 'seller'")).toBe(1);

    const replay = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
    expect(replay.statusCode).toBe(200);
    expect(await count("order_status_events", orderId)).toBe(1);
  });

  it("returns the same PII-free history to buyer and seller in ascending order", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid", cdekDelivery("in_transit"));
    expect((await call(seller, "POST", `/seller/orders/${orderId}/ship`)).statusCode).toBe(200);
    await pool().query("UPDATE order_deliveries SET status = 'delivered' WHERE order_id = $1", [
      orderId,
    ]);
    expect((await call(buyer, "POST", `/orders/${orderId}/deliver`)).statusCode).toBe(200);

    const buyerEvents = await call(buyer, "GET", `/orders/${orderId}/events`);
    const sellerEvents = await call(seller, "GET", `/seller/orders/${orderId}/events`);
    expect(buyerEvents.statusCode).toBe(200);
    expect(sellerEvents.json()).toEqual(buyerEvents.json());
    expect(buyerEvents.json()).toEqual({
      events: [
        {
          fromStatus: "paid",
          toStatus: "shipped",
          actorRole: "seller",
          occurredAt: expect.any(String),
        },
        {
          fromStatus: "shipped",
          toStatus: "delivered",
          actorRole: "buyer",
          occurredAt: expect.any(String),
        },
      ],
    });
    const serialized = JSON.stringify(buyerEvents.json());
    expect(serialized).not.toMatch(/actorUserId|phone|comment|track|address/i);

    const oldOrder = await createOrder(buyer, seller.shopId, "paid");
    expect((await call(buyer, "GET", `/orders/${oldOrder}/events`)).json()).toEqual({ events: [] });
  });

  it("rate limits by user after auth, keeps state and never caches", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid");

    for (let index = 0; index < 31; index += 1) {
      const response = await call(null, "POST", `/seller/orders/${orderId}/ship`);
      expect(response.statusCode).toBe(401);
    }

    for (let index = 0; index < 30; index += 1) {
      const response = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
      expect(response.statusCode).toBe(409);
    }
    const limited = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toEqual({ error: "rate_limited" });
    expect(limited.headers["cache-control"]).toBe("no-store");
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect(await count("order_status_events", orderId)).toBe(0);

    for (let index = 0; index < 60; index += 1) {
      const response = await call(buyer, "GET", `/orders/${orderId}/events`);
      expect(response.statusCode).toBe(200);
    }
    expect((await call(buyer, "GET", `/orders/${orderId}/events`)).statusCode).toBe(429);

    const deliverOrder = await createOrder(buyer, seller.shopId, "paid");
    for (let index = 0; index < 10; index += 1) {
      expect((await call(buyer, "POST", `/orders/${deliverOrder}/deliver`)).statusCode).toBe(409);
    }
    const buyerLimited = await call(buyer, "POST", `/orders/${deliverOrder}/deliver`);
    expect(buyerLimited.statusCode).toBe(429);
    expect((await orderRow(deliverOrder))?.status).toBe("paid");
  });

  it("rejects strict bodies, oversized bodies and logs without PII", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const orderId = await createOrder(buyer, seller.shopId, "paid", manualDelivery());

    for (const response of [
      await call(seller, "POST", `/seller/orders/${orderId}/ship`, { status: "shipped" }),
      await call(buyer, "POST", `/orders/${orderId}/deliver`, { status: "delivered" }),
      await call(seller, "POST", `/seller/orders/${orderId}/deliver`, { status: "delivered" }),
    ]) {
      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ error: "invalid_request" });
    }

    const oversized = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
      padding: "x".repeat(20_000),
    });
    expect(oversized.statusCode).toBe(413);
    expect(oversized.json()).toEqual({ error: "invalid_request" });

    const guardedOrder = await createOrder(buyer, seller.shopId, "paid");
    const warnSpy = vi.spyOn(app.log, "warn");
    const guarded = await call(seller, "POST", `/seller/orders/${guardedOrder}/ship`);
    expect(guarded.statusCode).toBe(409);
    const logged = JSON.stringify(warnSpy.mock.calls.at(-1));
    expect(logged).not.toMatch(/phone|comment|TRACK-1|address/i);
    const payload = warnSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual([
      "actor_role",
      "code",
      "from_status",
      "order_id",
      "to_status",
    ]);
    warnSpy.mockRestore();

    for (const source of [routeSource, serviceSource]) {
      expect(source).not.toMatch(/console\.(?:log|info|warn|error|debug|trace)/);
      expect(source).not.toMatch(
        /(?:logger|log)\.\w+\([^)]*(?:buyerPhone|\bcomment\b|trackNumber|request\.body)/i,
      );
    }
  });
});

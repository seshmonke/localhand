import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const testDatabaseUrl = process.env.DATABASE_URL_TEST;

function assertTestDatabase(connectionString: string): void {
  const databaseName = decodeURIComponent(new URL(connectionString).pathname);
  if (!databaseName.includes("_test")) {
    throw new Error(
      'DATABASE_URL_TEST must point to a database whose name contains "_test"; refusing to truncate it',
    );
  }
}

if (testDatabaseUrl) {
  assertTestDatabase(testDatabaseUrl);
}

const describeWithDb = testDatabaseUrl ? describe : describe.skip;
const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

type DbClientModule = typeof import("../db/client.js");

let dbClient!: DbClientModule;

async function createPaidOrder(): Promise<{ orderId: number; userId: number }> {
  const pool = dbClient.requirePool();
  const phone = `test-${randomUUID()}`;
  const user = await pool.query<{ id: number }>(
    "INSERT INTO users (phone) VALUES ($1) RETURNING id",
    [phone],
  );
  const userId = user.rows[0]?.id as number;
  const seller = await pool.query<{ id: number }>(
    "INSERT INTO sellers (display_name) VALUES ('Тестовый продавец') RETURNING id",
  );
  const shop = await pool.query<{ id: number }>(
    "INSERT INTO shops (seller_id, slug, name) VALUES ($1, $2, 'Тестовый магазин') RETURNING id",
    [seller.rows[0]?.id, `audit-${randomUUID().slice(0, 8)}`],
  );
  const order = await pool.query<{ id: number }>(
    `INSERT INTO orders (buyer_user_id, shop_id, status, total_kopecks, buyer_phone, client_checkout_id)
     VALUES ($1, $2, 'paid', 100000, $3, $4) RETURNING id`,
    [userId, shop.rows[0]?.id, phone, randomUUID()],
  );
  return { orderId: order.rows[0]?.id as number, userId };
}

async function countEvents(orderId: number): Promise<number> {
  const result = await dbClient
    .requirePool()
    .query<{ count: number }>(
      "SELECT count(*)::int AS count FROM order_status_events WHERE order_id = $1",
      [orderId],
    );
  return result.rows[0]?.count ?? 0;
}

describeWithDb("order status audit helper", () => {
  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }
    process.env.DATABASE_URL = testDatabaseUrl;
    dbClient = await import("../db/client.js");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(dbClient.requireDb(), { migrationsFolder });
  });

  afterAll(async () => {
    await dbClient?.requirePool().end();
  });

  beforeEach(async () => {
    await dbClient
      .requirePool()
      .query(
        "TRUNCATE TABLE order_terms_acknowledgments, order_manual_evidence, order_status_events, delivery_events, order_deliveries, payments, seller_payment_accounts, order_items, orders, products, shops, sellers, users, otp_codes CASCADE",
      );
  });

  it("inserts the event with RETURNING and enforces one event per target status", async () => {
    const { recordOrderStatusEvent } = await import("./order-lifecycle.audit.js");
    const { orders, orderStatusEvents } = await import("../db/schema.js");
    const db = dbClient.requireDb();
    const { orderId, userId } = await createPaidOrder();
    const occurredAt = new Date();

    const eventId = await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: "shipped", shippedAt: occurredAt })
        .where(eq(orders.id, orderId));
      return recordOrderStatusEvent(tx, {
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
        actorUserId: userId,
        occurredAt,
      });
    });

    expect(eventId).toBeGreaterThan(0);
    expect(await countEvents(orderId)).toBe(1);
    await expect(
      db.insert(orderStatusEvents).values({
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
        actorUserId: userId,
        occurredAt,
      }),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("aborts the whole transition when the event conflicts, leaving the status unchanged", async () => {
    const { recordOrderStatusEvent } = await import("./order-lifecycle.audit.js");
    const { orders } = await import("../db/schema.js");
    const db = dbClient.requireDb();
    const { orderId, userId } = await createPaidOrder();
    const occurredAt = new Date();

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: "shipped", shippedAt: occurredAt })
        .where(eq(orders.id, orderId));
      await recordOrderStatusEvent(tx, {
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
        actorUserId: userId,
        occurredAt,
      });
    });

    await expect(
      db.transaction(async (tx) => {
        await tx
          .update(orders)
          .set({ status: "delivered", deliveredAt: new Date() })
          .where(eq(orders.id, orderId));
        await recordOrderStatusEvent(tx, {
          orderId,
          fromStatus: "paid",
          toStatus: "shipped",
          actorRole: "seller",
          actorUserId: userId,
          occurredAt,
        });
      }),
    ).rejects.toMatchObject({ cause: { code: "23505" } });

    const [order] = await db
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId));
    expect(order?.status).toBe("shipped");
    expect(await countEvents(orderId)).toBe(1);
  });

  it("enforces lifecycle timestamp invariants including shipped_at <= delivered_at", async () => {
    const { orderId } = await createPaidOrder();
    const pool = dbClient.requirePool();
    await expect(
      pool.query("UPDATE orders SET status = 'shipped' WHERE id = $1", [orderId]),
    ).rejects.toMatchObject({ code: "23514" });
    await expect(
      pool.query("UPDATE orders SET shipped_at = now() WHERE id = $1", [orderId]),
    ).rejects.toMatchObject({ code: "23514" });

    const shippedAt = new Date("2026-12-01T10:00:00.000Z");
    await pool.query("UPDATE orders SET status = 'shipped', shipped_at = $2 WHERE id = $1", [
      orderId,
      shippedAt,
    ]);
    await expect(
      pool.query("UPDATE orders SET status = 'delivered', delivered_at = $2 WHERE id = $1", [
        orderId,
        new Date(shippedAt.getTime() - 1000),
      ]),
    ).rejects.toMatchObject({ code: "23514" });

    const deliveredAt = new Date(shippedAt.getTime() + 1000);
    await pool.query("UPDATE orders SET status = 'delivered', delivered_at = $2 WHERE id = $1", [
      orderId,
      deliveredAt,
    ]);
    const stored = await pool.query<{ status: string; shipped_at: Date; delivered_at: Date }>(
      "SELECT status, shipped_at, delivered_at FROM orders WHERE id = $1",
      [orderId],
    );
    expect(stored.rows[0]?.status).toBe("delivered");
    expect(stored.rows[0]?.shipped_at.getTime()).toBeLessThanOrEqual(
      stored.rows[0]?.delivered_at.getTime() ?? 0,
    );
    await expect(
      pool.query("UPDATE orders SET delivered_at = $2 WHERE id = $1", [
        orderId,
        new Date(shippedAt.getTime() - 1000),
      ]),
    ).rejects.toMatchObject({ code: "23514" });
  });

  it("enforces evidence unique/hash constraints and acknowledgment version uniqueness", async () => {
    const { orderId, userId } = await createPaidOrder();
    const pool = dbClient.requirePool();
    const order = await pool.query<{ buyer_phone: string }>(
      "SELECT buyer_phone FROM orders WHERE id = $1",
      [orderId],
    );
    const delivery = await pool.query<{ id: number }>(
      `INSERT INTO order_deliveries
         (order_id, provider, status, city_code, city_name, point_code, point_address,
          recipient_name, recipient_phone, price_kopecks, carrier, track_number)
       VALUES ($1, 'manual', 'manual', 0, '—', 'manual', '—', 'Иван Тестов', $2, 0, 'Почта', 'TRACK-1')
       RETURNING id`,
      [orderId, order.rows[0]?.buyer_phone],
    );
    const deliveryId = delivery.rows[0]?.id as number;
    const hex = (value: string) => value.repeat(64);
    const insertEvidence = (type: string, sha256: string) =>
      pool.query(
        `INSERT INTO order_manual_evidence
           (order_id, delivery_id, type, storage_key, content_type, size_bytes, sha256, actor_user_id)
         VALUES ($1, $2, $3, NULL, NULL, NULL, $4, $5)`,
        [orderId, deliveryId, type, sha256, userId],
      );

    await expect(insertEvidence("track", hex("a"))).resolves.toBeDefined();
    await expect(insertEvidence("track", hex("a"))).rejects.toMatchObject({ code: "23505" });
    await expect(insertEvidence("handover_code", hex("a"))).resolves.toBeDefined();
    await expect(insertEvidence("track", hex("A"))).rejects.toMatchObject({ code: "23514" });
    await expect(insertEvidence("track", "abc")).rejects.toMatchObject({ code: "23514" });

    const insertAck = (party: string, scope: string, version: string, hash = hex("c")) =>
      pool.query(
        `INSERT INTO order_terms_acknowledgments
           (order_id, party, user_id, scope, terms_version, terms_hash)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [orderId, party, userId, scope, version, hash],
      );

    await expect(insertAck("buyer", "platform_role", "v1")).resolves.toBeDefined();
    await expect(insertAck("buyer", "platform_role", "v1")).rejects.toMatchObject({
      code: "23505",
    });
    await expect(insertAck("buyer", "platform_role", "v2")).resolves.toBeDefined();
    await expect(insertAck("buyer", "seller_terms", "v1")).resolves.toBeDefined();
    await expect(insertAck("seller", "platform_role", "v1", hex("d"))).resolves.toBeDefined();
    const ackCount = await pool.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM order_terms_acknowledgments WHERE order_id = $1",
      [orderId],
    );
    expect(ackCount.rows[0]?.count).toBe(4);
  });

  it("allows exactly one new event after a rollback reset to paid", async () => {
    const { recordOrderStatusEvent } = await import("./order-lifecycle.audit.js");
    const { orders, orderStatusEvents } = await import("../db/schema.js");
    const db = dbClient.requireDb();
    const { orderId, userId } = await createPaidOrder();
    const firstAt = new Date();

    const firstEventId = await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: "shipped", shippedAt: firstAt })
        .where(eq(orders.id, orderId));
      return recordOrderStatusEvent(tx, {
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
        actorUserId: userId,
        occurredAt: firstAt,
      });
    });

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: "paid", shippedAt: null, deliveredAt: null })
        .where(eq(orders.id, orderId));
      await tx.delete(orderStatusEvents).where(eq(orderStatusEvents.orderId, orderId));
    });

    const secondAt = new Date();
    const secondEventId = await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: "shipped", shippedAt: secondAt })
        .where(eq(orders.id, orderId));
      return recordOrderStatusEvent(tx, {
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
        actorUserId: userId,
        occurredAt: secondAt,
      });
    });

    expect(secondEventId).not.toBe(firstEventId);
    expect(await countEvents(orderId)).toBe(1);
  });
});

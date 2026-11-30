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

import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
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

const LIFECYCLE_FKS = [
  "order_status_events_order_id_orders_id_fk",
  "order_status_events_actor_user_id_users_id_fk",
  "order_manual_evidence_order_id_orders_id_fk",
  "order_manual_evidence_actor_user_id_users_id_fk",
  "order_terms_acknowledgments_order_id_orders_id_fk",
  "order_terms_acknowledgments_user_id_users_id_fk",
] as const;

type LifecycleFixture = {
  buyerUserId: number;
  actorUserId: number;
  orderId: number;
  deliveryId: number;
  eventIds: number[];
  evidenceId: number;
  ackIds: number[];
};

function sha256Hex(seed: number): string {
  return seed.toString(16).padStart(64, "0");
}

// PostgreSQL 18 reports ON DELETE RESTRICT as 23001 (restrict_violation);
// 23503 (foreign_key_violation) is the generic FK-integrity class. Both mean
// the delete was rejected by the foreign key; the constraint test below pins
// confdeltype='r' explicitly.
async function expectFkDeleteRejected(query: Promise<unknown>): Promise<void> {
  const error = await query.then(
    () => undefined,
    (cause: unknown) => cause,
  );
  expect(error).toBeInstanceOf(Error);
  expect((error as { code?: string }).code).toMatch(/^(23001|23503)$/);
}

async function createLifecycleFixture(): Promise<LifecycleFixture> {
  const pool = dbClient.requirePool();
  const buyer = await pool.query<{ id: number }>(
    "INSERT INTO users (phone) VALUES ($1) RETURNING id",
    [`buyer-${randomUUID()}`],
  );
  const actor = await pool.query<{ id: number }>(
    "INSERT INTO users (phone) VALUES ($1) RETURNING id",
    [`actor-${randomUUID()}`],
  );
  const buyerUserId = buyer.rows[0]?.id as number;
  const actorUserId = actor.rows[0]?.id as number;
  const seller = await pool.query<{ id: number }>(
    "INSERT INTO sellers (display_name) VALUES ('Тестовый продавец') RETURNING id",
  );
  const shop = await pool.query<{ id: number }>(
    "INSERT INTO shops (seller_id, slug, name) VALUES ($1, $2, 'Тестовый магазин') RETURNING id",
    [seller.rows[0]?.id, `retention-${randomUUID().slice(0, 8)}`],
  );
  const order = await pool.query<{ id: number }>(
    `INSERT INTO orders
       (buyer_user_id, shop_id, status, total_kopecks, buyer_phone, comment,
        client_checkout_id, shipped_at, delivered_at)
     VALUES ($1, $2, 'delivered', 100000, $3, $4, $5, now() - interval '1 day', now())
     RETURNING id`,
    [
      buyerUserId,
      shop.rows[0]?.id,
      "тестовый-телефон-покупателя",
      "Тестовый комментарий",
      randomUUID(),
    ],
  );
  const orderId = order.rows[0]?.id as number;
  const delivery = await pool.query<{ id: number }>(
    `INSERT INTO order_deliveries
       (order_id, provider, status, city_code, city_name, point_code, point_address,
        recipient_name, recipient_phone, price_kopecks, carrier, track_number)
     VALUES ($1, 'manual', 'delivered', 0, 'Тестовый город', 'manual', 'Тестовый адрес',
             'Иван Тестов', 'тестовый-телефон-получателя', 0, 'СДЭК', 'TEST-TRACK-1')
     RETURNING id`,
    [orderId],
  );
  const deliveryId = delivery.rows[0]?.id as number;
  const eventShipped = await pool.query<{ id: number }>(
    `INSERT INTO order_status_events
       (order_id, from_status, to_status, actor_role, actor_user_id, occurred_at)
     VALUES ($1, 'paid', 'shipped', 'seller', $2, now() - interval '1 day')
     RETURNING id`,
    [orderId, actorUserId],
  );
  const eventDelivered = await pool.query<{ id: number }>(
    `INSERT INTO order_status_events
       (order_id, from_status, to_status, actor_role, actor_user_id, occurred_at)
     VALUES ($1, 'shipped', 'delivered', 'seller', $2, now())
     RETURNING id`,
    [orderId, actorUserId],
  );
  const evidence = await pool.query<{ id: number }>(
    `INSERT INTO order_manual_evidence
       (order_id, delivery_id, type, storage_key, content_type, size_bytes, sha256, actor_user_id)
     VALUES ($1, $2, 'track', NULL, NULL, NULL, $3, $4)
     RETURNING id`,
    [orderId, deliveryId, sha256Hex(11), actorUserId],
  );
  const buyerAck = await pool.query<{ id: number }>(
    `INSERT INTO order_terms_acknowledgments
       (order_id, party, user_id, scope, terms_version, terms_hash)
     VALUES ($1, 'buyer', $2, 'platform_role', 'v1', $3)
     RETURNING id`,
    [orderId, buyerUserId, sha256Hex(12)],
  );
  const sellerAck = await pool.query<{ id: number }>(
    `INSERT INTO order_terms_acknowledgments
       (order_id, party, user_id, scope, terms_version, terms_hash)
     VALUES ($1, 'seller', $2, 'manual_delivery', 'v1', $3)
     RETURNING id`,
    [orderId, actorUserId, sha256Hex(13)],
  );
  return {
    buyerUserId,
    actorUserId,
    orderId,
    deliveryId,
    eventIds: [eventShipped.rows[0]?.id as number, eventDelivered.rows[0]?.id as number],
    evidenceId: evidence.rows[0]?.id as number,
    ackIds: [buyerAck.rows[0]?.id as number, sellerAck.rows[0]?.id as number],
  };
}

type AuditSnapshot = {
  events: unknown[];
  evidence: unknown[];
  acknowledgments: unknown[];
};

async function captureAuditSnapshot(): Promise<AuditSnapshot> {
  const pool = dbClient.requirePool();
  const events = await pool.query("SELECT * FROM order_status_events ORDER BY id");
  const evidence = await pool.query("SELECT * FROM order_manual_evidence ORDER BY id");
  const acknowledgments = await pool.query("SELECT * FROM order_terms_acknowledgments ORDER BY id");
  return {
    events: events.rows,
    evidence: evidence.rows,
    acknowledgments: acknowledgments.rows,
  };
}

describeWithDb("order lifecycle retention/erasure/audit FK policy", () => {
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

  it("uses ON DELETE RESTRICT for lifecycle order_id and actor/user foreign keys", async () => {
    const result = await dbClient.requirePool().query<{
      conname: string;
      confdeltype: string;
    }>(
      `SELECT con.conname, con.confdeltype
         FROM pg_constraint con
        WHERE con.contype = 'f'
          AND con.conname = ANY($1::text[])
        ORDER BY con.conname`,
      [LIFECYCLE_FKS],
    );
    expect(Object.fromEntries(result.rows.map((row) => [row.conname, row.confdeltype]))).toEqual(
      Object.fromEntries(LIFECYCLE_FKS.map((name) => [name, "r"])),
    );
  });

  it("rejects deleting an order that has lifecycle audit/evidence/ack", async () => {
    const fixture = await createLifecycleFixture();
    const before = await captureAuditSnapshot();

    await expectFkDeleteRejected(
      dbClient.requirePool().query("DELETE FROM orders WHERE id = $1", [fixture.orderId]),
    );

    const after = await captureAuditSnapshot();
    expect(after).toEqual(before);
    expect(after.events).toHaveLength(2);
    expect(after.evidence).toHaveLength(1);
    expect(after.acknowledgments).toHaveLength(2);
  });

  it("rejects deleting users referenced by lifecycle audit/evidence/ack", async () => {
    const fixture = await createLifecycleFixture();
    const before = await captureAuditSnapshot();

    await expectFkDeleteRejected(
      dbClient.requirePool().query("DELETE FROM users WHERE id = $1", [fixture.actorUserId]),
    );
    await expectFkDeleteRejected(
      dbClient.requirePool().query("DELETE FROM users WHERE id = $1", [fixture.buyerUserId]),
    );

    expect(await captureAuditSnapshot()).toEqual(before);
  });

  it("allows PII anonymization while keeping audit/evidence/ack unchanged", async () => {
    const fixture = await createLifecycleFixture();
    const before = await captureAuditSnapshot();
    const pool = dbClient.requirePool();
    const anonBuyerPhone = `anon-buyer-${randomUUID()}`;
    const anonActorPhone = `anon-actor-${randomUUID()}`;

    await pool.query("BEGIN");
    try {
      await pool.query("UPDATE users SET phone = $1 WHERE id = $2", [
        anonBuyerPhone,
        fixture.buyerUserId,
      ]);
      await pool.query("UPDATE users SET phone = $1 WHERE id = $2", [
        anonActorPhone,
        fixture.actorUserId,
      ]);
      await pool.query("UPDATE orders SET buyer_phone = $1, comment = NULL WHERE id = $2", [
        "anon-phone",
        fixture.orderId,
      ]);
      await pool.query(
        `UPDATE order_deliveries
            SET recipient_name = $1, recipient_phone = $2
          WHERE id = $3`,
        ["Анонимный получатель", "anon-recipient-phone", fixture.deliveryId],
      );
      await pool.query("COMMIT");
    } catch (error) {
      await pool.query("ROLLBACK");
      throw error;
    }

    const order = await pool.query<{ buyer_phone: string; comment: string | null }>(
      "SELECT buyer_phone, comment FROM orders WHERE id = $1",
      [fixture.orderId],
    );
    expect(order.rows[0]).toEqual({ buyer_phone: "anon-phone", comment: null });
    const delivery = await pool.query<{ recipient_name: string; recipient_phone: string }>(
      "SELECT recipient_name, recipient_phone FROM order_deliveries WHERE id = $1",
      [fixture.deliveryId],
    );
    expect(delivery.rows[0]).toEqual({
      recipient_name: "Анонимный получатель",
      recipient_phone: "anon-recipient-phone",
    });
    const users = await pool.query<{ id: number; phone: string }>(
      "SELECT id, phone FROM users WHERE id = ANY($1::int[]) ORDER BY id",
      [[fixture.buyerUserId, fixture.actorUserId]],
    );
    expect(users.rows.map((row) => row.phone).sort()).toEqual(
      [anonActorPhone, anonBuyerPhone].sort(),
    );

    const after = await captureAuditSnapshot();
    expect(after).toEqual(before);
    expect(after.events).toHaveLength(2);
    expect(after.evidence).toHaveLength(1);
    expect(after.acknowledgments).toHaveLength(2);
    await expectFkDeleteRejected(pool.query("DELETE FROM orders WHERE id = $1", [fixture.orderId]));
  });
});

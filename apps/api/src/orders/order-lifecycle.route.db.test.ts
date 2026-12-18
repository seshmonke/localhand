import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { OrderStatusEventsResponseSchema } from "@localhand/shared";
import type { QueryResultRow } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE_NAME } from "../auth/session.js";
const testDatabaseUrl = process.env.DATABASE_URL_TEST;
const describeWithDb = testDatabaseUrl ? describe : describe.skip;
const previousDeliveryEnv = {
  provider: process.env.DELIVERY_PROVIDER,
  quoteSecret: process.env.DELIVERY_QUOTE_SECRET,
};
const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));
type AppModule = typeof import("../app.js");
type DbClientModule = typeof import("../db/client.js");
type TestApp = ReturnType<AppModule["buildApp"]>;
type Session = { id: number; phone: string; cookie: string };
let appModule!: AppModule;
let app!: TestApp;
let dbClient!: DbClientModule;
let userSequence = 0;
const objects = new Map<
  string,
  { contentType: string; sizeBytes: number; scanStatus: "pending" | "clean" | "infected" }
>();
const fakeStorage = {
  async createUploadUrl(key: string, contentType: string, sizeBytes: number) {
    return {
      url: `https://s3.example/${key}?x-amz-sig=put&content-type=${encodeURIComponent(contentType)}&content-length=${sizeBytes}`,
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    };
  },
  async createReadUrl(key: string) {
    return `https://s3.example/${key}?x-amz-sig=get`;
  },
  async head(key: string) {
    return objects.get(key) ?? null;
  },
  async delete(key: string) {
    objects.delete(key);
  },
};
const pool = () => dbClient.requirePool();
function nextPhone(): string {
  userSequence += 1;
  return `+7999${String(userSequence).padStart(7, "0")}`;
}
function cookieFor(id: number): string {
  return `${SESSION_COOKIE_NAME}=${app.jwt.sign({ sub: id })}`;
}
async function createBareSellerId(): Promise<number> {
  const user = await createUser();
  const result = await pool().query<{ id: number }>(
    "INSERT INTO sellers (display_name, user_id) VALUES ('Другой продавец', $1) RETURNING id",
    [user.id],
  );
  return result.rows[0]?.id as number;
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
type Seller = Session & { sellerId: number; shopId: number };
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
  return {
    ...user,
    sellerId: seller.rows[0]?.id as number,
    shopId: shop.rows[0]?.id as number,
  };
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
const sha = "a".repeat(64);
/** Independent literals: server behavior must match these exact draft pairs. */
const BUYER_POLICY = {
  version: "2026-11-30-draft",
  hash: "020817b9e5c196fdcb36965af0577b9a5c8e9fb0d3e8e6182179240e485c7bd8",
} as const;
const SELLER_POLICY = {
  version: "2026-12-18-seller-ack",
  hash: "20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1",
} as const;
const LEGACY_BUYER_POLICY = {
  version: "2025-01-01-draft",
  hash: "b".repeat(64),
} as const;
const LEGACY_SELLER_POLICY = {
  version: "2025-01-01-seller-draft",
  hash: "c".repeat(64),
} as const;
async function buildWithEvidence(
  filesEnabled = true,
  storage: typeof fakeStorage | null = fakeStorage,
  manualDeliveryApiEnabled = false,
) {
  const target = appModule.buildApp({
    evidenceStorage: storage ?? undefined,
    manualEvidenceFilesEnabled: filesEnabled,
    manualDeliveryApiEnabled,
  });
  await target.ready();
  return target;
}
const evidenceUploadBody = { type: "receipt", contentType: "image/png", sizeBytes: 100 } as const;
const uploadEvidence = (user: Session, orderId: number, target: TestApp = app) =>
  call(
    user,
    "POST",
    `/seller/orders/${orderId}/manual-evidence/upload-url`,
    evidenceUploadBody,
    target,
  );
const readEvidence = (user: Session, orderId: number, seller = false, target: TestApp = app) =>
  call(
    user,
    "GET",
    `${seller ? "/seller/orders" : "/orders"}/${orderId}/manual-evidence`,
    undefined,
    target,
  );
async function insertSucceededPayment(sellerId: number, orderId: number): Promise<void> {
  const account = await pool().query<{ id: number }>(
    `INSERT INTO seller_payment_accounts
       (seller_id, provider, provider_account_id, token_ciphertext, token_key_version, status)
     VALUES ($1, 'fake', $2, decode('00', 'hex'), 1, 'active')
     RETURNING id`,
    [sellerId, `acct-${randomUUID().slice(0, 8)}`],
  );
  await pool().query(
    `INSERT INTO payments
       (order_id, seller_account_id, provider, status, amount_kopecks, currency, idempotency_key, paid_at)
     VALUES ($1, $2, 'fake', 'succeeded', 100000, 'RUB', $3, now())`,
    [orderId, account.rows[0]?.id as number, randomUUID()],
  );
}
async function insertBuyerAcks(
  buyer: Session,
  orderId: number,
  scopes = ["platform_role", "seller_terms", "pii_transfer"],
  version: string = BUYER_POLICY.version,
  hash: string = BUYER_POLICY.hash,
  returnPolicyVersion: string | null = null,
  userId: number = buyer.id,
) {
  await pool().query(
    `INSERT INTO order_terms_acknowledgments
       (order_id, party, user_id, scope, terms_version, terms_hash, return_policy_version)
     SELECT $1, 'buyer', $2, scope, $3, $4, $5 FROM unnest($6::text[]) AS scope`,
    [orderId, userId, version, hash, returnPolicyVersion, scopes],
  );
}
function buyerAckBody(scope: string, overrides: Record<string, unknown> = {}) {
  return {
    scope,
    termsVersion: BUYER_POLICY.version,
    termsHash: BUYER_POLICY.hash,
    acknowledged: true,
    ...overrides,
  };
}
function sellerDeliverBody(overrides: Record<string, unknown> = {}) {
  return {
    evidenceType: "track",
    evidenceRef: "TRACK-1",
    evidenceSha256: sha,
    sellerAcknowledged: true,
    termsVersion: SELLER_POLICY.version,
    termsHash: SELLER_POLICY.hash,
    ...overrides,
  };
}
async function acknowledgmentRows(orderId: number, version: string) {
  const result = await pool().query<{ row: Record<string, unknown> }>(
    `SELECT to_jsonb(a) AS row
       FROM order_terms_acknowledgments a
      WHERE a.order_id = $1 AND a.terms_version = $2
      ORDER BY a.id`,
    [orderId, version],
  );
  return result.rows.map((row) => row.row);
}
async function setup(status = "paid", delivery?: DeliveryFixture) {
  const seller = await createSeller();
  const buyer = await createUser();
  const orderId = await createOrder(buyer, seller.shopId, status, delivery);
  return { seller, buyer, orderId };
}
async function call(
  user: Session | null,
  method: "GET" | "POST" | "PATCH",
  url: string,
  payload?: unknown,
  target: TestApp = app,
) {
  const response = await target.inject({
    method,
    url,
    headers: {
      ...(user ? { cookie: user.cookie } : {}),
      ...(typeof payload === "string" ? { "content-type": "application/json" } : {}),
    },
    ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }),
  });
  expect(response.headers["cache-control"]).toBe("no-store");
  return response;
}
async function repeat(times: number, run: (index: number) => Promise<unknown>): Promise<void> {
  for (let index = 0; index < times; index += 1) {
    await run(index);
  }
}
async function hitLimit<T extends { statusCode: number }>(
  run: () => Promise<T>,
  priorStatus: number,
  max = 30,
): Promise<T> {
  await repeat(max, async () => expect((await run()).statusCode).toBe(priorStatus));
  return run();
}
async function queryRow<T extends QueryResultRow>(
  sql: string,
  orderId: number,
): Promise<T | undefined> {
  const result = await pool().query<T>(sql, [orderId]);
  return result.rows[0];
}
const orderRow = (orderId: number) =>
  queryRow<{ status: string; shipped_at: Date | null; delivered_at: Date | null }>(
    "SELECT status, shipped_at, delivered_at FROM orders WHERE id = $1",
    orderId,
  );
const deliveryRow = (orderId: number) =>
  queryRow<{ status: string; track_number: string | null }>(
    "SELECT status, track_number FROM order_deliveries WHERE order_id = $1",
    orderId,
  );
type LifecycleSnapshot = {
  order: {
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
    updated_at: string | null;
  };
  delivery: Array<Record<string, unknown>>;
  acknowledgments: Array<Record<string, unknown>>;
  evidence: Array<Record<string, unknown>>;
  order_events: Array<Record<string, unknown>>;
  delivery_events: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
};
const lifecycleSnapshot = (orderId: number) =>
  queryRow<LifecycleSnapshot>(
    `SELECT
       (SELECT to_jsonb(o) FROM orders o WHERE o.id = $1) AS "order",
       ARRAY(SELECT to_jsonb(d) FROM order_deliveries d WHERE d.order_id = $1 ORDER BY d.id) AS delivery,
       ARRAY(SELECT to_jsonb(a) FROM order_terms_acknowledgments a WHERE a.order_id = $1 ORDER BY a.id) AS acknowledgments,
       ARRAY(SELECT to_jsonb(e) FROM order_manual_evidence e WHERE e.order_id = $1 ORDER BY e.id) AS evidence,
       ARRAY(SELECT to_jsonb(e) FROM order_status_events e WHERE e.order_id = $1 ORDER BY e.id) AS order_events,
       ARRAY(SELECT to_jsonb(e) FROM delivery_events e JOIN order_deliveries d ON d.id = e.delivery_id
             WHERE d.order_id = $1 ORDER BY e.id) AS delivery_events,
       ARRAY(SELECT to_jsonb(p) FROM payments p WHERE p.order_id = $1 ORDER BY p.id) AS payments`,
    orderId,
  );
const count = (table: string, orderId: number, extra = "") =>
  queryRow<{ count: number }>(
    `SELECT count(*)::int AS count FROM ${table} WHERE order_id = $1 ${extra}`,
    orderId,
  ).then((row) => row?.count ?? 0);
type MoneySnapshot = {
  order: Record<string, unknown>;
  delivery: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  items: Array<Record<string, unknown>>;
  evidence: Array<Record<string, unknown>>;
  acknowledgments: Array<Record<string, unknown>>;
};
const MONEY_ORDER_OMIT = ["status", "shipped_at", "delivered_at", "updated_at"] as const;
const DELIVERY_DYNAMIC_OMIT = [
  "status",
  "last_status_code",
  "last_status_at",
  "updated_at",
] as const;
function omitFields<T extends Record<string, unknown>>(
  row: T,
  fields: readonly string[],
): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...row };
  for (const field of fields) {
    delete copy[field];
  }
  return copy;
}
async function moneySnapshot(orderId: number): Promise<MoneySnapshot> {
  const row = await queryRow<{
    order: Record<string, unknown> | null;
    delivery: Array<Record<string, unknown>>;
    payments: Array<Record<string, unknown>>;
    items: Array<Record<string, unknown>>;
    evidence: Array<Record<string, unknown>>;
    acknowledgments: Array<Record<string, unknown>>;
  }>(
    `SELECT
       (SELECT to_jsonb(o) FROM orders o WHERE o.id = $1) AS "order",
       COALESCE((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.id) FROM order_deliveries d WHERE d.order_id = $1), '[]'::jsonb) AS delivery,
       COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) FROM payments p WHERE p.order_id = $1), '[]'::jsonb) AS payments,
       COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) FROM order_items i WHERE i.order_id = $1), '[]'::jsonb) AS items,
       COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM order_manual_evidence e WHERE e.order_id = $1), '[]'::jsonb) AS evidence,
       COALESCE((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id) FROM order_terms_acknowledgments a WHERE a.order_id = $1), '[]'::jsonb) AS acknowledgments`,
    orderId,
  );
  const order = Object.assign({}, row?.order ?? {});
  for (const field of MONEY_ORDER_OMIT) {
    delete order[field];
  }
  return {
    order,
    delivery: row?.delivery ?? [],
    payments: row?.payments ?? [],
    items: row?.items ?? [],
    evidence: row?.evidence ?? [],
    acknowledgments: row?.acknowledgments ?? [],
  };
}
const countDeliveryEvents = (orderId: number, extra = "") =>
  queryRow<{ count: number }>(
    `SELECT count(*)::int AS count
       FROM delivery_events event
       JOIN order_deliveries delivery ON delivery.id = event.delivery_id
      WHERE delivery.order_id = $1 ${extra}`,
    orderId,
  ).then((row) => row?.count ?? 0);
async function insertStaleEvent(
  orderId: number,
  fromStatus: "paid" | "shipped",
  toStatus: "shipped" | "delivered",
  actorRole: "buyer" | "seller",
  actorUserId: number,
): Promise<number> {
  const result = await pool().query<{ id: number }>(
    `INSERT INTO order_status_events
       (order_id, from_status, to_status, actor_role, actor_user_id, occurred_at)
     VALUES ($1, $2, $3, $4, $5, now() - interval '1 hour')
     RETURNING id`,
    [orderId, fromStatus, toStatus, actorRole, actorUserId],
  );
  return result.rows[0]?.id as number;
}
/** Mirrors docs/stack/runbooks/order-lifecycle-rollback.md cleanup SQL for one affected order. */
async function applyRollbackCleanup(orderId: number): Promise<void> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM order_status_events WHERE order_id = $1", [orderId]);
    await client.query("DELETE FROM order_manual_evidence WHERE order_id = $1", [orderId]);
    await client.query("DELETE FROM order_terms_acknowledgments WHERE order_id = $1", [orderId]);
    await client.query(
      `UPDATE order_deliveries
          SET status = 'manual', last_status_code = 'MANUAL', last_status_at = now(), updated_at = now()
        WHERE order_id = $1 AND provider = 'manual' AND status IN ('seller_reported', 'delivered')`,
      [orderId],
    );
    await client.query(
      `UPDATE orders
          SET status = 'paid', shipped_at = NULL, delivered_at = NULL, updated_at = now()
        WHERE id = $1 AND status IN ('shipped', 'delivered')`,
      [orderId],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
/** Advisory lock `order:{id}` awaited by a transaction right now. */
async function countOrderAdvisoryLocks(orderId: number): Promise<number> {
  const result = await pool().query<{ count: number }>(
    `SELECT count(*)::int AS count
       FROM pg_locks
      WHERE locktype = 'advisory'
        AND NOT granted
        AND database = (SELECT oid FROM pg_database WHERE datname = current_database())
        AND ((classid::bigint << 32) | objid::bigint) = hashtextextended($1, 0)`,
    [`order:${orderId}`],
  );
  return result.rows[0]?.count ?? 0;
}
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
async function waitFor(predicate: () => Promise<boolean>, timeoutMs = 2_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) {
      return;
    }
    await sleep(20);
  }
  throw new Error("condition was not met before timeout");
}
function queryText(statement: unknown): string {
  return typeof statement === "string" ? statement : ((statement as { text?: string }).text ?? "");
}
function lifecycleLookupQueries(spy: { mock: { calls: unknown[][] } }): number {
  return spy.mock.calls.filter(([statement]) =>
    /from "(?:orders|order_deliveries|order_terms_acknowledgments|order_status_events|order_manual_evidence)"/.test(
      queryText(statement),
    ),
  ).length;
}
async function withDeadline<T>(promise: Promise<T>, label: string, timeoutMs = 3_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} did not finish before timeout`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
function spyStorage() {
  const head = vi.spyOn(fakeStorage, "head");
  const remove = vi.spyOn(fakeStorage, "delete");
  const createUploadUrl = vi.spyOn(fakeStorage, "createUploadUrl");
  const createReadUrl = vi.spyOn(fakeStorage, "createReadUrl");
  return {
    head,
    remove,
    createUploadUrl,
    createReadUrl,
    restore() {
      head.mockRestore();
      remove.mockRestore();
      createUploadUrl.mockRestore();
      createReadUrl.mockRestore();
    },
  };
}
async function assertScopeLost(input: {
  orderId: number;
  shopId: number;
  newSellerId: number;
  route: string;
  payload?: unknown;
  user: Session;
}): Promise<void> {
  const { orderId, shopId, newSellerId, route, payload, user } = input;
  const before = await lifecycleSnapshot(orderId);
  const storage = spyStorage();
  const warn = vi.spyOn(app.log, "warn");
  const blocker = await pool().connect();
  try {
    await blocker.query("SELECT pg_advisory_lock(hashtextextended($1, 0))", [`order:${orderId}`]);
    await blocker.query("BEGIN");
    // If the retry read delivery with FOR UPDATE, it would block here after the
    // advisory lock is released; the asserted 404 must come before that read.
    await blocker.query("SELECT id FROM order_deliveries WHERE order_id = $1 FOR UPDATE", [
      orderId,
    ]);
    const pending = call(user, "POST", route, payload);
    pending.catch(() => undefined);
    await waitFor(async () => (await countOrderAdvisoryLocks(orderId)) > 0);
    await pool().query("UPDATE shops SET seller_id = $2 WHERE id = $1", [shopId, newSellerId]);
    await blocker.query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [`order:${orderId}`]);
    const response = await withDeadline(pending, `scope-lost ${route}`);
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "not_found" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    expect(storage.head).not.toHaveBeenCalled();
    expect(storage.remove).not.toHaveBeenCalled();
    expect(storage.createUploadUrl).not.toHaveBeenCalled();
    expect(storage.createReadUrl).not.toHaveBeenCalled();
    const logged = warn.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(Object.keys(logged).sort()).toEqual([
      "actor_role",
      "code",
      "from_status",
      "order_id",
      "to_status",
    ]);
    expect(logged).toMatchObject({ code: "not_found", order_id: orderId });
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(
      /TRACK-1|a{64}|https?:|manual-evidence|phone/i,
    );
  } finally {
    await blocker.query("ROLLBACK").catch(() => undefined);
    await blocker
      .query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [`order:${orderId}`])
      .catch(() => undefined);
    blocker.release();
    warn.mockRestore();
    storage.restore();
  }
}
describeWithDb("order lifecycle API core", () => {
  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }
    process.env.DATABASE_URL = testDatabaseUrl;
    // Configure the real module-level provider so D2-CDEK-MOCK-NOT-CALLED can
    // spy on every provider method instead of testing a null provider.
    process.env.DELIVERY_PROVIDER = "fake";
    process.env.DELIVERY_QUOTE_SECRET = "q7Zr3mB9xK2pL5wN8cV1tY4hJ6sD0fGz";
    dbClient = await import("../db/client.js");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(dbClient.requireDb(), { migrationsFolder });
    appModule = await import("../app.js");
    app = appModule.buildApp({
      evidenceStorage: fakeStorage,
      manualEvidenceFilesEnabled: false,
      manualDeliveryApiEnabled: false,
      reconcile: false,
      deliveryReconcile: false,
    });
    await app.ready();
  });
  afterAll(async () => {
    await app?.close();
    await dbClient?.requirePool().end();
    if (previousDeliveryEnv.provider === undefined) {
      delete process.env.DELIVERY_PROVIDER;
    } else {
      process.env.DELIVERY_PROVIDER = previousDeliveryEnv.provider;
    }
    if (previousDeliveryEnv.quoteSecret === undefined) {
      delete process.env.DELIVERY_QUOTE_SECRET;
    } else {
      process.env.DELIVERY_QUOTE_SECRET = previousDeliveryEnv.quoteSecret;
    }
  });
  beforeEach(async () => {
    objects.clear();
    await pool().query(
      "TRUNCATE TABLE order_terms_acknowledgments, order_manual_evidence, order_status_events, delivery_events, order_deliveries, payments, seller_payment_accounts, order_items, orders, products, shops, sellers, users, otp_codes CASCADE",
    );
  });
  it("rejects missing sessions and foreign orders with 401/404 and no-store", async () => {
    const { orderId } = await setup("paid", manualDelivery());
    const intruder = await createSeller();
    const ackBody = {
      scope: "platform_role",
      termsVersion: "v1",
      termsHash: sha,
      acknowledged: true,
    };
    const uploadBody = { type: "photo", contentType: "image/png", sizeBytes: 100 };
    const routes = [
      ["POST", `/seller/orders/${orderId}/ship`, undefined],
      ["POST", `/seller/orders/${orderId}/deliver`, undefined],
      ["GET", `/seller/orders/${orderId}/events`, undefined],
      ["POST", `/orders/${orderId}/deliver`, undefined],
      ["GET", `/orders/${orderId}/events`, undefined],
      ["POST", `/orders/${orderId}/acknowledge`, ackBody],
      ["POST", `/seller/orders/${orderId}/manual-evidence/upload-url`, uploadBody],
      ["GET", `/orders/${orderId}/manual-evidence`, undefined],
      ["GET", `/seller/orders/${orderId}/manual-evidence`, undefined],
    ] as const;
    for (const [method, url, payload] of routes) {
      expect((await call(null, method, url, payload)).statusCode).toBe(401);
      const foreign = await call(intruder, method, url, payload);
      expect(foreign.statusCode).toBe(404);
      expect(foreign.json()).toEqual({ error: "not_found" });
    }
  });
  it("returns 404 before waiting on the order lock", async () => {
    const { orderId } = await setup("paid", manualDelivery());
    const intruder = await createSeller();
    const blocker = await pool().connect();
    try {
      await blocker.query("SELECT pg_advisory_lock(hashtextextended($1, 0))", [`order:${orderId}`]);
      const started = Date.now();
      const response = await call(intruder, "POST", `/seller/orders/${orderId}/ship`);
      expect(response.statusCode).toBe(404);
      expect(Date.now() - started).toBeLessThan(1_000);
    } finally {
      await blocker
        .query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [`order:${orderId}`])
        .catch(() => undefined);
      blocker.release();
    }
  });
  it("ships a manual order in one transaction, binds the track and replays as a no-op", async () => {
    const { seller, orderId } = await setup("paid", manualDelivery());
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
    expect(shippedAt).toEqual(expect.any(String));
    expect(shipped.json().order.status).toBe("shipped");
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
  it("takes the order advisory lock before FOR UPDATE on ship", async () => {
    const { seller, orderId } = await setup("paid", manualDelivery());
    const blocker = await pool().connect();
    try {
      await blocker.query("SELECT pg_advisory_lock(hashtextextended($1, 0))", [`order:${orderId}`]);
      const pending = call(seller, "POST", `/seller/orders/${orderId}/ship`, {
        trackNumber: "TRACK-1",
      });
      pending.catch(() => undefined);
      await waitFor(async () => (await countOrderAdvisoryLocks(orderId)) > 0);
      expect((await orderRow(orderId))?.status).toBe("paid");
      await blocker.query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [
        `order:${orderId}`,
      ]);
      const shipped = await pending;
      expect(shipped.statusCode).toBe(200);
      expect(await count("order_status_events", orderId)).toBe(1);
    } finally {
      await blocker
        .query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [`order:${orderId}`])
        .catch(() => undefined);
      blocker.release();
    }
  });
  it("serializes two ships and ship+deliver without a second event", async () => {
    const { seller, buyer, orderId } = await setup("paid", manualDelivery());
    const body = { trackNumber: "TRACK-1" };
    const [first, second] = await Promise.all([
      call(seller, "POST", `/seller/orders/${orderId}/ship`, body),
      call(seller, "POST", `/seller/orders/${orderId}/ship`, body),
    ]);
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(first.json<{ order: { shippedAt: string } }>().order.shippedAt).toBe(
      second.json<{ order: { shippedAt: string } }>().order.shippedAt,
    );
    expect(await count("order_status_events", orderId)).toBe(1);
    const mixedOrder = await createOrder(buyer, seller.shopId, "paid", manualDelivery());
    const [shipped, delivered] = await Promise.all([
      call(seller, "POST", `/seller/orders/${mixedOrder}/ship`, body),
      call(buyer, "POST", `/orders/${mixedOrder}/deliver`),
    ]);
    expect(shipped.statusCode).toBe(200);
    expect(delivered.statusCode).toBe(409);
    expect((await orderRow(mixedOrder))?.status).toBe("shipped");
    expect(await count("order_status_events", mixedOrder)).toBe(1);
  });
  it("rejects manual ship without a track, from unpaid states and with a client status", async () => {
    const { seller, buyer } = await setup("paid", manualDelivery());
    const trackBody = { trackNumber: "TRACK-1" };
    const cases: Array<{
      status: string;
      delivery: DeliveryFixture | null;
      code: string;
      body?: unknown;
    }> = [
      { status: "paid", delivery: null, code: "shipment_required" },
      { status: "paid", delivery: null, code: "shipment_required", body: trackBody },
      { status: "paid", delivery: manualDelivery("canceled"), code: "shipment_required" },
      { status: "paid", delivery: manualDelivery("failed"), code: "shipment_required" },
      {
        status: "paid",
        delivery: manualDelivery("manual", null),
        code: "shipment_required",
        body: trackBody,
      },
      {
        status: "paid",
        delivery: manualDelivery("canceled"),
        code: "shipment_required",
        body: trackBody,
      },
      { status: "new", delivery: manualDelivery(), code: "order_not_paid" },
      { status: "payment_pending", delivery: manualDelivery(), code: "order_not_paid" },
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
      const response = await call(seller, "POST", `/seller/orders/${orderId}/ship`, item.body);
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
    const { seller, orderId } = await setup("paid", cdekDelivery("created"));
    const created = await call(seller, "POST", `/seller/orders/${orderId}/ship`);
    expect(created.statusCode).toBe(409);
    expect(created.json()).toEqual({ error: "delivery_not_in_transit" });
    const withBody = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(withBody.statusCode).toBe(400);
    expect(withBody.json()).toEqual({ error: "invalid_request" });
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
    const replayWithBody = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(replayWithBody.statusCode).toBe(400);
    expect(replayWithBody.json()).toEqual({ error: "invalid_request" });
    expect(await count("order_status_events", orderId)).toBe(1);
  });
  it("lets the buyer confirm only a tracked delivery marked delivered", async () => {
    const { seller, buyer, orderId } = await setup("shipped", cdekDelivery("in_transit"));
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
    await pool().query("UPDATE order_deliveries SET status = 'delivered' WHERE order_id = $1", [
      orderId,
    ]);
    const delivered = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(delivered.json().order.deliveredAt).toEqual(expect.any(String));
    expect(await count("order_status_events", orderId)).toBe(1);
    const replay = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(replay.statusCode).toBe(200);
    expect(await count("order_status_events", orderId)).toBe(1);
  });
  it("rejects seller deliver before shipment", async () => {
    const { seller, orderId } = await setup("paid", cdekDelivery("delivered"));
    const response = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "order_not_shipped" });
  });
  it("MG-SELLER-SHIPMENT keeps shipment_required ahead of the disabled gate", async ({
    onTestFinished,
  }) => {
    const seller = await createSeller();
    const buyer = await createUser();
    const target = await buildWithEvidence(false, fakeStorage, false);
    onTestFinished(() => target.close());
    const warn = vi.spyOn(target.log, "warn");
    onTestFinished(() => warn.mockRestore());
    const cases: Array<[string, DeliveryFixture | undefined]> = [
      ["missing delivery", undefined],
      ["manual not seller_reported", manualDelivery("manual")],
      ["manual without track", manualDelivery("seller_reported", null)],
    ];
    for (const [label, delivery] of cases) {
      const orderId = await createOrder(buyer, seller.shopId, "shipped", delivery);
      const before = await lifecycleSnapshot(orderId);
      const response = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        undefined,
        target,
      );
      expect(response.statusCode, label).toBe(409);
      expect(response.json(), label).toEqual({ error: "shipment_required" });
      expect(await lifecycleSnapshot(orderId), label).toStrictEqual(before);
      expect(warn.mock.calls.at(-1)?.[0], label).toMatchObject({ code: "shipment_required" });
    }
  });
  it.for([false, true])(
    "MG-BUYER-409 denies with existing ack=%s",
    async (hasAck, { onTestFinished }) => {
      const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
      const target = hasAck ? await buildWithEvidence(false, fakeStorage, false) : app;
      if (hasAck) {
        onTestFinished(() => target.close());
        await insertBuyerAcks(buyer, orderId, ["return_policy"]);
      }
      const warn = vi.spyOn(target.log, "warn");
      onTestFinished(() => {
        warn.mockRestore();
      });
      const before = await lifecycleSnapshot(orderId);
      const response = await call(
        buyer,
        "POST",
        `/orders/${orderId}/acknowledge`,
        {
          scope: "return_policy",
          termsVersion: "v1",
          termsHash: sha,
          returnPolicyVersion: "policy-v1",
          acknowledged: true,
        },
        target,
      );
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ error: "manual_delivery_disabled" });
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
      expect(warn.mock.calls.at(-1)?.[0]).toStrictEqual({
        actor_role: "buyer",
        code: "manual_delivery_disabled",
        order_id: orderId,
        from_status: undefined,
        to_status: undefined,
      });
    },
  );
  it.for([false, true])(
    "MG-SELLER-409 denies with files=%s before storage",
    async (files, { onTestFinished }) => {
      const { buyer, seller, orderId } = await setup("shipped", manualDelivery("seller_reported"));
      await insertBuyerAcks(buyer, orderId);
      const target = files ? await buildWithEvidence(true, fakeStorage, false) : app;
      if (files) onTestFinished(() => target.close());
      const head = vi.spyOn(fakeStorage, "head");
      const remove = vi.spyOn(fakeStorage, "delete");
      const warn = vi.spyOn(target.log, "warn");
      onTestFinished(() => {
        head.mockRestore();
        remove.mockRestore();
        warn.mockRestore();
      });
      const storageKey = `manual-evidence/${orderId}/${randomUUID()}`;
      if (files) {
        objects.set(storageKey, { contentType: "image/png", sizeBytes: 100, scanStatus: "clean" });
      }
      const before = await lifecycleSnapshot(orderId);
      const response = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        {
          evidenceType: files ? "receipt" : "track",
          evidenceRef: files ? storageKey : "TRACK-1",
          evidenceSha256: sha,
          sellerAcknowledged: true,
          termsVersion: "v1",
          termsHash: sha,
        },
        target,
      );
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ error: "manual_delivery_disabled" });
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
      expect(head).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
      expect(warn.mock.calls.at(-1)?.[0]).toStrictEqual({
        actor_role: "seller",
        code: "manual_delivery_disabled",
        order_id: orderId,
        from_status: "shipped",
        to_status: "delivered",
      });
    },
  );
  it("MG-REPLAY-BUYER and MG-REPLAY-SELLER are no-ops with both flags off", async () => {
    const { buyer, seller, orderId } = await setup("delivered", manualDelivery("delivered"));
    const before = await lifecycleSnapshot(orderId);
    const buyerReplay = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(buyerReplay.statusCode).toBe(200);
    expect(buyerReplay.json().order.status).toBe("delivered");
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    const sellerReplay = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
    expect(sellerReplay.statusCode).toBe(200);
    expect(sellerReplay.json().order.status).toBe("delivered");
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("requires three buyer ack scopes and is idempotent", async ({ onTestFinished }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const ack = (body: unknown) =>
      call(buyer, "POST", `/orders/${orderId}/acknowledge`, body, enabled);
    const scopes = ["platform_role", "seller_terms", "pii_transfer"] as const;
    for (const scope of scopes) {
      const body = buyerAckBody(scope);
      const response = await ack(body);
      expect(response.statusCode).toBe(200);
      const replay = await ack(body);
      expect(replay.json()).toEqual(response.json());
    }
    const sellerOnly = await ack({
      scope: "manual_delivery",
      termsVersion: "v1",
      termsHash: sha,
      acknowledged: true,
    });
    expect(sellerOnly.statusCode).toBe(400);
    expect(sellerOnly.json()).toEqual({ error: "invalid_request" });
  });
  it("ACK-POLICY rejects a non-current version or hash before writing", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const cases = [
      { termsVersion: LEGACY_BUYER_POLICY.version },
      { termsVersion: LEGACY_BUYER_POLICY.version, termsHash: LEGACY_BUYER_POLICY.hash },
      { termsHash: "1".repeat(64) },
      { termsVersion: BUYER_POLICY.version, termsHash: LEGACY_BUYER_POLICY.hash },
    ];
    for (const overrides of cases) {
      const response = await call(
        buyer,
        "POST",
        `/orders/${orderId}/acknowledge`,
        buyerAckBody("platform_role", overrides),
        enabled,
      );
      expect(response.statusCode, JSON.stringify(overrides)).toBe(409);
      expect(response.json(), JSON.stringify(overrides)).toEqual({
        error: "acknowledgment_required",
      });
      expect(await lifecycleSnapshot(orderId), JSON.stringify(overrides)).toStrictEqual(before);
    }
    expect(await count("order_terms_acknowledgments", orderId)).toBe(0);
  });
  it("ACK-REPLAY returns the original acknowledgedAt for the exact same actor and payload", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const body = buyerAckBody("seller_terms", { returnPolicyVersion: "return-2026-11" });
    const ack = (payload: unknown) =>
      call(buyer, "POST", `/orders/${orderId}/acknowledge`, payload, enabled);
    const first = await ack(body);
    expect(first.statusCode).toBe(200);
    const firstJson = first.json<{
      acknowledgment: {
        party: string;
        scope: string;
        termsVersion: string;
        termsHash: string;
        returnPolicyVersion: string;
        acknowledgedAt: string;
      };
    }>();
    expect(firstJson.acknowledgment).toMatchObject({
      party: "buyer",
      scope: "seller_terms",
      termsVersion: BUYER_POLICY.version,
      termsHash: BUYER_POLICY.hash,
      returnPolicyVersion: "return-2026-11",
      acknowledgedAt: expect.any(String),
    });
    const replay = await ack(body);
    expect(replay.statusCode).toBe(200);
    expect(replay.json()).toEqual(firstJson);
    expect(await count("order_terms_acknowledgments", orderId)).toBe(1);
  });
  it("ACK-REPLAY-CONFLICT rejects a different returnPolicyVersion without mutating the row", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    await insertBuyerAcks(
      buyer,
      orderId,
      ["platform_role"],
      BUYER_POLICY.version,
      BUYER_POLICY.hash,
      "return-v1",
    );
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      buyer,
      "POST",
      `/orders/${orderId}/acknowledge`,
      buyerAckBody("platform_role", { returnPolicyVersion: "return-v2" }),
      enabled,
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "acknowledgment_required" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("ACK-LEGACY-CONFLICT keeps a same-version row with another hash and returns 409", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    await insertBuyerAcks(
      buyer,
      orderId,
      ["platform_role"],
      BUYER_POLICY.version,
      LEGACY_BUYER_POLICY.hash,
      null,
    );
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      buyer,
      "POST",
      `/orders/${orderId}/acknowledge`,
      buyerAckBody("platform_role"),
      enabled,
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "acknowledgment_required" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("ACK-ACTOR-CONFLICT keeps an exact pair from another actor and returns 409", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const otherBuyer = await createUser();
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    await insertBuyerAcks(
      buyer,
      orderId,
      ["platform_role"],
      BUYER_POLICY.version,
      BUYER_POLICY.hash,
      null,
      otherBuyer.id,
    );
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      buyer,
      "POST",
      `/orders/${orderId}/acknowledge`,
      buyerAckBody("platform_role"),
      enabled,
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "acknowledgment_required" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("ACK-ROTATION writes the current version without rewriting an older row", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    await insertBuyerAcks(
      buyer,
      orderId,
      ["platform_role"],
      LEGACY_BUYER_POLICY.version,
      LEGACY_BUYER_POLICY.hash,
      "return-legacy",
    );
    const legacyBefore = await acknowledgmentRows(orderId, LEGACY_BUYER_POLICY.version);
    const ack = (payload: unknown) =>
      call(buyer, "POST", `/orders/${orderId}/acknowledge`, payload, enabled);
    const current = await ack(buyerAckBody("platform_role"));
    expect(current.statusCode).toBe(200);
    expect(await count("order_terms_acknowledgments", orderId)).toBe(2);
    expect(await acknowledgmentRows(orderId, LEGACY_BUYER_POLICY.version)).toStrictEqual(
      legacyBefore,
    );
    const oldRequest = await ack(
      buyerAckBody("platform_role", {
        termsVersion: LEGACY_BUYER_POLICY.version,
        termsHash: LEGACY_BUYER_POLICY.hash,
        returnPolicyVersion: "return-legacy",
      }),
    );
    expect(oldRequest.statusCode).toBe(409);
    expect(oldRequest.json()).toEqual({ error: "acknowledgment_required" });
    expect(await count("order_terms_acknowledgments", orderId)).toBe(2);
    expect(await acknowledgmentRows(orderId, LEGACY_BUYER_POLICY.version)).toStrictEqual(
      legacyBefore,
    );
  });
  it("ACK-CONCURRENT exact replays share one acknowledgedAt and one row", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const body = buyerAckBody("pii_transfer");
    const ack = () => call(buyer, "POST", `/orders/${orderId}/acknowledge`, body, enabled);
    const [first, second] = await Promise.all([ack(), ack()]);
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(first.json()).toEqual(second.json());
    expect(await count("order_terms_acknowledgments", orderId)).toBe(1);
  });
  it("ACK-CONCURRENT conflict writes exactly one row and never returns a false 200", async ({
    onTestFinished,
  }) => {
    const { buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const [first, second] = await Promise.all([
      call(
        buyer,
        "POST",
        `/orders/${orderId}/acknowledge`,
        buyerAckBody("platform_role", { returnPolicyVersion: "return-a" }),
        enabled,
      ),
      call(
        buyer,
        "POST",
        `/orders/${orderId}/acknowledge`,
        buyerAckBody("platform_role", { returnPolicyVersion: "return-b" }),
        enabled,
      ),
    ]);
    expect([first.statusCode, second.statusCode].sort()).toEqual([200, 409]);
    expect(await count("order_terms_acknowledgments", orderId)).toBe(1);
    const winner = first.statusCode === 200 ? first : second;
    const loser = first.statusCode === 409 ? first : second;
    expect(loser.json()).toEqual({ error: "acknowledgment_required" });
    const stored = await acknowledgmentRows(orderId, BUYER_POLICY.version);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.return_policy_version).toBe(
      winner.json<{ acknowledgment: { returnPolicyVersion: string } }>().acknowledgment
        .returnPolicyVersion,
    );
  });
  it("requires evidence and ack for manual seller deliver in one transaction", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const withoutFiles = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => withoutFiles.close());
    const deliverManual = (body?: unknown) =>
      call(seller, "POST", `/seller/orders/${orderId}/deliver`, body, withoutFiles);
    await insertBuyerAcks(buyer, orderId, ["platform_role", "seller_terms"]);
    const body = sellerDeliverBody();
    const noEvidence = await deliverManual();
    expect(noEvidence.statusCode).toBe(409);
    expect(noEvidence.json()).toEqual({ error: "manual_evidence_required" });
    const noSellerAck = await deliverManual({
      ...body,
      sellerAcknowledged: false,
    });
    expect(noSellerAck.statusCode).toBe(409);
    expect(noSellerAck.json()).toEqual({ error: "acknowledgment_required" });
    const noTerms = await deliverManual({
      ...body,
      termsVersion: undefined,
      termsHash: undefined,
    });
    expect(noTerms.statusCode).toBe(409);
    expect(noTerms.json()).toEqual({ error: "acknowledgment_required" });
    const foreignKey = await deliverManual({
      ...body,
      evidenceType: "receipt",
      evidenceRef: `manual-evidence/${orderId + 1}/${randomUUID()}`,
    });
    expect(foreignKey.statusCode).toBe(400);
    expect(foreignKey.json()).toEqual({ error: "manual_evidence_invalid" });
    const wrongHash = await deliverManual({
      ...body,
      termsHash: "b".repeat(64),
    });
    expect(wrongHash.statusCode).toBe(409);
    expect(wrongHash.json()).toEqual({ error: "acknowledgment_required" });
    const partialAck = await deliverManual(body);
    expect(partialAck.statusCode).toBe(409);
    expect(partialAck.json()).toEqual({ error: "acknowledgment_required" });
    await insertBuyerAcks(buyer, orderId, ["pii_transfer"]);
    const enabled = await buildWithEvidence(true, fakeStorage, true);
    try {
      const oversizedKey = `manual-evidence/${orderId}/${randomUUID()}`;
      objects.set(oversizedKey, {
        contentType: "image/png",
        sizeBytes: 10 * 1024 * 1024 + 1,
        scanStatus: "clean",
      });
      const oversized = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        { ...body, evidenceType: "receipt", evidenceRef: oversizedKey },
        enabled,
      );
      expect(oversized.statusCode).toBe(400);
      expect(oversized.json()).toEqual({ error: "manual_evidence_invalid" });
      expect(objects.has(oversizedKey)).toBe(false);
      const missing = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        {
          ...body,
          evidenceType: "receipt",
          evidenceRef: `manual-evidence/${orderId}/${randomUUID()}`,
        },
        enabled,
      );
      expect(missing.statusCode).toBe(404);
      expect(missing.json()).toEqual({ error: "evidence_not_found" });
    } finally {
      await enabled.close();
    }
    const delivered = await deliverManual(body);
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect((await deliveryRow(orderId))?.status).toBe("delivered");
    expect(await countDeliveryEvents(orderId, "AND event.status_code = 'delivered'")).toBe(1);
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await count("order_manual_evidence", orderId)).toBe(1);
    expect(await count("order_terms_acknowledgments", orderId, "AND party = 'seller'")).toBe(1);
    const replay = await deliverManual(body);
    expect(replay.statusCode).toBe(200);
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await count("order_manual_evidence", orderId)).toBe(1);
  });
  it("SELLER-POLICY accepts the current seller pair and stores it with the transition", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const response = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody(),
      enabled,
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().order.status).toBe("delivered");
    const sellerAck = await pool().query<{
      terms_version: string;
      terms_hash: string;
      return_policy_version: string | null;
    }>(
      `SELECT terms_version, terms_hash, return_policy_version
         FROM order_terms_acknowledgments
        WHERE order_id = $1 AND party = 'seller'`,
      [orderId],
    );
    expect(sellerAck.rows).toEqual([
      {
        terms_version: SELLER_POLICY.version,
        terms_hash: SELLER_POLICY.hash,
        return_policy_version: null,
      },
    ]);
    expect(await count("order_manual_evidence", orderId)).toBe(1);
    expect(await count("order_status_events", orderId)).toBe(1);
  });
  it("SELLER-POLICY-STALE rejects another seller pair after evidence without writes", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const cases = [
      { termsVersion: LEGACY_SELLER_POLICY.version },
      { termsHash: LEGACY_SELLER_POLICY.hash },
      { termsVersion: BUYER_POLICY.version, termsHash: BUYER_POLICY.hash },
    ];
    for (const overrides of cases) {
      const response = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        sellerDeliverBody(overrides),
        enabled,
      );
      expect(response.statusCode, JSON.stringify(overrides)).toBe(409);
      expect(response.json(), JSON.stringify(overrides)).toEqual({
        error: "acknowledgment_required",
      });
      expect(await lifecycleSnapshot(orderId), JSON.stringify(overrides)).toStrictEqual(before);
    }
    expect(await count("order_terms_acknowledgments", orderId, "AND party = 'seller'")).toBe(0);
  });
  it.for([
    {
      label: "different hash",
      termsHash: LEGACY_SELLER_POLICY.hash,
      returnPolicyVersion: null,
      actor: "seller",
    },
    {
      label: "different actor",
      termsHash: SELLER_POLICY.hash,
      returnPolicyVersion: null,
      actor: "other",
    },
    {
      label: "different returnPolicyVersion",
      termsHash: SELLER_POLICY.hash,
      returnPolicyVersion: "legacy-return-policy",
      actor: "seller",
    },
  ] as const)(
    "SELLER-LEGACY-ACK-CONFLICT ($label) rejects a conflicting stored seller ack without writes",
    async (fixture, { onTestFinished }) => {
      const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
      await insertBuyerAcks(buyer, orderId);
      const actorUserId = fixture.actor === "seller" ? seller.id : (await createUser()).id;
      await pool().query(
        `INSERT INTO order_terms_acknowledgments
           (order_id, party, user_id, scope, terms_version, terms_hash, return_policy_version)
         VALUES ($1, 'seller', $2, 'manual_delivery', $3, $4, $5)`,
        [
          orderId,
          actorUserId,
          SELLER_POLICY.version,
          fixture.termsHash,
          fixture.returnPolicyVersion,
        ],
      );
      const enabled = await buildWithEvidence(false, fakeStorage, true);
      onTestFinished(() => enabled.close());
      const head = vi.spyOn(fakeStorage, "head");
      const remove = vi.spyOn(fakeStorage, "delete");
      const upload = vi.spyOn(fakeStorage, "createUploadUrl");
      onTestFinished(() => {
        head.mockRestore();
        remove.mockRestore();
        upload.mockRestore();
      });
      const before = await lifecycleSnapshot(orderId);
      const response = await call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        sellerDeliverBody(),
        enabled,
      );
      expect(response.statusCode, fixture.label).toBe(409);
      expect(response.json(), fixture.label).toEqual({ error: "acknowledgment_required" });
      expect(await lifecycleSnapshot(orderId), fixture.label).toStrictEqual(before);
      expect(head, fixture.label).not.toHaveBeenCalled();
      expect(remove, fixture.label).not.toHaveBeenCalled();
      expect(upload, fixture.label).not.toHaveBeenCalled();
    },
  );
  it("SELLER-BUYER-ACK looks up the server buyer policy for the three required scopes", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(
      buyer,
      orderId,
      ["platform_role", "seller_terms", "pii_transfer"],
      LEGACY_BUYER_POLICY.version,
      LEGACY_BUYER_POLICY.hash,
    );
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody(),
      enabled,
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "acknowledgment_required" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("SELLER-POLICY-ORDER keeps state, evidence and seller ack ahead of policy", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const deliver = (payload?: unknown) =>
      call(seller, "POST", `/seller/orders/${orderId}/deliver`, payload, enabled);
    const noEvidence = await deliver({
      sellerAcknowledged: true,
      termsVersion: LEGACY_SELLER_POLICY.version,
      termsHash: LEGACY_SELLER_POLICY.hash,
    });
    expect(noEvidence.statusCode).toBe(409);
    expect(noEvidence.json()).toEqual({ error: "manual_evidence_required" });
    const noSellerAck = await deliver(sellerDeliverBody({ sellerAcknowledged: false }));
    expect(noSellerAck.statusCode).toBe(409);
    expect(noSellerAck.json()).toEqual({ error: "acknowledgment_required" });
    const staleSeller = await deliver(
      sellerDeliverBody({ termsVersion: LEGACY_SELLER_POLICY.version }),
    );
    expect(staleSeller.statusCode).toBe(409);
    expect(staleSeller.json()).toEqual({ error: "acknowledgment_required" });
    const missingBuyerAck = await deliver(sellerDeliverBody());
    expect(missingBuyerAck.statusCode).toBe(409);
    expect(missingBuyerAck.json()).toEqual({ error: "acknowledgment_required" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    await insertBuyerAcks(buyer, orderId);
    const delivered = await deliver(sellerDeliverBody());
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
  });
  it("SELLER-POLICY-REPLAY keeps an already delivered order as a no-op before policy", async () => {
    const { seller, orderId } = await setup("delivered", manualDelivery("delivered"));
    const before = await lifecycleSnapshot(orderId);
    for (const payload of [
      undefined,
      sellerDeliverBody({
        termsVersion: LEGACY_SELLER_POLICY.version,
        termsHash: LEGACY_SELLER_POLICY.hash,
      }),
    ]) {
      const response = await call(seller, "POST", `/seller/orders/${orderId}/deliver`, payload);
      expect(response.statusCode).toBe(200);
      expect(response.json().order.status).toBe("delivered");
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    }
  });
  it("SELLER-DTO rejects buyerTerms fields on the wire", async () => {
    const { seller, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const before = await lifecycleSnapshot(orderId);
    for (const extra of [
      { buyerTermsVersion: BUYER_POLICY.version },
      { buyerTermsHash: BUYER_POLICY.hash },
      { buyerTermsVersion: BUYER_POLICY.version, buyerTermsHash: BUYER_POLICY.hash },
      { buyerAcknowledged: true },
    ]) {
      const response = await call(seller, "POST", `/seller/orders/${orderId}/deliver`, {
        ...sellerDeliverBody(),
        ...extra,
      });
      expect(response.statusCode, JSON.stringify(extra)).toBe(400);
      expect(response.json(), JSON.stringify(extra)).toEqual({ error: "invalid_request" });
      expect(await lifecycleSnapshot(orderId), JSON.stringify(extra)).toStrictEqual(before);
    }
  });
  it("SELLER-DTO-NUL rejects a NUL returnPolicyVersion with 400, not 500", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody({ returnPolicyVersion: "return\u0000v1" }),
      enabled,
    );
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "invalid_request" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("serves upload-url only when files are enabled and returns a private key", async () => {
    const { seller, buyer, orderId } = await setup("paid", manualDelivery());
    const disabled = await uploadEvidence(seller, orderId, app);
    expect(disabled.statusCode).toBe(409);
    expect(disabled.json()).toEqual({ error: "manual_evidence_files_disabled" });
    const enabled = await buildWithEvidence();
    try {
      const upload = await uploadEvidence(seller, orderId, enabled);
      const body = upload.json<{ storageKey: string; uploadUrl: string; expiresAt: string }>();
      expect(body.storageKey).toMatch(new RegExp(`^manual-evidence/${orderId}/`));
      expect(body.uploadUrl).toContain("x-amz-sig=put");
      expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now() + 500_000);
      const foreign = await uploadEvidence(buyer, orderId, enabled);
      expect(foreign.statusCode).toBe(404);
      const deliveredOrder = await createOrder(
        buyer,
        seller.shopId,
        "delivered",
        cdekDelivery("delivered"),
      );
      const tooLate = await uploadEvidence(seller, deliveredOrder, enabled);
      expect(tooLate.statusCode).toBe(409);
      const blocked: Array<[string, DeliveryFixture]> = [
        ["new", manualDelivery()],
        ["payment_pending", manualDelivery()],
        ["delivered", cdekDelivery("delivered")],
        ["paid", manualDelivery("canceled")],
        ["paid", manualDelivery("failed")],
      ];
      for (const [status, delivery] of blocked) {
        const blockedOrder = await createOrder(buyer, seller.shopId, status, delivery);
        const response = await uploadEvidence(seller, blockedOrder, enabled);
        expect(response.statusCode).toBe(409);
      }
    } finally {
      await enabled.close();
    }
  });
  it("fails closed when S3 storage is not configured", async () => {
    const { seller, buyer, orderId } = await setup("paid", manualDelivery());
    const enabled = await buildWithEvidence(true, null, true);
    try {
      const response = await uploadEvidence(seller, orderId, enabled);
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ error: "manual_evidence_files_disabled" });
      const shippedOrderId = await createOrder(
        buyer,
        seller.shopId,
        "shipped",
        manualDelivery("seller_reported"),
      );
      await insertBuyerAcks(buyer, shippedOrderId);
      const before = await lifecycleSnapshot(shippedOrderId);
      const deliver = await call(
        seller,
        "POST",
        `/seller/orders/${shippedOrderId}/deliver`,
        sellerDeliverBody({
          evidenceType: "receipt",
          evidenceRef: `manual-evidence/${shippedOrderId}/${randomUUID()}`,
          evidenceSha256: sha,
        }),
        enabled,
      );
      expect(deliver.statusCode).toBe(409);
      expect(deliver.json()).toEqual({ error: "manual_evidence_files_disabled" });
      expect(await lifecycleSnapshot(shippedOrderId)).toStrictEqual(before);
    } finally {
      await enabled.close();
    }
  });
  it("reads evidence with a clean-only preview and no storage fields", async () => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const storageKey = `manual-evidence/${orderId}/${randomUUID()}`;
    await pool().query(
      `INSERT INTO order_manual_evidence
         (order_id, delivery_id, type, storage_key, content_type, size_bytes, sha256, actor_user_id)
       VALUES ($1, (SELECT id FROM order_deliveries WHERE order_id = $1), 'receipt', $2,
               'image/png', 100, $3, (SELECT buyer_user_id FROM orders WHERE id = $1))`,
      [orderId, storageKey, sha],
    );
    const otherBuyer = await createUser();
    const enabled = await buildWithEvidence();
    try {
      objects.set(storageKey, {
        contentType: "image/png",
        sizeBytes: 100,
        scanStatus: "clean",
      });
      const read = await readEvidence(buyer, orderId, false, enabled);
      expect(read.statusCode).toBe(200);
      const evidence = read.json<{ evidence: Array<Record<string, string>> }>().evidence;
      expect(evidence).toHaveLength(1);
      expect(Object.keys(evidence[0] ?? {}).sort()).toEqual(["createdAt", "previewUrl", "type"]);
      expect(evidence[0]?.previewUrl).toContain("x-amz-sig=get");
      expect(JSON.stringify(read.json())).not.toMatch(/storageKey|sha256|actorUserId/);
      const sellerRead = await readEvidence(seller, orderId, true, enabled);
      expect(sellerRead.json()).toEqual(read.json());
      for (const [scanStatus, contentType] of [
        ["pending", "image/png"],
        ["clean", "text/html"],
      ] as const) {
        objects.set(storageKey, { contentType, sizeBytes: 100, scanStatus });
        const response = await readEvidence(buyer, orderId, false, enabled);
        expect(
          response.json<{ evidence: Array<{ previewUrl: string | null }> }>().evidence[0]
            ?.previewUrl,
        ).toBeNull();
      }
      const foreignRead = await readEvidence(otherBuyer, orderId, false, enabled);
      expect(foreignRead.statusCode).toBe(404);
      await pool().query(
        "UPDATE order_manual_evidence SET deleted_at = now() WHERE order_id = $1",
        [orderId],
      );
      const deleted = await readEvidence(buyer, orderId, false, enabled);
      expect(deleted.json()).toEqual({ evidence: [] });
    } finally {
      await enabled.close();
    }
  });
  it("A2B-FILES-PENDING-AND-INFECTED rejects pending without delete and deletes infected with no lifecycle mutation", async ({
    onTestFinished,
  }) => {
    const {
      seller,
      buyer,
      orderId: pendingOrderId,
    } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, pendingOrderId);
    const enabled = await buildWithEvidence(true, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const storage = spyStorage();
    onTestFinished(() => storage.restore());
    const warn = vi.spyOn(enabled.log, "warn");
    onTestFinished(() => warn.mockRestore());
    const deliverReceipt = (orderId: number, key: string) =>
      call(
        seller,
        "POST",
        `/seller/orders/${orderId}/deliver`,
        sellerDeliverBody({
          evidenceType: "receipt",
          evidenceRef: key,
          evidenceSha256: sha,
        }),
        enabled,
      );

    const pendingKey = `manual-evidence/${pendingOrderId}/${randomUUID()}`;
    objects.set(pendingKey, { contentType: "image/png", sizeBytes: 100, scanStatus: "pending" });
    const beforePending = await lifecycleSnapshot(pendingOrderId);
    const pending = await deliverReceipt(pendingOrderId, pendingKey);
    expect(pending.statusCode).toBe(409);
    expect(pending.json()).toEqual({ error: "manual_evidence_files_disabled" });
    expect(await lifecycleSnapshot(pendingOrderId)).toStrictEqual(beforePending);
    expect(objects.has(pendingKey)).toBe(true);
    expect(storage.head).toHaveBeenCalledWith(pendingKey);
    expect(storage.remove).not.toHaveBeenCalled();
    expect(storage.createReadUrl).not.toHaveBeenCalled();

    const infectedOrderId = await createOrder(
      buyer,
      seller.shopId,
      "shipped",
      manualDelivery("seller_reported"),
    );
    await insertBuyerAcks(buyer, infectedOrderId);
    const infectedKey = `manual-evidence/${infectedOrderId}/${randomUUID()}`;
    objects.set(infectedKey, { contentType: "image/png", sizeBytes: 100, scanStatus: "infected" });
    const beforeInfected = await lifecycleSnapshot(infectedOrderId);
    const infected = await deliverReceipt(infectedOrderId, infectedKey);
    expect(infected.statusCode).toBe(409);
    expect(infected.json()).toEqual({ error: "manual_evidence_files_disabled" });
    expect(await lifecycleSnapshot(infectedOrderId)).toStrictEqual(beforeInfected);
    expect(storage.remove).toHaveBeenCalledTimes(1);
    expect(storage.remove).toHaveBeenCalledWith(infectedKey);
    expect(objects.has(infectedKey)).toBe(false);
    expect(storage.createReadUrl).not.toHaveBeenCalled();
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(
      new RegExp(`${infectedKey}|${sha}|https?:`, "i"),
    );
  });
  it("A2B-FILES-DELETE-FAIL logs evidence_delete_failed and keeps the snapshot on infected delete failure", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(true, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const storage = spyStorage();
    onTestFinished(() => storage.restore());
    const warn = vi.spyOn(enabled.log, "warn");
    onTestFinished(() => warn.mockRestore());
    const key = `manual-evidence/${orderId}/${randomUUID()}`;
    objects.set(key, { contentType: "image/png", sizeBytes: 100, scanStatus: "infected" });
    storage.remove.mockRejectedValueOnce(new Error("delete failed"));
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody({ evidenceType: "receipt", evidenceRef: key, evidenceSha256: sha }),
      enabled,
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "manual_evidence_files_disabled" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    expect(objects.has(key)).toBe(true);
    expect(storage.remove).toHaveBeenCalledWith(key);
    const deleteFailedLog = warn.mock.calls.find(
      ([entry]) => (entry as Record<string, unknown>).code === "evidence_delete_failed",
    );
    expect(deleteFailedLog).toBeDefined();
    expect(Object.keys(deleteFailedLog?.[0] as Record<string, unknown>).sort()).toEqual([
      "code",
      "order_id",
    ]);
    expect(deleteFailedLog?.[0]).toEqual({ code: "evidence_delete_failed", order_id: orderId });
    expect(Object.keys(warn.mock.calls.at(-1)?.[0] as Record<string, unknown>).sort()).toEqual([
      "actor_role",
      "code",
      "from_status",
      "order_id",
      "to_status",
    ]);
    expect(warn.mock.calls.at(-1)?.[0]).toMatchObject({
      actor_role: "seller",
      code: "manual_evidence_files_disabled",
      from_status: "shipped",
      order_id: orderId,
      to_status: "delivered",
    });
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(new RegExp(`${key}|${sha}`, "i"));
  });
  it("A2B-HANDOVER-FILES-OFF accepts handover_code with files off and still enforces the manual gate", async ({
    onTestFinished,
  }) => {
    const {
      seller,
      buyer,
      orderId: deniedOrderId,
    } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, deniedOrderId);
    const storage = spyStorage();
    onTestFinished(() => storage.restore());
    const manualOff = await buildWithEvidence(false, fakeStorage, false);
    onTestFinished(() => manualOff.close());
    const beforeDenied = await lifecycleSnapshot(deniedOrderId);
    const denied = await call(
      seller,
      "POST",
      `/seller/orders/${deniedOrderId}/deliver`,
      sellerDeliverBody({ evidenceType: "handover_code", evidenceRef: "HANDOVER-1" }),
      manualOff,
    );
    expect(denied.statusCode).toBe(409);
    expect(denied.json()).toEqual({ error: "manual_delivery_disabled" });
    expect(await lifecycleSnapshot(deniedOrderId)).toStrictEqual(beforeDenied);
    expect(storage.head).not.toHaveBeenCalled();
    expect(storage.remove).not.toHaveBeenCalled();

    const acceptedOrderId = await createOrder(
      buyer,
      seller.shopId,
      "shipped",
      manualDelivery("seller_reported"),
    );
    await insertBuyerAcks(buyer, acceptedOrderId);
    const manualOn = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => manualOn.close());
    const accepted = await call(
      seller,
      "POST",
      `/seller/orders/${acceptedOrderId}/deliver`,
      sellerDeliverBody({ evidenceType: "handover_code", evidenceRef: "HANDOVER-1" }),
      manualOn,
    );
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json().order.status).toBe("delivered");
    expect(await count("order_manual_evidence", acceptedOrderId)).toBe(1);
    expect(await count("order_status_events", acceptedOrderId)).toBe(1);
    expect(storage.head).not.toHaveBeenCalled();
    expect(storage.remove).not.toHaveBeenCalled();
    expect(storage.createUploadUrl).not.toHaveBeenCalled();
  });
  it("RB-SHIP-NO-CLEANUP rejects a stale event with 409 without mutation and cleanup re-ship creates one event", async () => {
    const { seller, orderId } = await setup("paid", manualDelivery());
    const staleEventId = await insertStaleEvent(orderId, "paid", "shipped", "seller", seller.id);
    const before = await lifecycleSnapshot(orderId);
    const blocked = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
    });
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json()).toEqual({ error: "invalid_order_transition" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect((await deliveryRow(orderId))?.status).toBe("manual");
    expect(await count("order_status_events", orderId)).toBe(1);

    await applyRollbackCleanup(orderId);
    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
    });
    expect(shipped.statusCode).toBe(200);
    expect(shipped.json().order.status).toBe("shipped");
    const events = await pool().query<{ id: number; from_status: string; to_status: string }>(
      "SELECT id, from_status, to_status FROM order_status_events WHERE order_id = $1 ORDER BY id",
      [orderId],
    );
    expect(events.rows).toHaveLength(1);
    expect(events.rows[0]?.id).not.toBe(staleEventId);
    expect(events.rows[0]).toMatchObject({ from_status: "paid", to_status: "shipped" });
    expect((await orderRow(orderId))?.status).toBe("shipped");
    expect((await deliveryRow(orderId))?.status).toBe("seller_reported");
  });
  it("RB-DELIVER-NO-CLEANUP rejects a stale delivered event for manual seller deliver and rolls back evidence/ack", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    await insertStaleEvent(orderId, "shipped", "delivered", "seller", seller.id);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const before = await lifecycleSnapshot(orderId);
    const blocked = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody(),
      enabled,
    );
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json()).toEqual({ error: "invalid_order_transition" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    expect((await orderRow(orderId))?.status).toBe("shipped");
    expect((await deliveryRow(orderId))?.status).toBe("seller_reported");
    expect(await count("order_manual_evidence", orderId)).toBe(0);
    expect(await count("order_terms_acknowledgments", orderId, "AND party = 'seller'")).toBe(0);
  });
  it("RB-DELIVER-NO-CLEANUP rejects a stale delivered event for buyer carrier confirm", async () => {
    const { buyer, orderId } = await setup("shipped", cdekDelivery("delivered"));
    await insertStaleEvent(orderId, "shipped", "delivered", "buyer", buyer.id);
    const before = await lifecycleSnapshot(orderId);
    const blocked = await call(buyer, "POST", `/orders/${orderId}/deliver`);
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json()).toEqual({ error: "invalid_order_transition" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
    expect((await orderRow(orderId))?.status).toBe("shipped");
  });
  it("RB-ORPHAN-S3 keeps an un-deleted object orphaned after cleanup and allows a new evidence flow", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(true, fakeStorage, true);
    onTestFinished(() => enabled.close());

    const upload = await uploadEvidence(seller, orderId, enabled);
    expect(upload.statusCode).toBe(200);
    const oldKey = upload.json<{ storageKey: string }>().storageKey;
    objects.set(oldKey, { contentType: "image/png", sizeBytes: 100, scanStatus: "clean" });
    const delivered = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody({
        evidenceType: "receipt",
        evidenceRef: oldKey,
        evidenceSha256: sha,
      }),
      enabled,
    );
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(await count("order_manual_evidence", orderId)).toBe(1);
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(objects.has(oldKey)).toBe(true);

    // Export is represented by the captured oldKey; cleanup deletes DB metadata only.
    await applyRollbackCleanup(orderId);
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect((await orderRow(orderId))?.shipped_at).toBeNull();
    expect((await orderRow(orderId))?.delivered_at).toBeNull();
    expect((await deliveryRow(orderId))?.status).toBe("manual");
    expect(await count("order_manual_evidence", orderId)).toBe(0);
    expect(await count("order_terms_acknowledgments", orderId)).toBe(0);
    expect(await count("order_status_events", orderId)).toBe(0);
    expect(objects.has(oldKey)).toBe(true);

    const headSpy = vi.spyOn(fakeStorage, "head");
    const readUrlSpy = vi.spyOn(fakeStorage, "createReadUrl");
    const orphanRead = await readEvidence(buyer, orderId, false, enabled);
    expect(orphanRead.statusCode).toBe(200);
    expect(orphanRead.json()).toEqual({ evidence: [] });
    expect(JSON.stringify(orphanRead.json())).not.toContain(oldKey);
    expect(headSpy).not.toHaveBeenCalled();
    expect(readUrlSpy).not.toHaveBeenCalled();
    headSpy.mockRestore();
    readUrlSpy.mockRestore();

    const uploadNew = await uploadEvidence(seller, orderId, enabled);
    expect(uploadNew.statusCode).toBe(200);
    const newKey = uploadNew.json<{ storageKey: string }>().storageKey;
    expect(newKey).not.toBe(oldKey);
    objects.set(newKey, { contentType: "image/png", sizeBytes: 100, scanStatus: "clean" });
    for (const scope of ["platform_role", "seller_terms", "pii_transfer"] as const) {
      const acknowledged = await call(
        buyer,
        "POST",
        `/orders/${orderId}/acknowledge`,
        buyerAckBody(scope),
        enabled,
      );
      expect(acknowledged.statusCode).toBe(200);
    }
    const shippedAgain = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/ship`,
      { trackNumber: "TRACK-1" },
      enabled,
    );
    expect(shippedAgain.statusCode).toBe(200);
    const deliveredAgain = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody({
        evidenceType: "receipt",
        evidenceRef: newKey,
        evidenceSha256: "b".repeat(64),
      }),
      enabled,
    );
    expect(deliveredAgain.statusCode).toBe(200);
    const evidenceRead = await readEvidence(seller, orderId, true, enabled);
    expect(evidenceRead.statusCode).toBe(200);
    const rows = evidenceRead.json<{ evidence: Array<{ previewUrl: string | null }> }>().evidence;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.previewUrl).toContain(newKey);
    expect(JSON.stringify(evidenceRead.json())).not.toContain(oldKey);

    await fakeStorage.delete(oldKey);
    expect(objects.has(oldKey)).toBe(false);
    expect(objects.has(newKey)).toBe(true);
  });
  it("lets the seller confirm a carrier delivery", async () => {
    const { seller, orderId } = await setup("shipped", cdekDelivery("in_transit"));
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
    const { seller, buyer, orderId } = await setup("paid", cdekDelivery("in_transit"));
    expect((await call(seller, "POST", `/seller/orders/${orderId}/ship`)).statusCode).toBe(200);
    await pool().query("UPDATE order_deliveries SET status = 'delivered' WHERE order_id = $1", [
      orderId,
    ]);
    expect((await call(buyer, "POST", `/orders/${orderId}/deliver`)).statusCode).toBe(200);
    const buyerEvents = await call(buyer, "GET", `/orders/${orderId}/events`);
    const sellerEvents = await call(seller, "GET", `/seller/orders/${orderId}/events`);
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
  it("caps event history at 50 rows in the API contract", () => {
    const event = {
      fromStatus: "paid",
      toStatus: "shipped",
      actorRole: "seller",
      occurredAt: new Date().toISOString(),
    };
    expect(
      OrderStatusEventsResponseSchema.safeParse({
        events: Array.from({ length: 51 }, () => event),
      }).success,
    ).toBe(false);
  });
  it("rate limits by user after auth, keeps state and never caches", async () => {
    const { seller, buyer, orderId } = await setup("paid");
    for (let index = 0; index < 31; index += 1) {
      expect((await call(null, "POST", `/seller/orders/${orderId}/ship`)).statusCode).toBe(401);
      const broken = await app.inject({
        method: "POST",
        url: `/seller/orders/${orderId}/ship`,
        headers: { cookie: `${SESSION_COOKIE_NAME}=\xff\xfe` },
      });
      expect(broken.statusCode).toBe(401);
    }
    const limited = await hitLimit(
      () => call(seller, "POST", `/seller/orders/${orderId}/ship`),
      409,
    );
    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toEqual({ error: "rate_limited" });
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect(await count("order_status_events", orderId)).toBe(0);
    await repeat(60, async () => {
      expect((await call(buyer, "GET", `/orders/${orderId}/events`)).statusCode).toBe(200);
    });
    expect((await call(buyer, "GET", `/orders/${orderId}/events`)).statusCode).toBe(429);
    const deliverOrder = await createOrder(buyer, seller.shopId, "paid");
    const buyerLimited = await hitLimit(
      () => call(buyer, "POST", `/orders/${deliverOrder}/deliver`),
      409,
      10,
    );
    expect(buyerLimited.statusCode).toBe(429);
    expect((await orderRow(deliverOrder))?.status).toBe("paid");
    expect(await count("order_status_events", deliverOrder)).toBe(0);
    const mixedSeller = await createSeller();
    const mixedOrder = await createOrder(
      await createUser(),
      mixedSeller.shopId,
      "paid",
      cdekDelivery("created"),
    );
    let mixedIndex = 0;
    const mixedLimited = await hitLimit(
      () =>
        call(
          mixedSeller,
          "POST",
          mixedIndex++ % 2 === 0
            ? `/seller/orders/${mixedOrder}/ship`
            : `/seller/orders/${mixedOrder}/deliver`,
        ),
      409,
    );
    expect(mixedLimited.statusCode).toBe(429);
    expect((await orderRow(mixedOrder))?.status).toBe("paid");
    expect(await count("order_status_events", mixedOrder)).toBe(0);
  });
  it("rejects strict bodies, oversized bodies and logs without PII", async () => {
    const { seller, buyer, orderId } = await setup("paid", manualDelivery());
    for (const response of [
      await call(seller, "POST", `/seller/orders/${orderId}/ship`, { status: "shipped" }),
      await call(buyer, "POST", `/orders/${orderId}/deliver`, { status: "delivered" }),
      await call(buyer, "POST", `/orders/${orderId}/deliver`, "[]"),
      await call(buyer, "POST", `/orders/${orderId}/deliver`, "0"),
      await call(buyer, "POST", `/orders/${orderId}/deliver`, "false"),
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
  });
  it("MG-SELLER-SCOPE-LOST returns 404 before delivery/storage/writes when shop ownership changes under lock", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const newSellerId = await createBareSellerId();
    const orderId = await createOrder(
      buyer,
      seller.shopId,
      "shipped",
      manualDelivery("seller_reported"),
    );
    await insertBuyerAcks(buyer, orderId);
    await assertScopeLost({
      orderId,
      shopId: seller.shopId,
      newSellerId,
      route: `/seller/orders/${orderId}/deliver`,
      payload: sellerDeliverBody(),
      user: seller,
    });
  });
  it("MG-SELLER-SCOPE-LOST-SHIP returns 404 before delivery/storage/writes when shop ownership changes under lock", async () => {
    const seller = await createSeller();
    const buyer = await createUser();
    const newSellerId = await createBareSellerId();
    const orderId = await createOrder(
      buyer,
      seller.shopId,
      "paid",
      manualDelivery("manual", "TRACK-1"),
    );
    await assertScopeLost({
      orderId,
      shopId: seller.shopId,
      newSellerId,
      route: `/seller/orders/${orderId}/ship`,
      payload: { trackNumber: "TRACK-1" },
      user: seller,
    });
  });
  it("D2-BUYER-SELLER-DELIVER serializes concurrent buyer and seller confirm into one event", async () => {
    const { seller, buyer, orderId } = await setup("shipped", cdekDelivery("delivered"));
    await insertBuyerAcks(buyer, orderId);
    await insertSucceededPayment(seller.sellerId, orderId);
    const before = await lifecycleSnapshot(orderId);
    const storage = spyStorage();
    try {
      const [buyerResponse, sellerResponse] = await withDeadline(
        Promise.all([
          call(buyer, "POST", `/orders/${orderId}/deliver`),
          call(seller, "POST", `/seller/orders/${orderId}/deliver`),
        ]),
        "buyer+seller deliver race",
      );
      expect(buyerResponse.statusCode).toBe(200);
      expect(sellerResponse.statusCode).toBe(200);
      expect(buyerResponse.json().order.status).toBe("delivered");
      expect(sellerResponse.json().order.status).toBe("delivered");
      expect(sellerResponse.json().order.deliveredAt).toBe(buyerResponse.json().order.deliveredAt);
      const after = await lifecycleSnapshot(orderId);
      expect(after?.order.status).toBe("delivered");
      expect(after?.order.delivered_at).toEqual(expect.any(String));
      expect(after?.order.shipped_at).toBe(before?.order.shipped_at);
      expect(after?.order_events).toHaveLength((before?.order_events.length ?? 0) + 1);
      expect(after?.delivery).toStrictEqual(before?.delivery);
      expect(after?.delivery_events).toStrictEqual(before?.delivery_events);
      expect(after?.acknowledgments).toStrictEqual(before?.acknowledgments);
      expect(after?.evidence).toStrictEqual(before?.evidence);
      expect(after?.payments).toStrictEqual(before?.payments);
      const events = await pool().query<{
        from_status: string;
        to_status: string;
        actor_role: string;
      }>("SELECT from_status, to_status, actor_role FROM order_status_events WHERE order_id = $1", [
        orderId,
      ]);
      expect(events.rows).toHaveLength(1);
      expect(events.rows[0]).toMatchObject({ from_status: "shipped", to_status: "delivered" });
      expect(["buyer", "seller"]).toContain(events.rows[0]?.actor_role);
      expect(new Date(after?.order.delivered_at ?? 0).getTime()).toBeGreaterThanOrEqual(
        new Date(after?.order.shipped_at ?? 0).getTime(),
      );
      expect(storage.head).not.toHaveBeenCalled();
      expect(storage.remove).not.toHaveBeenCalled();
    } finally {
      storage.restore();
    }
  });
  it("D2-SHIP-DELIVER-RACE serializes ship and deliver without duplicate events or deadlock", async () => {
    for (const actor of ["buyer", "seller"] as const) {
      const { seller, buyer, orderId } = await setup("paid", cdekDelivery("delivered"));
      const deliverUrl =
        actor === "buyer" ? `/orders/${orderId}/deliver` : `/seller/orders/${orderId}/deliver`;
      const deliverUser = actor === "buyer" ? buyer : seller;
      const [shipResponse, deliverResponse] = await withDeadline(
        Promise.all([
          call(seller, "POST", `/seller/orders/${orderId}/ship`),
          call(deliverUser, "POST", deliverUrl),
        ]),
        `ship+${actor} deliver race`,
      );
      expect(shipResponse.statusCode, actor).toBe(200);
      expect(shipResponse.json().order.status, actor).toMatch(/^(shipped|delivered)$/);
      expect([200, 409], actor).toContain(deliverResponse.statusCode);
      const after = await lifecycleSnapshot(orderId);
      const events = await pool().query<{
        from_status: string;
        to_status: string;
        actor_role: string;
      }>(
        "SELECT from_status, to_status, actor_role FROM order_status_events WHERE order_id = $1 ORDER BY id",
        [orderId],
      );
      if (deliverResponse.statusCode === 200) {
        expect(after?.order.status, actor).toBe("delivered");
        expect(events.rows, actor).toEqual([
          { from_status: "paid", to_status: "shipped", actor_role: "seller" },
          { from_status: "shipped", to_status: "delivered", actor_role: actor },
        ]);
        expect(after?.order.shipped_at, actor).toEqual(expect.any(String));
        expect(after?.order.delivered_at, actor).toEqual(expect.any(String));
        expect(new Date(after?.order.delivered_at ?? 0).getTime(), actor).toBeGreaterThanOrEqual(
          new Date(after?.order.shipped_at ?? 0).getTime(),
        );
      } else {
        expect(deliverResponse.json(), actor).toEqual({ error: "order_not_shipped" });
        expect(after?.order.status, actor).toBe("shipped");
        expect(events.rows, actor).toEqual([
          { from_status: "paid", to_status: "shipped", actor_role: "seller" },
        ]);
        expect(after?.order.delivered_at, actor).toBeNull();
      }
      expect(await countDeliveryEvents(orderId), actor).toBe(0);
    }
  });
  it("D2-CDEK-MOCK-NOT-CALLED never calls the delivery provider for manual ship and deliver", async ({
    onTestFinished,
  }) => {
    const { getDeliveryProvider } = await import("../delivery/provider-factory.js");
    const provider = getDeliveryProvider();
    if (!provider) {
      throw new Error("fake delivery provider is required for this control");
    }
    expect(provider.name).toBe("fake");
    const spies = [
      vi.spyOn(provider, "listCities"),
      vi.spyOn(provider, "listPoints"),
      vi.spyOn(provider, "quote"),
      vi.spyOn(provider, "listTariffs"),
      vi.spyOn(provider, "createShipment"),
      vi.spyOn(provider, "getShipment"),
      vi.spyOn(provider, "findShipmentByNumber"),
      vi.spyOn(provider, "ensureOrderStatusWebhook"),
    ];
    onTestFinished(() => {
      for (const spy of spies) spy.mockRestore();
    });
    const { seller, buyer, orderId } = await setup("paid", manualDelivery("manual", "TRACK-1"));
    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-1",
    });
    expect(shipped.statusCode).toBe(200);
    await insertBuyerAcks(buyer, orderId);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const delivered = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      sellerDeliverBody(),
      enabled,
    );
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(await count("order_status_events", orderId)).toBe(2);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
  it("MG-BUYER-409 does not depend on provider or order status", async () => {
    const { buyer, orderId } = await setup("paid", cdekDelivery("created"));
    await insertBuyerAcks(buyer, orderId, ["platform_role"]);
    const before = await lifecycleSnapshot(orderId);
    const response = await call(
      buyer,
      "POST",
      `/orders/${orderId}/acknowledge`,
      buyerAckBody("platform_role"),
    );
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "manual_delivery_disabled" });
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("MG-AUTH-FIRST returns 401 before the limiter for buyer ack and seller deliver", async () => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const ackBody = buyerAckBody("platform_role");
    const deliverBody = sellerDeliverBody();
    const before = await lifecycleSnapshot(orderId);
    const querySpy = vi.spyOn(pool(), "query");
    try {
      for (let index = 0; index < 11; index += 1) {
        const response = await call(null, "POST", `/orders/${orderId}/acknowledge`, ackBody);
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({ error: "unauthorized" });
      }
      for (let index = 0; index < 31; index += 1) {
        const response = await call(null, "POST", `/seller/orders/${orderId}/deliver`, deliverBody);
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({ error: "unauthorized" });
      }
      expect(lifecycleLookupQueries(querySpy)).toBe(0);
    } finally {
      querySpy.mockRestore();
    }
    await repeat(10, async () => {
      expect(
        (await call(buyer, "POST", `/orders/${orderId}/acknowledge`, ackBody)).statusCode,
      ).toBe(409);
    });
    const buyerLimited = await call(buyer, "POST", `/orders/${orderId}/acknowledge`, ackBody);
    expect(buyerLimited.statusCode).toBe(429);
    expect(buyerLimited.json()).toEqual({ error: "rate_limited" });
    expect((await call(null, "POST", `/orders/${orderId}/acknowledge`, ackBody)).statusCode).toBe(
      401,
    );
    await repeat(30, async () => {
      expect(
        (await call(seller, "POST", `/seller/orders/${orderId}/deliver`, deliverBody)).statusCode,
      ).toBe(409);
    });
    const sellerLimited = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      deliverBody,
    );
    expect(sellerLimited.statusCode).toBe(429);
    expect(sellerLimited.json()).toEqual({ error: "rate_limited" });
    expect(
      (await call(null, "POST", `/seller/orders/${orderId}/deliver`, deliverBody)).statusCode,
    ).toBe(401);
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("MG-TRANSPORT-FIRST keeps malformed JSON, invalid params and 413 ahead of 429", async () => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await repeat(10, async () => {
      expect(
        (await call(buyer, "POST", `/orders/${orderId}/acknowledge`, buyerAckBody("platform_role")))
          .statusCode,
      ).toBe(409);
    });
    expect(
      (await call(buyer, "POST", `/orders/${orderId}/acknowledge`, buyerAckBody("platform_role")))
        .statusCode,
    ).toBe(429);
    await repeat(30, async () => {
      expect(
        (await call(seller, "POST", `/seller/orders/${orderId}/deliver`, sellerDeliverBody()))
          .statusCode,
      ).toBe(409);
    });
    expect(
      (await call(seller, "POST", `/seller/orders/${orderId}/deliver`, sellerDeliverBody()))
        .statusCode,
    ).toBe(429);
    const cases: Array<[Session, string, unknown, number]> = [
      [buyer, `/orders/${orderId}/acknowledge`, "{", 400],
      [buyer, "/orders/not-a-number/acknowledge", buyerAckBody("platform_role"), 400],
      [buyer, `/orders/${orderId}/acknowledge`, { padding: "x".repeat(20_000) }, 413],
      [seller, `/seller/orders/${orderId}/deliver`, "{", 400],
      [seller, "/seller/orders/0/deliver", sellerDeliverBody(), 400],
      [
        seller,
        `/seller/orders/${orderId}/deliver`,
        { ...sellerDeliverBody(), padding: "x".repeat(20_000) },
        413,
      ],
    ];
    const querySpy = vi.spyOn(pool(), "query");
    try {
      for (const [user, url, payload, status] of cases) {
        const response = await call(user, "POST", url, payload);
        expect(response.statusCode, `${url} ${typeof payload}`).toBe(status);
        expect(response.json(), url).toEqual({ error: "invalid_request" });
      }
      expect(lifecycleLookupQueries(querySpy)).toBe(0);
    } finally {
      querySpy.mockRestore();
    }
  });
  it("MG-LIMIT-FIRST returns 429 before strict DTO and lookup when the bucket is exhausted", async () => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    await repeat(10, async () => {
      expect(
        (await call(buyer, "POST", `/orders/${orderId}/acknowledge`, buyerAckBody("platform_role")))
          .statusCode,
      ).toBe(409);
    });
    await repeat(30, async () => {
      expect(
        (await call(seller, "POST", `/seller/orders/${orderId}/deliver`, sellerDeliverBody()))
          .statusCode,
      ).toBe(409);
    });
    const querySpy = vi.spyOn(pool(), "query");
    try {
      const buyerLimited = await call(buyer, "POST", "/orders/2147483647/acknowledge", {
        status: "delivered",
      });
      expect(buyerLimited.statusCode).toBe(429);
      expect(buyerLimited.json()).toEqual({ error: "rate_limited" });
      const sellerLimited = await call(seller, "POST", "/seller/orders/2147483647/deliver", {
        status: "delivered",
      });
      expect(sellerLimited.statusCode).toBe(429);
      expect(sellerLimited.json()).toEqual({ error: "rate_limited" });
      expect(lifecycleLookupQueries(querySpy)).toBe(0);
    } finally {
      querySpy.mockRestore();
    }
  });
  it("MG-STRICT-BEFORE-SCOPE returns 400 for strict-invalid DTO before any scoped lookup", async () => {
    const { seller, buyer, orderId } = await setup("paid", manualDelivery());
    const otherBuyer = await createUser();
    const otherSeller = await createSeller();
    const before = await lifecycleSnapshot(orderId);
    const cases: Array<[Session, string, unknown]> = [
      [buyer, `/orders/${orderId}/acknowledge`, { status: "delivered" }],
      [buyer, `/orders/${orderId}/acknowledge`, buyerAckBody("manual_delivery")],
      [otherBuyer, `/orders/${orderId}/acknowledge`, { status: "delivered" }],
      [otherBuyer, `/orders/${orderId}/deliver`, { status: "delivered" }],
      [seller, `/seller/orders/${orderId}/deliver`, { status: "delivered" }],
      [
        otherSeller,
        `/seller/orders/${orderId}/deliver`,
        sellerDeliverBody({ buyerAcknowledged: true }),
      ],
      [otherSeller, "/seller/orders/2147483647/deliver", { status: "delivered" }],
    ];
    const querySpy = vi.spyOn(pool(), "query");
    try {
      for (const [user, url, payload] of cases) {
        const response = await call(user, "POST", url, payload);
        expect(response.statusCode, url).toBe(400);
        expect(response.json(), url).toEqual({ error: "invalid_request" });
      }
      expect(lifecycleLookupQueries(querySpy)).toBe(0);
    } finally {
      querySpy.mockRestore();
    }
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
  });
  it("MG-BUYER-FOREIGN and MG-SELLER-FOREIGN return 404 without waiting on the order lock", async () => {
    const { orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const intruderBuyer = await createUser();
    const intruderSeller = await createSeller();
    const blocker = await pool().connect();
    try {
      await blocker.query("SELECT pg_advisory_lock(hashtextextended($1, 0))", [`order:${orderId}`]);
      const cases: Array<[Session, string, unknown]> = [
        [intruderBuyer, `/orders/${orderId}/deliver`, undefined],
        [intruderBuyer, `/orders/${orderId}/acknowledge`, buyerAckBody("platform_role")],
        [intruderSeller, `/seller/orders/${orderId}/deliver`, sellerDeliverBody()],
      ];
      for (const [user, url, payload] of cases) {
        const response = await withDeadline(call(user, "POST", url, payload), `foreign ${url}`);
        expect(response.statusCode, url).toBe(404);
        expect(response.json(), url).toEqual({ error: "not_found" });
      }
      expect(await countOrderAdvisoryLocks(orderId)).toBe(0);
      const missing = await call(intruderSeller, "POST", "/seller/orders/2147483647/deliver", {
        status: "delivered",
      });
      expect(missing.statusCode).toBe(400);
      const missingValid = await call(intruderSeller, "POST", "/seller/orders/2147483647/deliver");
      expect(missingValid.statusCode).toBe(404);
      expect(missingValid.json()).toEqual({ error: "not_found" });
    } finally {
      await blocker
        .query("SELECT pg_advisory_unlock(hashtextextended($1, 0))", [`order:${orderId}`])
        .catch(() => undefined);
      blocker.release();
    }
  });
  it("MG-SELLER-NOT-SHIPPED leaves the full snapshot untouched without storage calls", async () => {
    const { seller, buyer, orderId } = await setup("paid", cdekDelivery("delivered"));
    await insertBuyerAcks(buyer, orderId);
    const before = await lifecycleSnapshot(orderId);
    const storage = spyStorage();
    try {
      const response = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ error: "order_not_shipped" });
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
      expect(storage.head).not.toHaveBeenCalled();
      expect(storage.remove).not.toHaveBeenCalled();
    } finally {
      storage.restore();
    }
  });
  it("MG-REPLAY-STRICT-SCOPE keeps delivered replay strict and scoped with both flags off", async () => {
    const { seller, buyer, orderId } = await setup("delivered", manualDelivery("delivered"));
    await insertBuyerAcks(buyer, orderId);
    const before = await lifecycleSnapshot(orderId);
    const storage = spyStorage();
    try {
      const replayCases: Array<[Session, string, unknown, number, string]> = [
        [buyer, `/orders/${orderId}/deliver`, { status: "delivered" }, 400, "invalid_request"],
        [
          seller,
          `/seller/orders/${orderId}/deliver`,
          { status: "delivered" },
          400,
          "invalid_request",
        ],
        [
          seller,
          `/seller/orders/${orderId}/deliver`,
          { buyerAcknowledged: true },
          400,
          "invalid_request",
        ],
        [
          buyer,
          `/orders/${orderId}/acknowledge`,
          buyerAckBody("platform_role"),
          409,
          "manual_delivery_disabled",
        ],
      ];
      for (const [user, url, payload, status, code] of replayCases) {
        const response = await call(user, "POST", url, payload);
        expect(response.statusCode, `${url} ${JSON.stringify(payload)}`).toBe(status);
        expect(response.json(), url).toEqual({ error: code });
      }
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
      const buyerReplay = await call(buyer, "POST", `/orders/${orderId}/deliver`);
      const sellerReplay = await call(seller, "POST", `/seller/orders/${orderId}/deliver`);
      expect(buyerReplay.statusCode).toBe(200);
      expect(sellerReplay.statusCode).toBe(200);
      expect(await lifecycleSnapshot(orderId)).toStrictEqual(before);
      const otherBuyer = await createUser();
      const otherSeller = await createSeller();
      for (const [user, url] of [
        [otherBuyer, `/orders/${orderId}/deliver`],
        [otherSeller, `/seller/orders/${orderId}/deliver`],
        [buyer, "/orders/2147483647/deliver"],
        [seller, "/seller/orders/2147483647/deliver"],
      ] as const) {
        const response = await call(user, "POST", url);
        expect(response.statusCode, url).toBe(404);
        expect(response.json(), url).toEqual({ error: "not_found" });
      }
      expect(storage.head).not.toHaveBeenCalled();
      expect(storage.remove).not.toHaveBeenCalled();
      expect(storage.createReadUrl).not.toHaveBeenCalled();
    } finally {
      storage.restore();
    }
  });
  it("MG-CDEK-BUYER and MG-CDEK-SELLER keep carrier delivery, ack and evidence unchanged", async () => {
    const storage = spyStorage();
    try {
      for (const actor of ["buyer", "seller"] as const) {
        const seller = await createSeller();
        const buyer = await createUser();
        const orderId = await createOrder(
          buyer,
          seller.shopId,
          "shipped",
          cdekDelivery("delivered"),
        );
        await insertBuyerAcks(buyer, orderId);
        await insertSucceededPayment(seller.sellerId, orderId);
        const deliveryId = (
          await pool().query<{ id: number }>(
            "SELECT id FROM order_deliveries WHERE order_id = $1",
            [orderId],
          )
        ).rows[0]?.id as number;
        await pool().query(
          `INSERT INTO order_manual_evidence (order_id, delivery_id, type, sha256, actor_user_id)
           VALUES ($1, $2, 'track', $3, $4)`,
          [orderId, deliveryId, sha, seller.id],
        );
        const before = await lifecycleSnapshot(orderId);
        const url =
          actor === "buyer" ? `/orders/${orderId}/deliver` : `/seller/orders/${orderId}/deliver`;
        const response = await call(actor === "buyer" ? buyer : seller, "POST", url);
        expect(response.statusCode, actor).toBe(200);
        expect(response.json().order.status, actor).toBe("delivered");
        const after = await lifecycleSnapshot(orderId);
        expect(after?.order.status, actor).toBe("delivered");
        expect(after?.order.shipped_at, actor).toBe(before?.order.shipped_at);
        expect(after?.order.delivered_at, actor).toEqual(expect.any(String));
        expect(after?.delivery, actor).toStrictEqual(before?.delivery);
        expect(after?.delivery_events, actor).toStrictEqual(before?.delivery_events);
        expect(after?.acknowledgments, actor).toStrictEqual(before?.acknowledgments);
        expect(after?.evidence, actor).toStrictEqual(before?.evidence);
        expect(after?.payments, actor).toStrictEqual(before?.payments);
        const events = await pool().query<{
          from_status: string;
          to_status: string;
          actor_role: string;
        }>(
          "SELECT from_status, to_status, actor_role FROM order_status_events WHERE order_id = $1",
          [orderId],
        );
        expect(events.rows, actor).toEqual([
          { from_status: "shipped", to_status: "delivered", actor_role: actor },
        ]);
        for (const status of ["created", "in_transit"] as const) {
          const earlyOrder = await createOrder(
            buyer,
            seller.shopId,
            "shipped",
            cdekDelivery(status),
          );
          const earlyBefore = await lifecycleSnapshot(earlyOrder);
          const earlyUrl =
            actor === "buyer"
              ? `/orders/${earlyOrder}/deliver`
              : `/seller/orders/${earlyOrder}/deliver`;
          const early = await call(actor === "buyer" ? buyer : seller, "POST", earlyUrl);
          expect(early.statusCode, `${actor} ${status}`).toBe(409);
          expect(early.json(), `${actor} ${status}`).toEqual({
            error: "delivery_not_delivered",
          });
          expect(await lifecycleSnapshot(earlyOrder), `${actor} ${status}`).toStrictEqual(
            earlyBefore,
          );
        }
      }
      expect(storage.head).not.toHaveBeenCalled();
      expect(storage.remove).not.toHaveBeenCalled();
    } finally {
      storage.restore();
    }
  });
  it("MG-CDEK-SELLER-OPTIONAL accepts schema-valid optional fields on carrier deliver without manual side effects", async () => {
    const { seller, orderId } = await setup("shipped", cdekDelivery("delivered"));
    const before = await lifecycleSnapshot(orderId);
    const storage = spyStorage();
    const warn = vi.spyOn(app.log, "warn");
    try {
      const response = await call(seller, "POST", `/seller/orders/${orderId}/deliver`, {
        evidenceType: "receipt",
        evidenceRef: `manual-evidence/${orderId}/${randomUUID()}`,
        evidenceSha256: sha,
        sellerAcknowledged: true,
        termsVersion: SELLER_POLICY.version,
        termsHash: SELLER_POLICY.hash,
        returnPolicyVersion: "return-1",
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().order.status).toBe("delivered");
      const after = await lifecycleSnapshot(orderId);
      expect(after?.acknowledgments).toStrictEqual(before?.acknowledgments);
      expect(after?.evidence).toStrictEqual(before?.evidence);
      expect(after?.delivery).toStrictEqual(before?.delivery);
      expect(after?.order_events).toHaveLength((before?.order_events.length ?? 0) + 1);
      const events = await pool().query<{ actor_role: string }>(
        "SELECT actor_role FROM order_status_events WHERE order_id = $1",
        [orderId],
      );
      expect(events.rows).toEqual([{ actor_role: "seller" }]);
      expect(storage.head).not.toHaveBeenCalled();
      expect(storage.remove).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      storage.restore();
      warn.mockRestore();
    }
  });
  it("MG-UPLOAD-OFF and MG-UPLOAD-ON ignore the manual gate independently", async ({
    onTestFinished,
  }) => {
    const { seller, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const upload = vi.spyOn(fakeStorage, "createUploadUrl");
    onTestFinished(() => upload.mockRestore());
    for (const manualEnabled of [false, true]) {
      upload.mockClear();
      const filesOff = await buildWithEvidence(false, fakeStorage, manualEnabled);
      onTestFinished(() => filesOff.close());
      const offWarn = vi.spyOn(filesOff.log, "warn");
      onTestFinished(() => offWarn.mockRestore());
      for (const type of ["receipt", "photo"] as const) {
        const response = await call(
          seller,
          "POST",
          `/seller/orders/${orderId}/manual-evidence/upload-url`,
          { type, contentType: "image/png", sizeBytes: 100 },
          filesOff,
        );
        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({ error: "manual_evidence_files_disabled" });
      }
      expect(upload).not.toHaveBeenCalled();
      const logged = offWarn.mock.calls.at(-1)?.[0] as Record<string, unknown>;
      expect(Object.keys(logged).sort()).toEqual([
        "actor_role",
        "code",
        "from_status",
        "order_id",
        "to_status",
      ]);
      expect(logged).toMatchObject({
        code: "manual_evidence_files_disabled",
        order_id: orderId,
      });
      expect(JSON.stringify(offWarn.mock.calls)).not.toMatch(/https?:|manual-evidence|phone/i);
      const filesOn = await buildWithEvidence(true, fakeStorage, manualEnabled);
      onTestFinished(() => filesOn.close());
      upload.mockClear();
      for (const type of ["receipt", "photo"] as const) {
        const response = await call(
          seller,
          "POST",
          `/seller/orders/${orderId}/manual-evidence/upload-url`,
          { type, contentType: "image/png", sizeBytes: 100 },
          filesOn,
        );
        expect(response.statusCode).toBe(200);
        const body = response.json<{
          storageKey: string;
          uploadUrl: string;
          expiresAt: string;
        }>();
        expect(body.storageKey).toMatch(new RegExp(`^manual-evidence/${orderId}/`));
        expect(body.uploadUrl).toContain("x-amz-sig=put");
        expect(body.expiresAt).toEqual(expect.any(String));
      }
      expect(upload).toHaveBeenCalledTimes(2);
      const unknown = await call(
        seller,
        "POST",
        "/seller/orders/2147483647/manual-evidence/upload-url",
        evidenceUploadBody,
        filesOn,
      );
      expect(unknown.statusCode).toBe(404);
      expect(unknown.json()).toEqual({ error: "not_found" });
    }
  });
  it("MG-PREVIEW-OFF and MG-PREVIEW-ON keep metadata while gating preview by files, manual and scan state", async ({
    onTestFinished,
  }) => {
    const { seller, buyer, orderId } = await setup("shipped", manualDelivery("seller_reported"));
    const storageKey = `manual-evidence/${orderId}/${randomUUID()}`;
    await pool().query(
      `INSERT INTO order_manual_evidence
         (order_id, delivery_id, type, storage_key, content_type, size_bytes, sha256, actor_user_id)
       VALUES ($1, (SELECT id FROM order_deliveries WHERE order_id = $1), 'receipt', $2,
               'image/png', 100, $3, $4)`,
      [orderId, storageKey, sha, seller.id],
    );
    const head = vi.spyOn(fakeStorage, "head");
    const readUrl = vi.spyOn(fakeStorage, "createReadUrl");
    const remove = vi.spyOn(fakeStorage, "delete");
    onTestFinished(() => {
      head.mockRestore();
      readUrl.mockRestore();
      remove.mockRestore();
    });
    for (const manualEnabled of [false, true]) {
      const filesOff = await buildWithEvidence(false, fakeStorage, manualEnabled);
      onTestFinished(() => filesOff.close());
      head.mockClear();
      readUrl.mockClear();
      for (const [user, asSeller] of [
        [buyer, false],
        [seller, true],
      ] as const) {
        const response = await readEvidence(user, orderId, asSeller, filesOff);
        expect(response.statusCode).toBe(200);
        const evidence = response.json<{
          evidence: Array<{ type: string; previewUrl: string | null }>;
        }>().evidence;
        expect(evidence).toHaveLength(1);
        expect(evidence[0]).toMatchObject({ type: "receipt", previewUrl: null });
        expect(JSON.stringify(response.json())).not.toContain(storageKey);
      }
      expect(head).not.toHaveBeenCalled();
      expect(readUrl).not.toHaveBeenCalled();
      const missingScope = await readEvidence(buyer, 2147483647, false, filesOff);
      expect(missingScope.statusCode).toBe(404);
      expect(missingScope.json()).toEqual({ error: "not_found" });
    }
    const scanCases: Array<
      [
        string,
        {
          contentType: string;
          sizeBytes: number;
          scanStatus: "pending" | "clean" | "infected";
        } | null,
        boolean,
      ]
    > = [
      ["clean", { contentType: "image/png", sizeBytes: 100, scanStatus: "clean" }, true],
      ["pending", { contentType: "image/png", sizeBytes: 100, scanStatus: "pending" }, false],
      ["infected", { contentType: "image/png", sizeBytes: 100, scanStatus: "infected" }, false],
      ["missing", null, false],
      [
        "oversized",
        { contentType: "image/png", sizeBytes: 10 * 1024 * 1024 + 1, scanStatus: "clean" },
        false,
      ],
    ];
    for (const manualEnabled of [false, true]) {
      const filesOn = await buildWithEvidence(true, fakeStorage, manualEnabled);
      onTestFinished(() => filesOn.close());
      for (const [label, object, expectPreview] of scanCases) {
        if (object) {
          objects.set(storageKey, object);
        } else {
          objects.delete(storageKey);
        }
        head.mockClear();
        readUrl.mockClear();
        for (const [user, asSeller] of [
          [buyer, false],
          [seller, true],
        ] as const) {
          const response = await readEvidence(user, orderId, asSeller, filesOn);
          expect(response.statusCode, label).toBe(200);
          const evidence = response.json<{
            evidence: Array<{ type: string; previewUrl: string | null }>;
          }>().evidence;
          expect(evidence, label).toHaveLength(1);
          expect(evidence[0]?.type, label).toBe("receipt");
          if (expectPreview) {
            expect(evidence[0]?.previewUrl, label).toContain("x-amz-sig=get");
          } else {
            expect(evidence[0]?.previewUrl, label).toBeNull();
          }
        }
        expect(head, label).toHaveBeenCalledTimes(2);
        if (expectPreview) {
          expect(readUrl, label).toHaveBeenCalledTimes(2);
        } else {
          expect(readUrl, label).not.toHaveBeenCalled();
        }
      }
    }
    expect(remove).not.toHaveBeenCalled();
  });
  it("D1-SELF-PURCHASE keeps roles by endpoint without extra rights", async ({
    onTestFinished,
  }) => {
    const owner = await createSeller();
    const manualOrderId = await createOrder(
      owner,
      owner.shopId,
      "paid",
      manualDelivery("manual", "TRACK-SELF"),
    );
    const shipped = await call(owner, "POST", `/seller/orders/${manualOrderId}/ship`, {
      trackNumber: "TRACK-SELF",
    });
    expect(shipped.statusCode).toBe(200);
    expect(shipped.json().order.status).toBe("shipped");
    const buyerManual = await call(owner, "POST", `/orders/${manualOrderId}/deliver`);
    expect(buyerManual.statusCode).toBe(409);
    expect(buyerManual.json()).toEqual({ error: "buyer_confirm_unavailable" });
    expect(await count("order_status_events", manualOrderId)).toBe(1);
    expect(await count("order_status_events", manualOrderId, "AND actor_role = 'seller'")).toBe(1);

    await insertBuyerAcks(owner, manualOrderId);
    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const delivered = await call(
      owner,
      "POST",
      `/seller/orders/${manualOrderId}/deliver`,
      sellerDeliverBody({ evidenceRef: "TRACK-SELF" }),
      enabled,
    );
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    expect(await count("order_status_events", manualOrderId)).toBe(2);
    expect(await count("order_status_events", manualOrderId, "AND actor_role = 'seller'")).toBe(2);
    const buyerReplay = await call(owner, "POST", `/orders/${manualOrderId}/deliver`);
    expect(buyerReplay.statusCode).toBe(200);
    expect(await count("order_status_events", manualOrderId)).toBe(2);

    const carrierOrderId = await createOrder(
      owner,
      owner.shopId,
      "shipped",
      cdekDelivery("delivered"),
    );
    const buyerCarrier = await call(owner, "POST", `/orders/${carrierOrderId}/deliver`);
    expect(buyerCarrier.statusCode).toBe(200);
    expect(buyerCarrier.json().order.status).toBe("delivered");
    expect(await count("order_status_events", carrierOrderId)).toBe(1);
    expect(await count("order_status_events", carrierOrderId, "AND actor_role = 'buyer'")).toBe(1);
    const stranger = await createUser();
    const foreignCarrier = await call(stranger, "POST", `/orders/${carrierOrderId}/deliver`);
    expect(foreignCarrier.statusCode).toBe(404);
    expect(foreignCarrier.json()).toEqual({ error: "not_found" });
  });
  it("D1-MONEY-SNAPSHOT keeps payments, totals, items and delivery immutable across lifecycle", async ({
    onTestFinished,
  }) => {
    const carrier = await setup("shipped", cdekDelivery("delivered"));
    await insertSucceededPayment(carrier.seller.sellerId, carrier.orderId);
    const carrierBefore = await moneySnapshot(carrier.orderId);
    expect(carrierBefore.payments).toHaveLength(1);
    const confirmed = await call(carrier.buyer, "POST", `/orders/${carrier.orderId}/deliver`);
    expect(confirmed.statusCode).toBe(200);
    expect(await moneySnapshot(carrier.orderId)).toStrictEqual(carrierBefore);
    const confirmedReplay = await call(carrier.buyer, "POST", `/orders/${carrier.orderId}/deliver`);
    expect(confirmedReplay.statusCode).toBe(200);
    expect(await moneySnapshot(carrier.orderId)).toStrictEqual(carrierBefore);

    const { seller, buyer, orderId } = await setup("paid", manualDelivery("manual", "TRACK-MONEY"));
    await insertSucceededPayment(seller.sellerId, orderId);
    await insertBuyerAcks(buyer, orderId);
    const manualBefore = await moneySnapshot(orderId);
    expect(manualBefore.payments).toHaveLength(1);
    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "TRACK-MONEY",
    });
    expect(shipped.statusCode).toBe(200);
    const afterShip = await moneySnapshot(orderId);
    expect(afterShip.order).toStrictEqual(manualBefore.order);
    expect(afterShip.payments).toStrictEqual(manualBefore.payments);
    expect(afterShip.items).toStrictEqual(manualBefore.items);
    expect(afterShip.evidence).toStrictEqual(manualBefore.evidence);
    expect(afterShip.acknowledgments).toStrictEqual(manualBefore.acknowledgments);
    expect(afterShip.delivery.map((row) => omitFields(row, DELIVERY_DYNAMIC_OMIT))).toStrictEqual(
      manualBefore.delivery.map((row) => omitFields(row, DELIVERY_DYNAMIC_OMIT)),
    );
    expect(afterShip.delivery[0]?.status).toBe("seller_reported");

    const enabled = await buildWithEvidence(false, fakeStorage, true);
    onTestFinished(() => enabled.close());
    const body = sellerDeliverBody({ evidenceRef: "TRACK-MONEY" });
    const delivered = await call(
      seller,
      "POST",
      `/seller/orders/${orderId}/deliver`,
      body,
      enabled,
    );
    expect(delivered.statusCode).toBe(200);
    expect(delivered.json().order.status).toBe("delivered");
    const afterDeliver = await moneySnapshot(orderId);
    expect(afterDeliver.order).toStrictEqual(manualBefore.order);
    expect(afterDeliver.payments).toStrictEqual(manualBefore.payments);
    expect(afterDeliver.items).toStrictEqual(manualBefore.items);
    expect(
      afterDeliver.delivery.map((row) => omitFields(row, DELIVERY_DYNAMIC_OMIT)),
    ).toStrictEqual(manualBefore.delivery.map((row) => omitFields(row, DELIVERY_DYNAMIC_OMIT)));
    expect(afterDeliver.delivery[0]?.status).toBe("delivered");
    expect(
      afterDeliver.acknowledgments.slice(0, manualBefore.acknowledgments.length),
    ).toStrictEqual(manualBefore.acknowledgments);
    expect(afterDeliver.acknowledgments).toHaveLength(manualBefore.acknowledgments.length + 1);
    expect(afterDeliver.evidence).toHaveLength(manualBefore.evidence.length + 1);

    const deliveryEvents = await pool().query<{ status_code: string }>(
      `SELECT event.status_code
         FROM delivery_events event
         JOIN order_deliveries delivery ON delivery.id = event.delivery_id
        WHERE delivery.order_id = $1
        ORDER BY event.occurred_at, event.id`,
      [orderId],
    );
    expect(deliveryEvents.rows.map((row) => row.status_code)).toEqual([
      "seller_reported",
      "delivered",
    ]);
    const orderEvents = await pool().query<{
      from_status: string;
      to_status: string;
      actor_role: string;
    }>(
      `SELECT from_status, to_status, actor_role
         FROM order_status_events
        WHERE order_id = $1
        ORDER BY occurred_at, id`,
      [orderId],
    );
    expect(orderEvents.rows).toEqual([
      { from_status: "paid", to_status: "shipped", actor_role: "seller" },
      { from_status: "shipped", to_status: "delivered", actor_role: "seller" },
    ]);
    const snapshotBeforeReplay = await lifecycleSnapshot(orderId);
    const replay = await call(seller, "POST", `/seller/orders/${orderId}/deliver`, body, enabled);
    expect(replay.statusCode).toBe(200);
    expect(await lifecycleSnapshot(orderId)).toStrictEqual(snapshotBeforeReplay);
  });
  it("D3-LEGACY-MANUAL creates a manual track from a legacy paid order and rejects track abuse", async () => {
    const { seller, buyer, orderId } = await setup("paid");
    const trackBody = { trackNumber: "TRACK-LEGACY" };
    const noDelivery = await call(seller, "POST", `/seller/orders/${orderId}/ship`, trackBody);
    expect(noDelivery.statusCode).toBe(409);
    expect(noDelivery.json()).toEqual({ error: "shipment_required" });
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect(await deliveryRow(orderId)).toBeUndefined();
    expect(await count("order_status_events", orderId)).toBe(0);

    const invalidTrack = await call(seller, "PATCH", `/seller/orders/${orderId}/delivery`, {
      carrier: "Почта России",
      trackNumber: "bad track!!",
    });
    expect(invalidTrack.statusCode).toBe(400);
    expect(invalidTrack.json()).toEqual({ error: "invalid_request" });
    expect(await deliveryRow(orderId)).toBeUndefined();
    expect(await countDeliveryEvents(orderId)).toBe(0);

    const intruder = await createSeller();
    for (const user of [buyer, intruder]) {
      const foreign = await call(user, "PATCH", `/seller/orders/${orderId}/delivery`, {
        carrier: "Почта России",
        trackNumber: "TRACK-FOREIGN",
      });
      expect(foreign.statusCode).toBe(404);
      expect(foreign.json()).toEqual({ error: "not_found" });
    }
    expect(await deliveryRow(orderId)).toBeUndefined();
    expect(await countDeliveryEvents(orderId)).toBe(0);

    const manual = await call(seller, "PATCH", `/seller/orders/${orderId}/delivery`, {
      carrier: "Почта России",
      trackNumber: "TRACK-LEGACY",
    });
    expect(manual.statusCode).toBe(200);
    expect(manual.json().delivery).toMatchObject({
      provider: "manual",
      status: "manual",
      carrier: "Почта России",
      trackNumber: "TRACK-LEGACY",
    });
    expect((await deliveryRow(orderId))?.track_number).toBe("TRACK-LEGACY");
    expect(await countDeliveryEvents(orderId, "AND event.status_code = 'MANUAL'")).toBe(1);

    const mismatch = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(mismatch.statusCode).toBe(400);
    expect(mismatch.json()).toEqual({ error: "track_mismatch" });
    expect((await orderRow(orderId))?.status).toBe("paid");
    expect((await deliveryRow(orderId))?.status).toBe("manual");
    expect(await count("order_status_events", orderId)).toBe(0);

    const shipped = await call(seller, "POST", `/seller/orders/${orderId}/ship`, trackBody);
    expect(shipped.statusCode).toBe(200);
    expect(shipped.json().order.status).toBe("shipped");
    const shippedAt = shipped.json<{ order: { shippedAt: string } }>().order.shippedAt;
    expect((await deliveryRow(orderId))?.status).toBe("seller_reported");
    expect((await deliveryRow(orderId))?.track_number).toBe("TRACK-LEGACY");
    expect(await count("order_status_events", orderId)).toBe(1);
    expect(await countDeliveryEvents(orderId, "AND event.status_code = 'seller_reported'")).toBe(1);

    const secondPatch = await call(seller, "PATCH", `/seller/orders/${orderId}/delivery`, {
      carrier: "Почта России",
      trackNumber: "TRACK-NEW",
    });
    expect(secondPatch.statusCode).toBe(409);
    expect(secondPatch.json()).toEqual({ error: "delivery_not_paid" });
    expect((await deliveryRow(orderId))?.track_number).toBe("TRACK-LEGACY");
    expect(await countDeliveryEvents(orderId)).toBe(2);

    const replayMismatch = await call(seller, "POST", `/seller/orders/${orderId}/ship`, {
      trackNumber: "OTHER",
    });
    expect(replayMismatch.statusCode).toBe(400);
    expect(replayMismatch.json()).toEqual({ error: "track_mismatch" });
    expect((await orderRow(orderId))?.shipped_at?.toISOString()).toBe(shippedAt);
    expect(await count("order_status_events", orderId)).toBe(1);

    const replay = await call(seller, "POST", `/seller/orders/${orderId}/ship`, trackBody);
    expect(replay.statusCode).toBe(200);
    expect(replay.json<{ order: { shippedAt: string } }>().order.shippedAt).toBe(shippedAt);
    expect(await count("order_status_events", orderId)).toBe(1);
  });
});

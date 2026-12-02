import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const SCOPED = 10_000;
const OUTSIDE = 1_000;
const LIMIT = 20;
const WARMUP = 8;
const SAMPLES = 60;
const BUDGET_MS = 500;
const BASE = "http://127.0.0.1:33093";
const SUBJECT_SLUG = "e2e-pagination-perf";

assert(!existsSync(".env"), "run from the worktree root without a .env");
const dbUrl = new URL(process.env.DATABASE_URL);
assert(
  /^postgres(ql)?:$/.test(dbUrl.protocol) &&
    dbUrl.hostname === "127.0.0.1" &&
    dbUrl.port &&
    dbUrl.port !== "5432" &&
    dbUrl.port !== "55471" &&
    dbUrl.pathname === "/pagination_perf" &&
    !dbUrl.search,
  "use a dedicated empty local pagination_perf database on a separate port",
);
for (const key of ["PAYMENTS_PROVIDER", "DELIVERY_PROVIDER", "S3_ENDPOINT"]) {
  assert(!process.env[key], `${key} must be unset in the local test contour`);
}
Object.assign(process.env, {
  NODE_ENV: "test",
  SMS_PROVIDER: "dev",
  JWT_SECRET: randomBytes(32).toString("hex"),
  OTP_SECRET: randomBytes(32).toString("hex"),
  MANUAL_DELIVERY_API_ENABLED: "false",
  MANUAL_EVIDENCE_FILES_ENABLED: "false",
  PAYMENTS_FAKE_ENABLED: "false",
  DELIVERY_LIVE_PII: "false",
});

const importBuilt = (path) => import(pathToFileURL(resolve(path)).href);
const { buildApp } = await importBuilt("apps/api/dist/app.js");
const { requireDb, requirePool } = await importBuilt("apps/api/dist/db/client.js");
const { OrderListResponseSchema } = await importBuilt("packages/shared/dist/index.js");
const pool = requirePool();
const app = buildApp();

async function post(path, data, expected, cookie) {
  const response = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie && { cookie }) },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
  assert.equal(response.status, expected, path);
  return { body: await response.json(), cookie: response.headers.getSetCookie()[0]?.split(";")[0] };
}

async function login(seq) {
  const phone = `+7999${String(seq).padStart(7, "0")}`;
  const { body } = await post("/auth/request-code", { phone }, 200);
  assert.equal(typeof body.devCode, "string", "dev OTP missing");
  const verified = await post("/auth/verify-code", { phone, code: body.devCode }, 200);
  assert(verified.cookie, "local session cookie missing");
  return { cookie: verified.cookie, id: verified.body.user.id, phone };
}

async function seedOrders(buyer, shopId, size) {
  // Equal timestamps in groups of three exercise the ID tie-break, with
  // microsecond steps between groups. All child rows are synthetic.
  const { rows } = await pool.query(
    `WITH seeded AS (
       INSERT INTO orders
         (buyer_user_id, shop_id, total_kopecks, buyer_phone, client_checkout_id, created_at)
       SELECT $1, $2, 100000, $3, gen_random_uuid(),
              '2026-01-01T00:00:00Z'::timestamptz + (n / 3) * interval '1 microsecond'
       FROM generate_series(1, $4::int) AS series(n)
       ORDER BY n
       RETURNING id, created_at
     ), items AS (
       INSERT INTO order_items (order_id, name, price_kopecks, quantity)
       SELECT id, 'E2E товар', 100000, 1 FROM seeded
     ), deliveries AS (
       INSERT INTO order_deliveries
         (order_id, provider, city_code, city_name, point_code, point_address, recipient_name,
          recipient_phone, price_kopecks)
       SELECT id, 'fake', 1, 'Тестовый город', 'TEST', 'Тестовый пункт',
              'Иван Тестов', $3, 0 FROM seeded
     )
     SELECT id FROM seeded ORDER BY created_at DESC, id DESC`,
    [buyer.id, shopId, buyer.phone, size],
  );
  assert.equal(rows.length, size);
  return rows.map(({ id }) => id);
}

async function readPage(path, cookie, cursor) {
  const url = new URL(BASE + path);
  url.searchParams.set("limit", String(LIMIT));
  if (cursor) url.searchParams.set("cursor", cursor);
  const started = performance.now();
  const response = await fetch(url, { headers: { cookie }, signal: AbortSignal.timeout(10_000) });
  const body = await response.text();
  const elapsedMs = performance.now() - started;
  assert.equal(response.status, 200, path);
  return {
    elapsedMs,
    status: response.status,
    page: OrderListResponseSchema.parse(JSON.parse(body)),
  };
}

function assertPage(page, expectedIds) {
  assert.equal(page.total, SCOPED);
  assert.deepEqual(
    page.orders.map(({ id }) => id),
    expectedIds,
  );
  assert.match(page.nextCursor, /^[A-Za-z0-9_-]+$/);
  assert(
    page.orders.every(
      ({ shop, items, delivery, status }) =>
        shop.slug === SUBJECT_SLUG &&
        items.length === 1 &&
        delivery?.provider === "fake" &&
        status === "new",
    ),
    "incorrect order, scope, or batch-loaded children",
  );
}

async function measure(path, variant, cookie, cursor, expectedIds) {
  const samples = [];
  const statusCounts = {};
  for (let i = -WARMUP; i < SAMPLES; i++) {
    const { page, elapsedMs, status } = await readPage(path, cookie, cursor);
    assertPage(page, expectedIds);
    if (i >= 0) {
      samples.push(elapsedMs);
      statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    }
  }
  const p95 = [...samples].sort((a, b) => a - b)[Math.ceil(SAMPLES * 0.95) - 1];
  const rounded = (n) => Number(n.toFixed(3));
  console.log(
    JSON.stringify({
      path,
      variant,
      warmup: WARMUP,
      n: SAMPLES,
      statusCounts,
      validated: {
        total: SCOPED,
        limit: LIMIT,
        firstId: expectedIds[0],
        lastId: expectedIds.at(-1),
      },
      p95_ms: rounded(p95),
      max_ms: rounded(Math.max(...samples)),
      samples_ms: samples.map(rounded),
    }),
  );
  return p95 <= BUDGET_MS;
}

async function explain(path, variant, cookie, cursor, expectedIds) {
  // Only for the untimed diagnostic request: capture exactly what the real
  // route sends through Drizzle; never log auth or unrelated SQL.
  const session = requireDb().session;
  const logger = session.logger;
  const statements = [];
  session.logger = {
    logQuery(text, values) {
      if (text.startsWith("select ") && text.includes(' from "orders" ')) {
        statements.push({ text, values });
      }
    },
  };
  try {
    assertPage((await readPage(path, cookie, cursor)).page, expectedIds);
  } finally {
    session.logger = logger;
  }
  assert.equal(statements.length, 2, "expected actual count and list statements");
  assert.match(statements[0].text, /count\(\*\)/);
  assert.match(statements[1].text, /order by .*"created_at" desc.*"id" desc limit/);
  assert.equal(statements[1].text.includes("::timestamptz"), Boolean(cursor));
  let indexed = true;
  for (const [i, { text, values }] of statements.entries()) {
    const result = await pool.query(`EXPLAIN (ANALYZE, BUFFERS) ${text}`, values);
    const plan = result.rows.map((row) => row["QUERY PLAN"]).join("\n");
    const ordersSeqScan = /\bSeq Scan on orders\b/.test(plan);
    const ordersIndex =
      /\b(?:Index (?:Only )?Scan(?: Backward)? using \S+ on orders|Bitmap Index Scan on orders_\S+)\b/.test(
        plan,
      );
    indexed &&= ordersIndex && !ordersSeqScan;
    console.log(`\n${path} ${variant} ${i === 0 ? "count" : "keyset"}`);
    console.log(text);
    console.log(`Bindings: ${JSON.stringify(values)}`);
    console.log(plan);
    console.log(`ordersSeqScan=${ordersSeqScan} ordersIndex=${ordersIndex}`);
  }
  return indexed;
}

try {
  const {
    rows: [setup],
  } = await pool.query(`
    SELECT version(), current_database(),
           (SELECT count(*)::int FROM users) AS users,
           (SELECT count(*)::int FROM orders) AS orders`);
  assert.equal(setup.current_database, "pagination_perf");
  assert.match(setup.version, /^PostgreSQL 18\./);
  assert.equal(setup.users, 0, "use a freshly migrated database");
  assert.equal(setup.orders, 0, "use a freshly migrated database");
  await app.listen({ host: "127.0.0.1", port: Number(new URL(BASE).port) });
  const health = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(10_000) });
  assert.equal(health.status, 200);
  assert.equal((await health.json()).smsProvider, "dev");
  console.log(setup.version);
  console.log(`Node ${process.version}; PG ${dbUrl.port}; ${BASE}; dev SMS; flags off`);
  console.log("Warm loopback HTTP, 1 in-flight request, body transfer included; no browser/verify");

  const buyer = await login(1);
  const seller = await login(2);
  const other = await login(3);
  const shop = await post(
    "/seller/shop",
    { name: "E2E магазин", slug: SUBJECT_SLUG },
    201,
    seller.cookie,
  );
  const otherShop = await post(
    "/seller/shop",
    { name: "Другой E2E магазин", slug: "e2e-pagination-outside" },
    201,
    other.cookie,
  );
  const expected = await seedOrders(buyer, shop.body.shop.id, SCOPED);
  await seedOrders(other, otherShop.body.shop.id, OUTSIDE);
  await pool.query("VACUUM (ANALYZE) orders, order_items, order_deliveries, users, shops, sellers");
  const { rows: settings } = await pool.query(`
    SELECT name, setting, unit FROM pg_settings
    WHERE name IN ('enable_seqscan', 'enable_indexscan', 'enable_indexonlyscan', 'enable_bitmapscan',
                   'work_mem', 'random_page_cost', 'effective_cache_size', 'shared_buffers',
                   'max_parallel_workers_per_gather')
    ORDER BY name`);
  console.log(
    JSON.stringify({
      scoped: SCOPED,
      outside: OUTSIDE,
      itemsPerOrder: 1,
      deliveriesPerOrder: 1,
      settings,
    }),
  );

  let httpBudgetMet = true;
  let ordersIndexed = true;
  const cases = [];
  for (const [path, { cookie }] of [
    ["/orders/mine", buyer],
    ["/seller/orders", seller],
  ]) {
    const { page } = await readPage(path, cookie, null);
    assertPage(page, expected.slice(0, LIMIT));
    cases.push(
      [path, "first", cookie, null, expected.slice(0, LIMIT)],
      [path, "next", cookie, page.nextCursor, expected.slice(LIMIT, 2 * LIMIT)],
    );
  }
  for (const args of cases) httpBudgetMet = (await measure(...args)) && httpBudgetMet;
  for (const args of cases) ordersIndexed = (await explain(...args)) && ordersIndexed;
  console.log(JSON.stringify({ httpBudgetMs: BUDGET_MS, httpBudgetMet, ordersIndexed }));
  // Exit 2 distinguishes a completed run with an unmet budget/plan gate.
  if (!httpBudgetMet || !ordersIndexed) process.exitCode = 2;
} finally {
  await app.close();
  await pool.end();
}

import { randomUUID } from "node:crypto";
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testDatabaseUrl = process.env.DATABASE_URL_TEST;
const describeWithDb = testDatabaseUrl ? describe : describe.skip;
const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

function assertTestDatabase(connectionString: string): void {
  const databaseName = decodeURIComponent(new URL(connectionString).pathname);
  if (!databaseName.includes("_test")) {
    throw new Error('DATABASE_URL_TEST must point to a database whose name contains "_test"');
  }
}

let admin: Pool | undefined;
let databaseName: string | undefined;
let databaseUrl: string;
let tempMigrations: string | undefined;

const DATABASE_CLOSE_TIMEOUT_MS = 10_000;

/**
 * pg-pool resolves end() before the server has closed the client sockets, so
 * an immediate terminate/DROP can race a disconnecting client and surface an
 * unhandled 57P01. Wait for the observable state (no backends for this test
 * database) before dropping it.
 */
async function waitForNoDatabaseConnections(pool: Pool, name: string): Promise<void> {
  const deadline = Date.now() + DATABASE_CLOSE_TIMEOUT_MS;
  for (;;) {
    const result = await pool.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = $1",
      [name],
    );
    const count = result.rows[0]?.count ?? 0;
    if (count === 0) {
      return;
    }
    if (Date.now() >= deadline) {
      throw new Error(`database ${name} still has ${count} open connection(s) after pool.end()`);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

async function applyPendingLifecycleMigration(pool: Pool): Promise<string> {
  const files = await readdir(migrationsFolder);
  const lifecycleFile = files.find((file) => file.startsWith("0007_") && file.endsWith(".sql"));
  if (!lifecycleFile) {
    throw new Error("drizzle/0007_*.sql is missing");
  }
  const sql = await readFile(join(migrationsFolder, lifecycleFile), "utf8");
  expect(sql).not.toMatch(/^\s*(INSERT|UPDATE|DELETE)\b/im);
  expect(sql).not.toMatch(/DEFAULT\s+'(shipped|delivered|seller_reported)'/i);
  expect(sql).toMatch(/status"::text/);
  expect(sql).toMatch(/from_status"::text/);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim().length > 0) {
        await client.query(statement);
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return sql;
}

async function enumLabels(pool: Pool, type: string): Promise<string[]> {
  const result = await pool.query<{ label: string }>(
    `SELECT e.enumlabel AS label
       FROM pg_enum e
       JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = $1
      ORDER BY e.enumsortorder`,
    [type],
  );
  return result.rows.map((row) => row.label);
}

describeWithDb("order lifecycle migration 0007 on PG18", () => {
  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }
    assertTestDatabase(testDatabaseUrl);
    admin = new Pool({ connectionString: testDatabaseUrl });
    databaseName = `lifecycle_${randomUUID().replaceAll("-", "")}_test`;
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    const url = new URL(testDatabaseUrl);
    url.pathname = `/${databaseName}`;
    databaseUrl = url.toString();

    // Upgrade a database that already has orders: apply 0000–0006, insert a
    // paid order, then apply 0007 in one transaction exactly like Drizzle does.
    tempMigrations = await mkdtemp(join(tmpdir(), "lifecycle-migrations-"));
    await cp(migrationsFolder, tempMigrations, { recursive: true });
    const journalPath = join(tempMigrations, "meta", "_journal.json");
    const journal = JSON.parse(await readFile(journalPath, "utf8")) as {
      entries: Array<{ idx: number }>;
    };
    journal.entries = journal.entries.filter((entry) => entry.idx <= 6);
    await writeFile(journalPath, JSON.stringify(journal));
  });

  afterAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }
    try {
      if (admin && databaseName) {
        await waitForNoDatabaseConnections(admin, databaseName);
        await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      }
    } finally {
      if (admin) {
        await admin.end();
      }
      if (tempMigrations) {
        await rm(tempMigrations, { recursive: true, force: true });
      }
    }
  });

  it("keeps existing orders and adds lifecycle columns, values, events and checks", async () => {
    if (!tempMigrations) {
      throw new Error("migration fixture is not initialized");
    }
    const pool = new Pool({ connectionString: databaseUrl });
    try {
      await migrate(drizzle(pool), { migrationsFolder: tempMigrations });
      const user = await pool.query<{ id: number }>(
        "INSERT INTO users (phone) VALUES ('legacy-test-user') RETURNING id",
      );
      const seller = await pool.query<{ id: number }>(
        "INSERT INTO sellers (display_name) VALUES ('Тестовый продавец') RETURNING id",
      );
      const shop = await pool.query<{ id: number }>(
        "INSERT INTO shops (seller_id, slug, name) VALUES ($1, 'legacy-shop', 'Тестовый магазин') RETURNING id",
        [seller.rows[0]?.id],
      );
      const order = await pool.query<{ id: number }>(
        `INSERT INTO orders (buyer_user_id, shop_id, status, total_kopecks, buyer_phone, client_checkout_id)
         VALUES ($1, $2, 'paid', 100000, 'legacy-test-phone', $3) RETURNING id`,
        [user.rows[0]?.id, shop.rows[0]?.id, randomUUID()],
      );
      const orderId = order.rows[0]?.id as number;
      const delivery = await pool.query<{ id: number }>(
        `INSERT INTO order_deliveries
           (order_id, provider, status, city_code, city_name, point_code, point_address,
            recipient_name, recipient_phone, price_kopecks, carrier, track_number)
         VALUES ($1, 'manual', 'manual', 0, 'legacy-city', 'manual', 'legacy-address',
                 'Иван Тестов', 'legacy-test-phone', 0, 'СДЭК', 'TRACK-1')
         RETURNING id`,
        [orderId],
      );
      const deliveryId = delivery.rows[0]?.id as number;

      await applyPendingLifecycleMigration(pool);

      expect(await enumLabels(pool, "order_status")).toEqual([
        "new",
        "payment_pending",
        "paid",
        "shipped",
        "delivered",
      ]);
      expect(await enumLabels(pool, "delivery_status")).toContain("seller_reported");

      const columns = await pool.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('orders', 'order_status_events', 'order_manual_evidence', 'order_terms_acknowledgments')
            AND column_name IN ('shipped_at', 'delivered_at', 'from_status', 'to_status', 'actor_role', 'storage_key', 'terms_hash', 'retention_until')`,
      );
      expect(columns.rows.map((row) => row.column_name).sort()).toEqual([
        "actor_role",
        "delivered_at",
        "from_status",
        "retention_until",
        "shipped_at",
        "storage_key",
        "terms_hash",
        "to_status",
      ]);

      const constraints = await pool.query<{ conname: string }>(
        "SELECT conname FROM pg_constraint WHERE conname LIKE 'orders_lifecycle%'",
      );
      expect(constraints.rows.map((row) => row.conname)).toEqual(
        expect.arrayContaining([
          "orders_lifecycle_timestamps_check",
          "orders_lifecycle_time_order_check",
        ]),
      );

      const legacy = await pool.query<{
        status: string;
        shipped_at: Date | null;
        delivered_at: Date | null;
      }>("SELECT status, shipped_at, delivered_at FROM orders WHERE id = $1", [orderId]);
      expect(legacy.rows[0]).toEqual({ status: "paid", shipped_at: null, delivered_at: null });

      await pool.query("UPDATE orders SET status = 'shipped', shipped_at = now() WHERE id = $1", [
        orderId,
      ]);
      const event = await pool.query<{ id: number }>(
        `INSERT INTO order_status_events (order_id, from_status, to_status, actor_role, actor_user_id)
         VALUES ($1, 'paid', 'shipped', 'seller', $2) RETURNING id`,
        [orderId, user.rows[0]?.id],
      );
      expect(event.rows[0]?.id).toBeGreaterThan(0);

      await expect(
        pool.query(
          `INSERT INTO order_status_events (order_id, from_status, to_status, actor_role, actor_user_id)
           VALUES ($1, 'paid', 'shipped', 'seller', $2)`,
          [orderId, user.rows[0]?.id],
        ),
      ).rejects.toMatchObject({ code: "23505" });
      await expect(
        pool.query(
          `INSERT INTO order_status_events (order_id, from_status, to_status, actor_role, actor_user_id)
           VALUES ($1, 'paid', 'delivered', 'seller', $2)`,
          [orderId, user.rows[0]?.id],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        pool.query("UPDATE orders SET status = 'delivered' WHERE id = $1", [orderId]),
      ).rejects.toMatchObject({ code: "23514" });

      const evidenceSha = (value: number) => value.toString(16).padStart(64, "0");
      const insertEvidence = (
        type: string,
        storageKey: string | null,
        sha256: string,
        withFile = true,
      ) =>
        pool.query(
          `INSERT INTO order_manual_evidence
             (order_id, delivery_id, type, storage_key, content_type, size_bytes, sha256, actor_user_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            orderId,
            deliveryId,
            type,
            storageKey,
            withFile ? "image/png" : null,
            withFile ? 1024 : null,
            sha256,
            user.rows[0]?.id,
          ],
        );

      await expect(
        insertEvidence("receipt", `manual-evidence/${orderId}/receipt.png`, evidenceSha(1)),
      ).resolves.toBeDefined();
      await expect(insertEvidence("track", null, evidenceSha(2), false)).resolves.toBeDefined();
      await expect(
        insertEvidence(
          "receipt",
          `https://s3.example/manual-evidence/${orderId}/receipt.png`,
          evidenceSha(3),
        ),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        insertEvidence("receipt", `manual-evidence/${orderId}/../receipt.png`, evidenceSha(4)),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        insertEvidence("receipt", `manual-evidence/${orderId + 1}/receipt.png`, evidenceSha(5)),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        insertEvidence("track", `manual-evidence/${orderId}/track.txt`, evidenceSha(6), false),
      ).rejects.toMatchObject({ code: "23514" });

      const insertAck = (party: string, scope: string, termsHash: string, version = "v1") =>
        pool.query(
          `INSERT INTO order_terms_acknowledgments
             (order_id, party, user_id, scope, terms_version, terms_hash)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [orderId, party, user.rows[0]?.id, scope, version, termsHash],
        );
      await expect(insertAck("buyer", "platform_role", evidenceSha(7))).resolves.toBeDefined();
      await expect(insertAck("buyer", "platform_role", evidenceSha(8))).rejects.toMatchObject({
        code: "23505",
      });
      await expect(insertAck("admin", "platform_role", evidenceSha(9))).rejects.toMatchObject({
        code: "23514",
      });
      await expect(insertAck("buyer", "unknown_scope", evidenceSha(10))).rejects.toMatchObject({
        code: "23514",
      });
      await expect(insertAck("buyer", "seller_terms", "short")).rejects.toMatchObject({
        code: "23514",
      });
    } finally {
      await pool.end();
    }
  });
});

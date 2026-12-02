import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const root = realpathSync(fileURLToPath(new URL("../../../../../../", import.meta.url)));
assert(process.platform === "linux" && process.cwd() === root, "run from the Linux worktree root");
assert.equal(process.argv.length, 2, "this runner accepts no target URL, DB or CLI override");
for (const file of [
  ".env",
  ...["", ".local", ".production", ".production.local"].map((s) => `apps/web/.env${s}`),
]) {
  assert(!existsSync(file), `refusing a worktree with ${file}`);
}

// Do not inherit DATABASE_URL, provider credentials, proxy, Vite flags,
// NODE_OPTIONS, Playwright base URL or any user-selected endpoint.
const cleanEnv = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "C.UTF-8" };
const pgBin = execFileSync("pg_config", ["--bindir"], { env: cleanEnv, encoding: "utf8" }).trim();
assert.match(
  execFileSync(join(pgBin, "postgres"), ["--version"], { env: cleanEnv, encoding: "utf8" }),
  /^postgres \(PostgreSQL\) 18\./,
);
const work = mkdtempSync(join(root, "node_modules", ".s52-")); // 0700, ignored
// /proc alias keeps both Unix socket paths below sockaddr_un's path limit.
const socketDir = `/proc/${process.pid}/cwd/node_modules/${basename(work)}`;
const controlPath = `${socketDir}/control`;
const pgData = join(work, "pg");
const dbName = "pagination_browser";
const pgPort = "55472"; // Unix socket filename only; no TCP listener.
const pgUser = "pagination_lab";
const dbUrl = new URL(`postgresql://${pgUser}@localhost/${dbName}`);
dbUrl.searchParams.set("host", socketDir);
dbUrl.searchParams.set("port", pgPort);
const apiEnv = {
  ...cleanEnv,
  NODE_ENV: "test",
  DATABASE_URL: dbUrl.href,
  SMS_PROVIDER: "dev",
  JWT_SECRET: randomBytes(32).toString("hex"),
  OTP_SECRET: randomBytes(32).toString("hex"),
};
const viteFlags = {
  VITE_BUYER_CONFIRM_DELIVERED_ENABLED: "false",
  VITE_MANUAL_DELIVERY_ACK_ENABLED: "false",
  VITE_SELLER_DELIVER_ACTIONS_ENABLED: "false",
  VITE_MANUAL_EVIDENCE_FILES_ENABLED: "false",
};

const live = new Set();
let interrupted = false;
let api, pool, preview, control, testRun;
function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  try {
    // pnpm and Vite/Playwright belong to the same managed process group.
    process.kill(-child.pid, "SIGTERM");
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    interrupted = true;
    for (const child of live) stop(child);
  });
}

function command(file, args, env = cleanEnv, capture = false) {
  assert(!interrupted, "interrupted");
  const child = spawn(file, args, {
    env,
    detached: true,
    stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
  });
  live.add(child);
  const finished = once(child, "exit").finally(() => live.delete(child));
  // The caller awaits this or monitors it alongside the browser.
  void finished.catch(() => {});
  return { child, finished };
}

async function run(file, args, env) {
  const [code, signal] = await command(file, args, env).finished;
  console.log(`${basename(file)} ${basename(args[0])} exit=${code ?? signal}`);
  assert.equal(code, 0, `${basename(file)} ${args[0]} failed (${signal ?? code})`);
}

async function previewAddress(proc) {
  const deadline = AbortSignal.timeout(20_000);
  const ready = onceLine(proc.child.stdout, deadline);
  return Promise.race([
    ready,
    proc.finished.then(([code, signal]) => {
      throw new Error(`preview stopped (${signal ?? code})`);
    }),
  ]);
}

function onceLine(stream, signal) {
  return new Promise((resolve, reject) => {
    let tail = "";
    signal.addEventListener("abort", () => reject(new Error("preview did not bind")), {
      once: true,
    });
    stream.setEncoding("utf8").on("data", (chunk) => {
      process.stdout.write(chunk);
      if (tail === null) return;
      tail = stripVTControlCharacters(tail + chunk);
      const match = /Local:\s+(http:\/\/127\.0\.0\.1:\d+)\/\s*\n/.exec(tail);
      if (match) {
        tail = null;
        resolve(match[1]);
      } else {
        tail = tail.slice(-1024);
      }
    });
  });
}

try {
  console.log("$ pnpm build (clean env, lifecycle flags off)");
  await run("pnpm", ["build"], { ...cleanEnv, ...viteFlags });
  await run(join(pgBin, "initdb"), [
    "-D",
    pgData,
    "-U",
    pgUser,
    "--auth-local=trust",
    "--auth-host=reject",
    "--no-locale",
    "--encoding=UTF8",
    "--no-instructions",
  ]);
  await run(join(pgBin, "pg_ctl"), [
    "-D",
    pgData,
    "-w",
    "-l",
    join(work, "postgres.log"),
    "-o",
    `-c listen_addresses= -p ${pgPort} -k ${socketDir} -c unix_socket_permissions=0700`,
    "start",
  ]);
  await run(join(pgBin, "createdb"), ["-h", socketDir, "-p", pgPort, "-U", pgUser, dbName]);
  console.log("$ pnpm db:migrate (private Unix socket only)");
  await run("pnpm", ["db:migrate"], apiEnv);

  // Load the actual API under exactly the same config as the migration.
  for (const name of Object.keys(process.env)) delete process.env[name];
  Object.assign(process.env, apiEnv);
  const { buildApp } = await import("../../../../../../apps/api/dist/app.js");
  const { env, deliverySettings, paymentsSettings, evidenceStorageSettings } =
    await import("../../../../../../apps/api/dist/env.js");
  const { requirePool } = await import("../../../../../../apps/api/dist/db/client.js");
  assert.equal(env.DATABASE_URL, dbUrl.href);
  assert.equal(env.NODE_ENV, "test");
  assert.equal(env.SMS_PROVIDER, "dev");
  assert.equal(deliverySettings, null);
  assert.equal(paymentsSettings, null);
  assert.equal(evidenceStorageSettings, null);
  assert(!env.MANUAL_DELIVERY_API_ENABLED && !env.MANUAL_EVIDENCE_FILES_ENABLED);
  pool = requirePool();
  const {
    rows: [db],
  } = await pool.query(`
    SELECT version(), current_database(), current_setting('data_directory') AS data_directory,
      (inet_server_addr() IS NULL AND current_setting('listen_addresses') = '') AS socket_only,
      (SELECT count(*)::int FROM users) AS users, (SELECT count(*)::int FROM orders) AS orders`);
  assert.match(db.version, /^PostgreSQL 18\./);
  assert.equal(db.current_database, dbName);
  assert.equal(db.data_directory, pgData);
  assert(db.socket_only);
  assert(db.users === 0 && db.orders === 0);
  console.log("Managed DB: PostgreSQL 18, new cluster, private Unix socket, empty users/orders");
  console.log("Effective API settings: dev SMS; payment, delivery, S3 and lifecycle flags off");

  const traffic = { otp: 0, checkout: 0, delivery: 0 };
  api = buildApp();
  api.addHook("onRequest", async ({ url, method }) => {
    if (method === "POST" && url === "/auth/request-code") traffic.otp++;
    if (method === "POST" && url === "/checkout") traffic.checkout++;
    if (/^\/delivery(?:\/|[?]|$)/.test(url)) traffic.delivery++;
  });
  await api.listen({ host: "127.0.0.1", port: 0 });
  const apiPort = api.server.address().port;
  console.log(`Managed API: 127.0.0.1:${apiPort}`);
  console.log("$ pnpm preview --port 0 --config <task evidence>/preview.config.mjs");
  preview = command(
    "pnpm",
    [
      "preview",
      "--port",
      "0",
      "--config",
      fileURLToPath(new URL("./preview.config.mjs", import.meta.url)),
    ],
    { ...cleanEnv, GATES_API_PORT: String(apiPort), NO_COLOR: "1" },
    true,
  );
  const baseURL = await previewAddress(preview);

  const token = randomBytes(32).toString("hex");
  control = createServer((socket) => {
    socket.setEncoding("utf8");
    socket.on("error", () => socket.destroy());
    socket.setTimeout(2_000, () => socket.destroy());
    let data = "";
    socket.on("data", (chunk) => {
      data += chunk;
      if (data === `${token}\n`) socket.end(baseURL);
      else if (data.length >= 65 || data.includes("\n")) socket.destroy();
    });
  });
  control.listen(controlPath);
  await once(control, "listening");
  console.log("Managed preflight: live private control socket bound to this preview");
  console.log(
    "$ pnpm --filter @localhand/web exec playwright test --config playwright.orders-pagination.config.ts",
  );
  testRun = command(
    "pnpm",
    [
      "--filter",
      "@localhand/web",
      "exec",
      "playwright",
      "test",
      "--config",
      "playwright.orders-pagination.config.ts",
    ],
    {
      ...cleanEnv,
      PLAYWRIGHT_BASE_URL: baseURL,
      PAGINATION_CONTROL_SOCKET: controlPath,
      PAGINATION_CONTROL_TOKEN: token,
    },
  );
  const [code, signal] = await Promise.race([
    testRun.finished,
    preview.finished.then(() => {
      throw new Error("managed preview exited during tests");
    }),
  ]);
  console.log(`Playwright exit=${code ?? signal}; API requests ${JSON.stringify(traffic)}`);
  assert.equal(code, 0, "pagination Playwright suite failed");
  assert(traffic.otp > 0 && traffic.checkout > 0 && traffic.delivery === 0);
} finally {
  control?.close();
  for (const proc of [testRun, preview]) {
    stop(proc?.child);
    await proc?.finished.catch(() => {});
  }
  await api?.close();
  await pool?.end();
  if (existsSync(join(pgData, "postmaster.pid"))) {
    execFileSync(join(pgBin, "pg_ctl"), ["-D", pgData, "-m", "fast", "-w", "stop"], {
      env: cleanEnv,
      stdio: "inherit",
    });
  }
  rmSync(work, { recursive: true, force: true });
}

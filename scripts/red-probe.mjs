#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rawFiles = process.argv.slice(2).filter(Boolean);
const FAILURE_MARKER = "RED_PROBE_TEST_FAILURE";

function failInfra(message, code = 3) {
  console.error(`red-probe: ${message}`);
  process.exit(code);
}

if (rawFiles.length === 0) {
  failInfra("no test files supplied (expected {files} from crew-loop)", 2);
}

if (!existsSync(resolve(root, "node_modules"))) {
  const install = spawnSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], {
    cwd: root,
    stdio: "inherit",
  });
  if (install.error || install.status !== 0) {
    failInfra(`pnpm install failed (status ${String(install.status)})`, 3);
  }
}

const packagePrefixes = [
  ["apps/api/", "apps/api"],
  ["apps/web/", "apps/web"],
  ["packages/shared/", "packages/shared"],
  ["packages/i18n/", "packages/i18n"],
];
const groups = new Map();
const nodeTests = [];

for (const raw of rawFiles) {
  const abs = resolve(root, raw);
  if (!existsSync(abs)) failInfra(`test file does not exist: ${raw}`, 2);
  const rel = relative(root, abs).replaceAll("\\", "/");
  if (rel.startsWith("scripts/") && rel.endsWith(".test.mjs")) {
    nodeTests.push(rel);
    continue;
  }
  if (rel.startsWith("apps/web/e2e/")) {
    continue;
  }
  const matched = packagePrefixes.find(([prefix]) => rel.startsWith(prefix));
  if (!matched) failInfra(`unsupported test path ${rel}`, 2);
  const [prefix, pkgDir] = matched;
  const pkgJson = JSON.parse(readFileSync(resolve(root, pkgDir, "package.json"), "utf8"));
  const pkgName = pkgJson.name;
  if (!groups.has(pkgName)) groups.set(pkgName, { pkgDir, files: [] });
  groups.get(pkgName).files.push(rel.slice(prefix.length));
}

if (groups.size === 0 && nodeTests.length === 0) {
  failInfra("no supported unit test files in input (browser e2e is a separate gate)", 2);
}

if (groups.size > 0) {
  for (const workspace of ["@localhand/shared", "@localhand/i18n"]) {
    const build = spawnSync("pnpm", ["--filter", workspace, "build"], {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    });
    if (build.error || build.status !== 0) {
      failInfra(`workspace build failed for ${workspace}`, 3);
    }
  }
  for (const [, { pkgDir }] of groups) {
    if (!existsSync(resolve(root, pkgDir, "node_modules/.bin/vitest"))) {
      failInfra(`vitest binary missing in ${pkgDir}`, 3);
    }
  }
}

let testFailed = false;
for (const [pkgName, { files }] of groups) {
  const result = spawnSync("pnpm", ["--filter", pkgName, "exec", "vitest", "run", ...files], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) failInfra(`vitest failed to start for ${pkgName}: ${String(result.error)}`, 3);
  if (result.status !== 0) testFailed = true;
}
if (nodeTests.length > 0) {
  const result = spawnSync("node", ["--test", ...nodeTests], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) failInfra(`node --test failed to start: ${String(result.error)}`, 3);
  if (result.status !== 0) testFailed = true;
}

if (testFailed) {
  console.error(FAILURE_MARKER);
  process.exit(1);
}
process.exit(0);

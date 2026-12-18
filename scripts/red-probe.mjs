#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rawFiles = process.argv.slice(2).filter(Boolean);
if (rawFiles.length === 0) {
  console.error("red-probe: no test files supplied (expected {files} from crew-loop)");
  process.exit(2);
}

if (!existsSync(resolve(root, "node_modules"))) {
  const install = spawnSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], {
    cwd: root,
    stdio: "inherit",
  });
  if (install.status !== 0) process.exit(install.status ?? 1);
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
  const rel = relative(root, resolve(root, raw)).replaceAll("\\", "/");
  if (rel.startsWith("scripts/") && rel.endsWith(".test.mjs")) {
    nodeTests.push(rel);
    continue;
  }
  if (rel.startsWith("apps/web/e2e/")) {
    // Browser specs run through the Playwright gate, not vitest RED probe.
    continue;
  }
  const matched = packagePrefixes.find(([prefix]) => rel.startsWith(prefix));
  if (!matched) {
    console.error(`red-probe: unsupported test path ${rel}`);
    process.exit(2);
  }
  const [prefix, pkgDir] = matched;
  const pkgJson = JSON.parse(readFileSync(resolve(root, pkgDir, "package.json"), "utf8"));
  const pkgName = pkgJson.name;
  if (!groups.has(pkgName)) groups.set(pkgName, { pkgDir, files: [] });
  groups.get(pkgName).files.push(rel.slice(prefix.length));
}

let exitCode = 0;
for (const [pkgName, { files }] of groups) {
  const result = spawnSync("pnpm", ["--filter", pkgName, "exec", "vitest", "run", ...files], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) exitCode = result.status ?? 1;
}
if (nodeTests.length > 0) {
  const result = spawnSync("node", ["--test", ...nodeTests], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) exitCode = result.status ?? 1;
}
if (groups.size === 0 && nodeTests.length === 0 && exitCode === 0) {
  console.error("red-probe: no supported unit test files in input");
  process.exit(2);
}
process.exit(exitCode);

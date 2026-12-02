import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";

// An unmanaged loopback stand even claims dev SMS. It must not get a single
// TCP connection, regardless of the opt-in config or an environment marker.
const calls = { tcp: 0, http: 0, post: 0 };
const stand = createServer((request, response) => {
  calls.http++;
  if (request.method === "POST") calls.post++;
  response.writeHead(200, { "content-type": "application/json" });
  response.end('{"status":"ok","smsProvider":"dev"}');
});
stand.on("connection", () => calls.tcp++);
stand.listen(0, "127.0.0.1");
await once(stand, "listening");

const fakeMarker = {
  PAGINATION_CONTROL_SOCKET: `/proc/${process.pid}/cwd/node_modules/.s52-000000/control`,
  PAGINATION_CONTROL_TOKEN: "0".repeat(64),
};
try {
  for (const [label, marker] of [
    ["missing marker", {}],
    ["env marker without managed socket", fakeMarker],
  ]) {
    const args = [
      "--filter",
      "@localhand/web",
      "exec",
      "playwright",
      "test",
      "--config",
      "playwright.orders-pagination.config.ts",
    ];
    console.log(`$ pnpm ${args.join(" ")} (${label}; PLAYWRIGHT_BASE_URL=unmanaged loopback)`);
    const child = spawn("pnpm", args, {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${stand.address().port}`,
        ...marker,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8").on("data", (chunk) => (output += chunk));
    }
    const [exit] = await once(child, "close");
    const refusal = output
      .split("\n")
      .find((line) => line.startsWith("Error: Pagination safety preflight refused:"));
    console.log(refusal);
    console.log(`exit=${exit} ${JSON.stringify(calls)}`);
    assert.equal(exit, 1);
    assert(refusal, "Playwright did not fail at the safety preflight");
    assert.deepEqual(calls, { tcp: 0, http: 0, post: 0 });
  }
} finally {
  stand.close();
}

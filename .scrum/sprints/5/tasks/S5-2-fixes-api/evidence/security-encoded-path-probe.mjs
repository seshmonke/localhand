import { createRequire } from "node:module";
import { paymentRequestSerializer } from "../../../../../../apps/api/src/payments/log-redaction.ts";

const require = createRequire(
  new URL("../../../../../../apps/api/package.json", import.meta.url),
);
const Fastify = require("fastify");

const secrets = ["oauth-secret-code", "oauth-secret-state", "secret-cursor-value"];
const lines = [];
const stream = {
  write(line) {
    lines.push(line);
  },
};

const app = Fastify({
  logger: { level: "info", stream, serializers: { req: paymentRequestSerializer } },
});

app.get("/seller/payments/callback", async () => ({ ok: true }));
app.get("/orders/mine", async () => ({ ok: true }));
app.get("/seller/orders", async () => ({ ok: true }));

await app.ready();

const probes = [
  "/seller/payments/callback?code=oauth-secret-code&state=oauth-secret-state",
  "/seller/payments/%63allback?code=oauth-secret-code&state=oauth-secret-state",
  "/orders/mine?limit=20&cursor=secret-cursor-value",
  "/orders/%6Dine?limit=20&cursor=secret-cursor-value",
  "/seller/orders?limit=20&cursor=secret-cursor-value",
  "/seller/%6Frders?limit=20&cursor=secret-cursor-value",
];

for (const url of probes) {
  lines.length = 0;
  const response = await app.inject({ method: "GET", url });
  const output = lines.join("\n");
  const leak = secrets.some((secret) => output.includes(secret));
  const pathname = url.split("?")[0];
  console.log(`${pathname} status ${response.statusCode} leak ${leak}`);
}

await app.close();

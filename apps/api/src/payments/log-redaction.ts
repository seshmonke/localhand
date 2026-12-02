import type { FastifyServerOptions } from "fastify";
import type { AppNodeEnv } from "../env.js";

/** The only route that carries OAuth secrets in its query string. */
export const PAYMENTS_CALLBACK_PATH = "/seller/payments/callback";

/**
 * Cursor is an opaque boundary that must not be persisted in the access log.
 * Both order-list endpoints carry it only in the query string.
 */
export const ORDER_LIST_PATHS = new Set(["/orders/mine", "/seller/orders"]);

type RequestLike = {
  method?: string;
  url?: string;
  host?: string;
  ip?: string;
};

/**
 * Fastify's access log receives the raw `req` object, including `req.url`.
 * The OAuth callback URL contains the one-time `code` and signed `state`;
 * logging it would put both secrets into the log stream. The order-list
 * endpoints carry the opaque cursor in the query string. Strip the query for
 * these paths and keep the original URL for every other route.
 */
export function paymentRequestSerializer(request: unknown) {
  const value = (request ?? {}) as RequestLike;
  const rawUrl = value.url ?? "";
  const [pathname = rawUrl] = rawUrl.split("?");
  const stripQuery = pathname === PAYMENTS_CALLBACK_PATH || ORDER_LIST_PATHS.has(pathname);
  return {
    method: value.method,
    url: stripQuery ? pathname : rawUrl,
    host: value.host,
    remoteAddress: value.ip,
  };
}

/**
 * Production keeps structured access logs with the safe request serializer;
 * tests keep the existing silent logger unless they pass their own.
 */
export function resolveFastifyLogger(
  nodeEnv: AppNodeEnv,
  logger: FastifyServerOptions["logger"] | undefined,
): FastifyServerOptions["logger"] {
  if (logger === true) {
    // Explicit default logger still must not leak the OAuth callback query.
    return { serializers: { req: paymentRequestSerializer } };
  }
  if (logger !== undefined) {
    return logger;
  }
  if (nodeEnv === "test") {
    return false;
  }
  return { serializers: { req: paymentRequestSerializer } };
}

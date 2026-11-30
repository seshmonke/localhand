import {
  ApiErrorSchema,
  DeliveryManualTrackSchema,
  OrderIdSchema,
  OrderResponseSchema,
  OrderStatusEventsResponseSchema,
} from "@localhand/shared";
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { createSessionGuard, getSessionUser } from "../auth/session-guard.js";
import {
  deliver,
  listOrderEvents,
  ship,
  type LifecycleFailure,
} from "./order-lifecycle.service.js";

const OrderParamsSchema = z.object({ id: OrderIdSchema });

const ShipBodySchema = z
  .object({ trackNumber: DeliveryManualTrackSchema.shape.trackNumber.optional() })
  .strict();

const lifecycleResponses = {
  400: ApiErrorSchema,
  401: ApiErrorSchema,
  404: ApiErrorSchema,
  409: ApiErrorSchema,
  413: ApiErrorSchema,
  429: ApiErrorSchema,
  500: ApiErrorSchema,
};

function errorStatus(code: LifecycleFailure["code"]): 400 | 401 | 404 | 409 | 429 {
  if (
    code === "invalid_request" ||
    code === "track_mismatch" ||
    code === "manual_evidence_invalid"
  ) {
    return 400;
  }
  if (code === "not_found" || code === "evidence_not_found") {
    return 404;
  }
  if (code === "unauthorized") {
    return 401;
  }
  if (code === "rate_limited") {
    return 429;
  }
  return 409;
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown): T | null {
  const parsed = schema.safeParse(body ?? {});
  return parsed.success ? parsed.data : null;
}

function isEmptyBody(body: unknown): boolean {
  return (
    body === undefined ||
    body === null ||
    (typeof body === "object" && !Array.isArray(body) && Object.keys(body).length === 0)
  );
}

export const orderLifecycleRoutes: FastifyPluginAsyncZod = async (app) => {
  const sessionGuard = createSessionGuard(app);

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("Cache-Control", "no-store");
    return payload;
  });

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    const statusCode = error.statusCode ?? 500;
    if (statusCode === 413) {
      return reply.code(413).send({ error: "invalid_request" });
    }
    if (statusCode === 429) {
      return reply.code(429).send({ error: "rate_limited" });
    }
    if (statusCode === 401) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    if (statusCode === 404) {
      return reply.code(404).send({ error: "not_found" });
    }
    if (statusCode < 500) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    request.log.error({ code: error.code ?? "internal_error" }, "order lifecycle failed");
    return reply.code(500).send({ error: "internal_error" });
  });

  const rateLimit = (bucket: string, max: number) =>
    app.rateLimit({
      max,
      timeWindow: "1 minute",
      // Guard runs before this preHandler; the fallback keeps a defense-in-depth
      // route from turning a missing session into a 500.
      keyGenerator: (request) =>
        `order-lifecycle:${bucket}:user:${request.sessionUser?.id ?? "anonymous"}`,
    });

  // @fastify/rate-limit builds a store per call: share one instance.
  const sellerLifecycleLimit = rateLimit("seller-lifecycle", 30);

  const reject = (request: FastifyRequest, reply: FastifyReply, failure: LifecycleFailure) => {
    request.log.warn(
      {
        order_id: failure.orderId,
        from_status: failure.fromStatus,
        to_status: failure.toStatus,
        actor_role: failure.actorRole,
        code: failure.code,
      },
      "order lifecycle rejected",
    );
    return reply.code(errorStatus(failure.code)).send({ error: failure.code });
  };

  app.post(
    "/seller/orders/:id/ship",
    {
      onRequest: sessionGuard,
      preHandler: sellerLifecycleLimit,
      bodyLimit: 16 * 1024,
      schema: {
        params: OrderParamsSchema,
        response: { 200: OrderResponseSchema, ...lifecycleResponses },
      },
    },
    async (request, reply) => {
      const parsed = parseBody(ShipBodySchema, request.body);
      if (!parsed) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await ship(getSessionUser(request).id, request.params.id, parsed.trackNumber);
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return { order: result.order };
    },
  );

  app.post(
    "/orders/:id/deliver",
    {
      onRequest: sessionGuard,
      preHandler: rateLimit("buyer-deliver", 10),
      bodyLimit: 16 * 1024,
      schema: {
        params: OrderParamsSchema,
        response: { 200: OrderResponseSchema, ...lifecycleResponses },
      },
    },
    async (request, reply) => {
      if (!isEmptyBody(request.body)) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await deliver(getSessionUser(request).id, request.params.id, "buyer");
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return { order: result.order };
    },
  );

  app.post(
    "/seller/orders/:id/deliver",
    {
      onRequest: sessionGuard,
      preHandler: sellerLifecycleLimit,
      bodyLimit: 16 * 1024,
      schema: {
        params: OrderParamsSchema,
        response: { 200: OrderResponseSchema, ...lifecycleResponses },
      },
    },
    async (request, reply) => {
      if (!isEmptyBody(request.body)) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await deliver(getSessionUser(request).id, request.params.id, "seller");
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return { order: result.order };
    },
  );

  for (const [prefix, actor, bucket] of [
    ["/orders", "buyer", "buyer-history"],
    ["/seller/orders", "seller", "seller-history"],
  ] as const) {
    app.get(
      `${prefix}/:id/events`,
      {
        onRequest: sessionGuard,
        preHandler: rateLimit(bucket, 60),
        schema: {
          params: OrderParamsSchema,
          response: { 200: OrderStatusEventsResponseSchema, ...lifecycleResponses },
        },
      },
      async (request, reply) => {
        const result = await listOrderEvents(getSessionUser(request).id, request.params.id, actor);
        if (!result.ok) {
          return reject(request, reply, result);
        }
        return { events: result.events };
      },
    );
  }
};

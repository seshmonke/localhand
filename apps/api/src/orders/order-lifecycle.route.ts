import {
  AcknowledgeOrderBodySchema,
  type AcknowledgeOrderBody,
  AcknowledgeOrderResponseSchema,
  ApiErrorSchema,
  DeliveryManualTrackSchema,
  MANUAL_EVIDENCE_REF_MAX_LENGTH,
  ManualEvidenceTypeSchema,
  ManualEvidenceUploadRequestSchema,
  type ManualEvidenceUploadRequest,
  OrderIdSchema,
  createOrderManualEvidenceResponseSchema,
  OrderResponseSchema,
  OrderStatusEventsResponseSchema,
  Sha256HexSchema,
  TERMS_VERSION_MAX_LENGTH,
  createManualEvidenceUploadResponseSchema,
} from "@localhand/shared";
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { createSessionGuard, getSessionUser } from "../auth/session-guard.js";
import { env } from "../env.js";
import type { EvidenceStorage } from "./manual-evidence.storage.js";
import {
  acknowledge,
  createManualEvidenceUpload,
  deliver,
  listManualEvidence,
  listOrderEvents,
  ship,
  type LifecycleFailure,
  type SellerDeliverInput,
} from "./order-lifecycle.service.js";
const OrderParamsSchema = z.object({ id: OrderIdSchema });
const ShipBodySchema = z
  .object({ trackNumber: DeliveryManualTrackSchema.shape.trackNumber.optional() })
  .strict();
const SellerDeliverBodySchema = z
  .object({
    evidenceType: ManualEvidenceTypeSchema.optional(),
    evidenceRef: z.string().trim().min(1).max(MANUAL_EVIDENCE_REF_MAX_LENGTH).optional(),
    evidenceSha256: Sha256HexSchema.optional(),
    sellerAcknowledged: z.boolean().optional(),
    termsVersion: z.string().trim().min(1).max(TERMS_VERSION_MAX_LENGTH).optional(),
    termsHash: Sha256HexSchema.optional(),
    returnPolicyVersion: z.string().trim().min(1).max(TERMS_VERSION_MAX_LENGTH).optional(),
  })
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
const ERROR_STATUS: Partial<Record<LifecycleFailure["code"], 400 | 401 | 404 | 429>> = {
  invalid_request: 400,
  track_mismatch: 400,
  manual_evidence_invalid: 400,
  not_found: 404,
  evidence_not_found: 404,
  unauthorized: 401,
  rate_limited: 429,
};
function errorStatus(code: LifecycleFailure["code"]): 400 | 401 | 404 | 409 | 429 {
  return ERROR_STATUS[code] ?? 409;
}
function parseBody<T>(schema: z.ZodType<T>, body: unknown): T | null {
  const parsed = schema.safeParse(body ?? {});
  return parsed.success ? parsed.data : null;
}
const isEmptyBody = (body: unknown) => z.strictObject({}).safeParse(body ?? {}).success;
export type OrderLifecycleRouteOptions = {
  evidenceStorage: EvidenceStorage | null;
  manualEvidenceFilesEnabled: boolean;
  manualDeliveryApiEnabled: boolean;
};
export const orderLifecycleRoutes: FastifyPluginAsyncZod<OrderLifecycleRouteOptions> = async (
  app,
  options,
) => {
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
      keyGenerator: (request) =>
        `order-lifecycle:${bucket}:user:${request.sessionUser?.id ?? "anonymous"}`,
    });
  const sellerLifecycleLimit = rateLimit("seller-lifecycle", 30);
  const reject = (request: FastifyRequest, reply: FastifyReply, failure: LifecycleFailure) => {
    if (failure.deleteFailed) {
      request.log.warn({ code: "evidence_delete_failed", order_id: failure.orderId }, "delete");
    }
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
      if (!isEmptyBody(request.body) || Array.isArray(request.body)) {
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
      const input = parseBody(SellerDeliverBodySchema, request.body) as SellerDeliverInput | null;
      if (!input) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await deliver(
        getSessionUser(request).id,
        request.params.id,
        "seller",
        input,
        options.evidenceStorage,
        options.manualEvidenceFilesEnabled,
        options.manualDeliveryApiEnabled,
      );
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return { order: result.order };
    },
  );
  app.post(
    "/orders/:id/acknowledge",
    {
      onRequest: sessionGuard,
      preHandler: rateLimit("buyer-ack", 10),
      bodyLimit: 16 * 1024,
      schema: {
        params: OrderParamsSchema,
        response: { 200: AcknowledgeOrderResponseSchema, ...lifecycleResponses },
      },
    },
    async (request, reply) => {
      const input = parseBody(
        AcknowledgeOrderBodySchema,
        request.body,
      ) as AcknowledgeOrderBody | null;
      if (!input) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await acknowledge(
        getSessionUser(request).id,
        request.params.id,
        input,
        options.manualDeliveryApiEnabled,
      );
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return { acknowledgment: result.acknowledgment };
    },
  );
  app.post(
    "/seller/orders/:id/manual-evidence/upload-url",
    {
      onRequest: sessionGuard,
      preHandler: sellerLifecycleLimit,
      bodyLimit: 16 * 1024,
      schema: {
        params: OrderParamsSchema,
        response: {
          200: createManualEvidenceUploadResponseSchema(env.NODE_ENV),
          ...lifecycleResponses,
        },
      },
    },
    async (request, reply) => {
      const input = parseBody(
        ManualEvidenceUploadRequestSchema,
        request.body,
      ) as ManualEvidenceUploadRequest | null;
      if (!input) {
        return reply.code(400).send({ error: "invalid_request" });
      }
      const result = await createManualEvidenceUpload(
        getSessionUser(request).id,
        request.params.id,
        input,
        options.evidenceStorage,
        options.manualEvidenceFilesEnabled,
      );
      if (!result.ok) {
        return reject(request, reply, result);
      }
      return {
        storageKey: result.storageKey,
        uploadUrl: result.uploadUrl,
        expiresAt: result.expiresAt,
      };
    },
  );
  for (const [prefix, actor, bucket] of [
    ["/orders", "buyer", "buyer-history"],
    ["/seller/orders", "seller", "seller-history"],
  ] as const) {
    app.get(
      `${prefix}/:id/manual-evidence`,
      {
        onRequest: sessionGuard,
        preHandler: rateLimit(`${bucket}-evidence`, 60),
        schema: {
          params: OrderParamsSchema,
          response: {
            200: createOrderManualEvidenceResponseSchema(env.NODE_ENV),
            ...lifecycleResponses,
          },
        },
      },
      async (request, reply) => {
        const result = await listManualEvidence(
          getSessionUser(request).id,
          request.params.id,
          actor,
          options.evidenceStorage,
          options.manualEvidenceFilesEnabled,
        );
        if (!result.ok) {
          return reject(request, reply, result);
        }
        return { evidence: result.evidence };
      },
    );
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

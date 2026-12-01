import { z } from "zod";
import { DeliveryCheckoutSchema, DeliverySnapshotSchema } from "./delivery.js";
import { ORDER_ID_MAX, ORDER_MAX_ITEMS, ORDER_TOTAL_MAX_KOPECKS } from "./limits.js";
import { ShopSummarySchema } from "./storefront.js";

export { ORDER_ID_MAX, ORDER_MAX_ITEMS, ORDER_TOTAL_MAX_KOPECKS };

export const ORDER_COMMENT_MAX_LENGTH = 500;
export const ORDER_ITEM_NAME_MAX_LENGTH = 120;

function hasNoNulByte(value: string): boolean {
  return !value.includes("\u0000");
}

const NUL_BYTE_MESSAGE = { message: "nul_byte" };

export const OrderIdSchema = z.coerce.number().int().positive().max(ORDER_ID_MAX);

export const OrderCommentSchema = z
  .string()
  .trim()
  .max(ORDER_COMMENT_MAX_LENGTH)
  .refine(hasNoNulByte, NUL_BYTE_MESSAGE);

export const CheckoutItemSchema = z.object({
  productId: z.number().int().positive().max(ORDER_ID_MAX),
});

export const CheckoutSchema = z.object({
  items: z
    .array(CheckoutItemSchema)
    .min(1)
    .max(ORDER_MAX_ITEMS)
    .refine((items) => new Set(items.map((item) => item.productId)).size === items.length, {
      message: "duplicate_product",
    }),
  comment: OrderCommentSchema.optional(),
  // UUIDs are case-insensitive by spec, but the replay query, the unique key and
  // the advisory lock compare strings byte-wise. Canonical lowercase makes the
  // same id produce the same row lookup and the same lock in every case.
  clientCheckoutId: z.uuid().transform((value) => value.toLowerCase()),
  delivery: DeliveryCheckoutSchema.optional(),
});

export const ORDER_STATUSES = ["new", "payment_pending", "paid", "shipped", "delivered"] as const;

export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Money is received for `paid` and every later lifecycle status. Use this
 * helper instead of `status === "paid"` for payment gates: `paid` is terminal
 * for payments, not for the order.
 */
export const PAID_ORDER_STATUSES = ["paid", "shipped", "delivered"] as const;
export type PaidOrderStatus = (typeof PAID_ORDER_STATUSES)[number];

export function isPaidOrderStatus(status: OrderStatus): status is PaidOrderStatus {
  return (PAID_ORDER_STATUSES as readonly OrderStatus[]).includes(status);
}

export const ORDER_ACTOR_ROLES = ["buyer", "seller"] as const;
export const OrderActorRoleSchema = z.enum(ORDER_ACTOR_ROLES);
export type OrderActorRole = z.infer<typeof OrderActorRoleSchema>;

export const ORDER_STATUS_EVENTS_MAX = 50;

/** Public history row: actorUserId, PII and track never leave the database. */
export const OrderStatusEventSchema = z
  .object({
    fromStatus: OrderStatusSchema,
    toStatus: OrderStatusSchema,
    actorRole: OrderActorRoleSchema,
    occurredAt: z.iso.datetime({ offset: true }),
  })
  .superRefine((event, ctx) => {
    const valid =
      (event.fromStatus === "paid" && event.toStatus === "shipped") ||
      (event.fromStatus === "shipped" && event.toStatus === "delivered");
    if (!valid) {
      ctx.addIssue({
        code: "custom",
        path: ["toStatus"],
        message: "invalid_order_transition",
      });
    }
  });
export type OrderStatusEvent = z.infer<typeof OrderStatusEventSchema>;

export const OrderStatusEventsResponseSchema = z.object({
  events: z.array(OrderStatusEventSchema).max(ORDER_STATUS_EVENTS_MAX),
});
export type OrderStatusEventsResponse = z.infer<typeof OrderStatusEventsResponseSchema>;

const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/;
export const Sha256HexSchema = z.string().regex(SHA256_HEX_PATTERN, { message: "sha256_hex" });

const BoundedText = (max: number) =>
  z.string().trim().min(1).max(max).refine(hasNoNulByte, NUL_BYTE_MESSAGE);

export const MANUAL_EVIDENCE_REF_MAX_LENGTH = 512;
export const MANUAL_EVIDENCE_STORAGE_KEY_MAX_LENGTH = 512;
export const MANUAL_EVIDENCE_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const MANUAL_EVIDENCE_TYPES = ["track", "receipt", "photo", "handover_code"] as const;
export const ManualEvidenceTypeSchema = z.enum(MANUAL_EVIDENCE_TYPES);
export type ManualEvidenceType = z.infer<typeof ManualEvidenceTypeSchema>;

/** Private S3 key: `manual-evidence/{orderId}/{randomName}`. No URLs, no traversal. */
export const MANUAL_EVIDENCE_STORAGE_KEY_PATTERN = /^manual-evidence\/[0-9]+\/[A-Za-z0-9._-]+$/;

export const ManualEvidenceStorageKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(MANUAL_EVIDENCE_STORAGE_KEY_MAX_LENGTH)
  .regex(MANUAL_EVIDENCE_STORAGE_KEY_PATTERN, { message: "storage_key_pattern" })
  .refine((value) => !value.includes("://") && !value.includes(".."), {
    message: "storage_key_path",
  });

export const ManualEvidenceSchema = z
  .object({
    type: ManualEvidenceTypeSchema,
    ref: BoundedText(MANUAL_EVIDENCE_REF_MAX_LENGTH),
    sha256: Sha256HexSchema,
    storageKey: ManualEvidenceStorageKeySchema.nullable().optional().default(null),
  })
  .superRefine((value, ctx) => {
    if (value.type === "track" || value.type === "handover_code") {
      if (value.storageKey !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["storageKey"],
          message: "storage_key_forbidden",
        });
      }
      return;
    }
    if (value.storageKey === null) {
      ctx.addIssue({ code: "custom", path: ["storageKey"], message: "storage_key_required" });
    }
  });
export type ManualEvidence = z.infer<typeof ManualEvidenceSchema>;

export const MANUAL_EVIDENCE_READ_MAX = 50;

/**
 * Read DTO for the order's manual evidence. `storageKey`, `sha256` and the
 * actor stay server-side; files are exposed only as a short-lived signed URL.
 */
export function createManualEvidenceReadSchema(nodeEnv: PresignedUploadEnv) {
  const previewUrl = z
    .url()
    .refine((value) => isAllowedPresignedUploadUrl(value, nodeEnv), {
      message: "presigned_preview_url",
    })
    .nullable();
  return z
    .object({
      type: ManualEvidenceTypeSchema,
      createdAt: z.iso.datetime({ offset: true }),
      previewUrl,
    })
    .strict();
}
export const ManualEvidenceReadSchema = createManualEvidenceReadSchema("production");
export type ManualEvidenceRead = z.infer<typeof ManualEvidenceReadSchema>;
export function createOrderManualEvidenceResponseSchema(nodeEnv: PresignedUploadEnv) {
  return z.object({
    evidence: z.array(createManualEvidenceReadSchema(nodeEnv)).max(MANUAL_EVIDENCE_READ_MAX),
  });
}
export const OrderManualEvidenceResponseSchema =
  createOrderManualEvidenceResponseSchema("production");

export const ORDER_ACK_SCOPES = [
  "platform_role",
  "seller_terms",
  "pii_transfer",
  "return_policy",
  "manual_delivery",
] as const;
export const OrderAckScopeSchema = z.enum(ORDER_ACK_SCOPES);
export type OrderAckScope = z.infer<typeof OrderAckScopeSchema>;

/** Buyer acknowledgments never accept the seller-only manual_delivery scope. */
export const BUYER_ACK_SCOPES = [
  "platform_role",
  "seller_terms",
  "pii_transfer",
  "return_policy",
] as const;
export const BuyerAckScopeSchema = z.enum(BUYER_ACK_SCOPES);
export type BuyerAckScope = z.infer<typeof BuyerAckScopeSchema>;

/** Three unchecked scopes are required before a manual order can be delivered. */
export const REQUIRED_MANUAL_DELIVERY_ACK_SCOPES = [
  "platform_role",
  "seller_terms",
  "pii_transfer",
] as const;

export const TERMS_VERSION_MAX_LENGTH = 64;

export const TermsAcknowledgmentSchema = z.object({
  party: OrderActorRoleSchema,
  scope: OrderAckScopeSchema,
  termsVersion: BoundedText(TERMS_VERSION_MAX_LENGTH),
  termsHash: Sha256HexSchema,
  returnPolicyVersion: BoundedText(TERMS_VERSION_MAX_LENGTH).nullable(),
  acknowledgedAt: z.iso.datetime({ offset: true }),
});
export type TermsAcknowledgment = z.infer<typeof TermsAcknowledgmentSchema>;

export const AcknowledgeOrderBodySchema = z
  .object({
    scope: BuyerAckScopeSchema,
    termsVersion: BoundedText(TERMS_VERSION_MAX_LENGTH),
    termsHash: Sha256HexSchema,
    returnPolicyVersion: BoundedText(TERMS_VERSION_MAX_LENGTH).optional(),
    acknowledged: z.literal(true),
  })
  .strict();
export type AcknowledgeOrderBody = z.infer<typeof AcknowledgeOrderBodySchema>;

/** Strict seller deliver wire body: buyer terms never come from the client. */
export const SellerDeliverBodySchema = z
  .object({
    evidenceType: ManualEvidenceTypeSchema.optional(),
    evidenceRef: z.string().trim().min(1).max(MANUAL_EVIDENCE_REF_MAX_LENGTH).optional(),
    evidenceSha256: Sha256HexSchema.optional(),
    sellerAcknowledged: z.boolean().optional(),
    termsVersion: BoundedText(TERMS_VERSION_MAX_LENGTH).optional(),
    termsHash: Sha256HexSchema.optional(),
    returnPolicyVersion: BoundedText(TERMS_VERSION_MAX_LENGTH).optional(),
  })
  .strict();
export type SellerDeliverBody = z.infer<typeof SellerDeliverBodySchema>;

export const AcknowledgeOrderResponseSchema = z.object({
  acknowledgment: TermsAcknowledgmentSchema,
});
export type AcknowledgeOrderResponse = z.infer<typeof AcknowledgeOrderResponseSchema>;

export const MANUAL_EVIDENCE_FILE_TYPES = ["receipt", "photo"] as const;
export const ManualEvidenceFileTypeSchema = z.enum(MANUAL_EVIDENCE_FILE_TYPES);
export const MANUAL_EVIDENCE_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
] as const;

/** Upload-url is a strict request: the server derives the key, never the client. */
export const ManualEvidenceUploadRequestSchema = z
  .object({
    type: ManualEvidenceFileTypeSchema,
    contentType: z.enum(MANUAL_EVIDENCE_CONTENT_TYPES),
    sizeBytes: z.number().int().positive().max(MANUAL_EVIDENCE_FILE_MAX_BYTES),
  })
  .strict();
export type ManualEvidenceUploadRequest = z.infer<typeof ManualEvidenceUploadRequestSchema>;

export type PresignedUploadEnv = "development" | "test" | "production";

/**
 * Presigned uploads are private storage URLs: production requires `https:`.
 * A localhost `http:` endpoint is accepted only outside production for the
 * local S3 emulator; a public `http://s3.example` is never accepted.
 */
export function isAllowedPresignedUploadUrl(value: string, nodeEnv: PresignedUploadEnv): boolean {
  if (/^https:\/\//i.test(value)) {
    return true;
  }
  if (!/^http:\/\//i.test(value) || nodeEnv === "production") {
    return false;
  }
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(value);
}

export function createManualEvidenceUploadResponseSchema(nodeEnv: PresignedUploadEnv) {
  return z.object({
    storageKey: ManualEvidenceStorageKeySchema,
    uploadUrl: z.url().refine((value) => isAllowedPresignedUploadUrl(value, nodeEnv), {
      message: "presigned_upload_url",
    }),
    expiresAt: z.iso.datetime({ offset: true }),
  });
}

/** Production-safe default: only `https:` upload URLs. */
export const ManualEvidenceUploadResponseSchema =
  createManualEvidenceUploadResponseSchema("production");
export type ManualEvidenceUploadResponse = z.infer<typeof ManualEvidenceUploadResponseSchema>;

export const ORDER_LIFECYCLE_ERROR_CODES = [
  "invalid_request",
  "unauthorized",
  "not_found",
  "rate_limited",
  "order_not_paid",
  "shipment_required",
  "delivery_not_in_transit",
  "order_not_shipped",
  "delivery_not_delivered",
  "buyer_confirm_unavailable",
  "manual_delivery_disabled",
  "manual_evidence_required",
  "manual_evidence_invalid",
  "manual_evidence_files_disabled",
  "acknowledgment_required",
  "evidence_not_found",
  "invalid_order_transition",
  "track_mismatch",
] as const;
export const OrderLifecycleErrorCodeSchema = z.enum(ORDER_LIFECYCLE_ERROR_CODES);
export const OrderLifecycleErrorSchema = z.object({ error: OrderLifecycleErrorCodeSchema });
export type OrderLifecycleErrorCode = z.infer<typeof OrderLifecycleErrorCodeSchema>;

/**
 * Checkout always creates `new`. `payment_pending` appears while a payment is
 * waiting for provider confirmation; `paid` means money received; `shipped`
 * and `delivered` are supplier/buyer-confirmed lifecycle transitions. The
 * payment status `manual_review` is a badge on the payment, never an order
 * status. Copy for these statuses lives in the web catalog, not in shared
 * (ADR 0006).
 */
export const OrderItemSchema = z.object({
  productId: z.number().int().positive().max(ORDER_ID_MAX).nullable(),
  name: z.string().min(1).max(ORDER_ITEM_NAME_MAX_LENGTH),
  priceKopecks: z.number().int().min(0).max(ORDER_ID_MAX),
  quantity: z.literal(1),
});

export const OrderSummarySchema = z.object({
  id: z.number().int().positive().max(ORDER_ID_MAX),
  shop: ShopSummarySchema,
  status: OrderStatusSchema,
  totalKopecks: z.number().int().min(0).max(ORDER_TOTAL_MAX_KOPECKS),
  buyerPhone: z.string().regex(/^\+7\d{10}$/),
  comment: z.string().max(ORDER_COMMENT_MAX_LENGTH).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  shippedAt: z.iso.datetime({ offset: true }).nullable(),
  deliveredAt: z.iso.datetime({ offset: true }).nullable(),
  delivery: DeliverySnapshotSchema.nullable(),
  items: z.array(OrderItemSchema).min(1),
});

export const CheckoutResponseSchema = z.object({
  orders: z.array(OrderSummarySchema),
});

export const ORDER_LIST_LIMIT_DEFAULT = 20;
export const ORDER_LIST_LIMIT_MAX = 50;
export const ORDER_LIST_CURSOR_MAX_LENGTH = 128;

/** Opaque cursor: clients must not decode or build it. */
export const OrderListCursorSchema = z
  .string()
  .regex(new RegExp(`^[A-Za-z0-9_-]{1,${ORDER_LIST_CURSOR_MAX_LENGTH}}$`), {
    message: "cursor_format",
  });

export const OrderListQuerySchema = z.object({
  cursor: OrderListCursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(ORDER_LIST_LIMIT_MAX).default(ORDER_LIST_LIMIT_DEFAULT),
});

export const OrderListResponseSchema = z.object({
  orders: z.array(OrderSummarySchema),
  total: z.number().int().nonnegative(),
  nextCursor: OrderListCursorSchema.nullable(),
});

export const OrderResponseSchema = z.object({
  order: OrderSummarySchema,
});

export type CheckoutItem = z.infer<typeof CheckoutItemSchema>;
export type Checkout = z.infer<typeof CheckoutSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type OrderSummary = z.infer<typeof OrderSummarySchema>;
export type CheckoutResponse = z.infer<typeof CheckoutResponseSchema>;
export type OrderListQuery = z.infer<typeof OrderListQuerySchema>;
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>;
export type OrderResponse = z.infer<typeof OrderResponseSchema>;

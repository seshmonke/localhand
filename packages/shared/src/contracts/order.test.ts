import { describe, expect, it } from "vitest";
import {
  AcknowledgeOrderBodySchema,
  CheckoutResponseSchema,
  CheckoutSchema,
  ManualEvidenceReadSchema,
  ManualEvidenceSchema,
  ManualEvidenceUploadRequestSchema,
  ManualEvidenceUploadResponseSchema,
  ORDER_COMMENT_MAX_LENGTH,
  ORDER_ID_MAX,
  ORDER_LIFECYCLE_ERROR_CODES,
  ORDER_MAX_ITEMS,
  ORDER_STATUSES,
  ORDER_TOTAL_MAX_KOPECKS,
  OrderItemSchema,
  OrderLifecycleErrorCodeSchema,
  OrderListResponseSchema,
  OrderManualEvidenceResponseSchema,
  OrderResponseSchema,
  OrderStatusEventSchema,
  OrderStatusEventsResponseSchema,
  OrderStatusSchema,
  OrderSummarySchema,
  PAID_ORDER_STATUSES,
  REQUIRED_MANUAL_DELIVERY_ACK_SCOPES,
  SellerDeliverBodySchema,
  TermsAcknowledgmentSchema,
  createManualEvidenceReadSchema,
  createManualEvidenceUploadResponseSchema,
  isPaidOrderStatus,
} from "./order.js";

const clientCheckoutId = "6f9619ff-8b86-4d01-b42d-00cf4fc964ff";

function testPhone(prefix = "+7"): string {
  return [prefix, "999", "0000001"].join("");
}

function checkoutWith(itemCount: number) {
  return {
    items: Array.from({ length: itemCount }, (_, index) => ({ productId: index + 1 })),
    clientCheckoutId,
  };
}

const summary = {
  id: 1,
  shop: { slug: "vintage-shop", name: "Винтаж на районе" },
  status: "new",
  totalKopecks: 420_000,
  buyerPhone: testPhone(),
  comment: "Позвонить перед доставкой",
  createdAt: "2026-11-27T10:00:00.000Z",
  shippedAt: null,
  deliveredAt: null,
  delivery: null,
  items: [
    {
      productId: 5,
      name: "Куртка 90-х",
      priceKopecks: 420_000,
      quantity: 1,
    },
  ],
};

describe("OrderStatusSchema", () => {
  it("accepts the lifecycle order statuses", () => {
    expect(ORDER_STATUSES).toEqual(["new", "payment_pending", "paid", "shipped", "delivered"]);
    expect(OrderStatusSchema.options).toEqual(ORDER_STATUSES);
    for (const status of OrderStatusSchema.options) {
      expect(OrderStatusSchema.parse(status)).toBe(status);
    }
  });

  it("keeps manual_review as a payment status, not an order status", () => {
    expect(OrderStatusSchema.safeParse("manual_review").success).toBe(false);
  });

  it("rejects unknown order statuses", () => {
    expect(OrderStatusSchema.safeParse("confirmed").success).toBe(false);
    expect(OrderStatusSchema.safeParse("").success).toBe(false);
  });
});

describe("isPaidOrderStatus", () => {
  it("treats money-received statuses as paid and earlier statuses as not paid", () => {
    expect(PAID_ORDER_STATUSES).toEqual(["paid", "shipped", "delivered"]);
    for (const status of PAID_ORDER_STATUSES) {
      expect(isPaidOrderStatus(status)).toBe(true);
    }
    expect(isPaidOrderStatus("new")).toBe(false);
    expect(isPaidOrderStatus("payment_pending")).toBe(false);
  });
});

describe("CheckoutSchema", () => {
  it("parses the minimal checkout and trims a comment", () => {
    expect(CheckoutSchema.parse({ ...checkoutWith(1), comment: "  Позвонить  " })).toEqual({
      ...checkoutWith(1),
      comment: "Позвонить",
    });
  });

  it("accepts the item and comment boundaries", () => {
    expect(CheckoutSchema.safeParse(checkoutWith(ORDER_MAX_ITEMS)).success).toBe(true);
    expect(
      CheckoutSchema.safeParse({
        ...checkoutWith(1),
        comment: "a".repeat(ORDER_COMMENT_MAX_LENGTH),
      }).success,
    ).toBe(true);
  });

  it.each([
    { items: [] },
    { items: checkoutWith(ORDER_MAX_ITEMS + 1).items },
    { items: [{ productId: 1 }, { productId: 1 }] },
    { items: [{ productId: 0 }] },
    { items: [{ productId: 1.5 }] },
    { items: [{ productId: ORDER_ID_MAX + 1 }] },
    { items: [{ productId: "1" }] },
    { items: [{}] },
    { items: [{ productId: 1 }], comment: "a".repeat(ORDER_COMMENT_MAX_LENGTH + 1) },
    { items: [{ productId: 1 }], comment: "A\u0000B" },
    { items: [{ productId: 1 }], clientCheckoutId: "not-a-uuid" },
  ])("rejects invalid checkout %#", (input) => {
    expect(CheckoutSchema.safeParse(input).success).toBe(false);
  });

  it("requires clientCheckoutId", () => {
    expect(CheckoutSchema.safeParse({ items: [{ productId: 1 }] }).success).toBe(false);
  });

  it("canonicalizes an upper-case clientCheckoutId to lowercase", () => {
    expect(
      CheckoutSchema.parse({
        ...checkoutWith(1),
        clientCheckoutId: clientCheckoutId.toUpperCase(),
      }).clientCheckoutId,
    ).toBe(clientCheckoutId);
  });
});

describe("OrderSummarySchema", () => {
  it("parses an order with items and a null comment", () => {
    expect(OrderSummarySchema.parse({ ...summary, comment: null })).toEqual({
      ...summary,
      comment: null,
    });
  });

  it("accepts a null productId after the product is deleted", () => {
    expect(OrderItemSchema.parse({ ...summary.items[0], productId: null }).productId).toBeNull();
  });

  it("accepts totals beyond int4 up to the JS safe integer", () => {
    expect(OrderSummarySchema.parse({ ...summary, totalKopecks: 4_294_967_294 }).totalKopecks).toBe(
      4_294_967_294,
    );
    expect(
      OrderSummarySchema.parse({ ...summary, totalKopecks: ORDER_TOTAL_MAX_KOPECKS }).totalKopecks,
    ).toBe(ORDER_TOTAL_MAX_KOPECKS);
  });

  it("rejects totals outside the safe integer range and keeps item prices at int4", () => {
    expect(
      OrderSummarySchema.safeParse({ ...summary, totalKopecks: ORDER_TOTAL_MAX_KOPECKS + 1 })
        .success,
    ).toBe(false);
    expect(OrderSummarySchema.safeParse({ ...summary, totalKopecks: 1.5 }).success).toBe(false);
    expect(
      OrderSummarySchema.safeParse({
        ...summary,
        items: [{ ...summary.items[0], priceKopecks: ORDER_ID_MAX + 1 }],
      }).success,
    ).toBe(false);
  });

  it("accepts an order in every lifecycle status and carries transition times", () => {
    for (const status of ORDER_STATUSES) {
      expect(OrderSummarySchema.parse({ ...summary, status }).status).toBe(status);
    }
    const shipped = OrderSummarySchema.parse({
      ...summary,
      status: "shipped",
      shippedAt: "2026-11-28T10:00:00.000Z",
    });
    expect(shipped.shippedAt).toBe("2026-11-28T10:00:00.000Z");
    expect(shipped.deliveredAt).toBeNull();
    expect(
      OrderSummarySchema.safeParse({
        ...summary,
        status: "shipped",
        shippedAt: "2026-11-28",
      }).success,
    ).toBe(false);
  });

  it.each([
    { ...summary, totalKopecks: -1 },
    { ...summary, buyerPhone: testPhone("8") },
    { ...summary, createdAt: "2026-11-27" },
    { ...summary, items: [] },
    { ...summary, items: [{ ...summary.items[0], quantity: 2 }] },
    { ...summary, items: [{ ...summary.items[0], name: "" }] },
    { ...summary, items: [{ ...summary.items[0], priceKopecks: -1 }] },
    { ...summary, items: [{ ...summary.items[0], productId: null, name: "" }] },
  ])("rejects invalid order %#", (input) => {
    expect(OrderSummarySchema.safeParse(input).success).toBe(false);
  });
});

const statusEvent = {
  fromStatus: "paid",
  toStatus: "shipped",
  actorRole: "seller",
  occurredAt: "2026-11-28T10:00:00.000Z",
};

const sha256 = "a".repeat(64);
const acknowledgment = {
  party: "buyer",
  scope: "platform_role",
  termsVersion: "2026-11-30",
  termsHash: sha256,
  returnPolicyVersion: null,
  acknowledgedAt: "2026-11-30T10:00:00.000Z",
};

describe("order status events contract", () => {
  it("returns only the public transition fields", () => {
    expect(OrderStatusEventSchema.parse(statusEvent)).toEqual(statusEvent);
    const parsed = OrderStatusEventSchema.parse({ ...statusEvent, actorUserId: 7, track: "x" });
    expect(Object.keys(parsed)).toEqual(["fromStatus", "toStatus", "actorRole", "occurredAt"]);
    expect(OrderStatusEventsResponseSchema.parse({ events: [statusEvent] })).toEqual({
      events: [statusEvent],
    });
  });

  it("rejects unknown roles, statuses and more than 50 events", () => {
    expect(OrderStatusEventSchema.safeParse({ ...statusEvent, actorRole: "admin" }).success).toBe(
      false,
    );
    expect(OrderStatusEventSchema.safeParse({ ...statusEvent, toStatus: "canceled" }).success).toBe(
      false,
    );
    expect(
      OrderStatusEventSchema.safeParse({
        ...statusEvent,
        fromStatus: "paid",
        toStatus: "delivered",
      }).success,
    ).toBe(false);
    expect(
      OrderStatusEventSchema.safeParse({
        ...statusEvent,
        fromStatus: "new",
        toStatus: "shipped",
      }).success,
    ).toBe(false);
    expect(
      OrderStatusEventsResponseSchema.safeParse({
        events: Array.from({ length: 51 }, () => statusEvent),
      }).success,
    ).toBe(false);
  });
});

describe("manual evidence contract", () => {
  it("accepts a private file reference and rejects malformed hashes", () => {
    const evidence = {
      type: "receipt",
      ref: "manual-evidence/7/receipt.png",
      sha256,
      storageKey: "manual-evidence/7/receipt.png",
    };
    expect(ManualEvidenceSchema.parse(evidence)).toEqual(evidence);
    expect(ManualEvidenceSchema.safeParse({ ...evidence, sha256: "A".repeat(64) }).success).toBe(
      false,
    );
    expect(ManualEvidenceSchema.safeParse({ ...evidence, type: "video" }).success).toBe(false);
    expect(ManualEvidenceSchema.safeParse({ ...evidence, ref: "a\u0000b" }).success).toBe(false);
  });

  it("allows storageKey only for receipt/photo and forbids URLs and traversal", () => {
    const track = { type: "track", ref: "TRACK-1", sha256 } as const;
    expect(ManualEvidenceSchema.parse(track)).toEqual({ ...track, storageKey: null });
    for (const type of ["track", "handover_code"] as const) {
      expect(
        ManualEvidenceSchema.safeParse({
          type,
          ref: "x",
          sha256,
          storageKey: "manual-evidence/7/x",
        }).success,
      ).toBe(false);
    }
    for (const type of ["receipt", "photo"] as const) {
      expect(ManualEvidenceSchema.safeParse({ type, ref: "x", sha256 }).success).toBe(false);
      for (const storageKey of [
        "https://s3.example/manual-evidence/7/x",
        "manual-evidence/7/../x",
        "manual-evidence/7/a:b",
        "manual-evidence/7//x",
      ]) {
        expect(ManualEvidenceSchema.safeParse({ type, ref: "x", sha256, storageKey }).success).toBe(
          false,
        );
      }
      expect(
        ManualEvidenceSchema.safeParse({
          type,
          ref: "x",
          sha256,
          storageKey: "manual-evidence/7/good.png",
        }).success,
      ).toBe(true);
    }
  });

  it("requires a supported upload type, size and a private storage URL", () => {
    const request = { type: "photo", contentType: "image/png", sizeBytes: 1024 };
    expect(ManualEvidenceUploadRequestSchema.parse(request)).toEqual(request);
    expect(
      ManualEvidenceUploadRequestSchema.safeParse({ ...request, contentType: "text/html" }).success,
    ).toBe(false);
    expect(ManualEvidenceUploadRequestSchema.safeParse({ ...request, sizeBytes: 0 }).success).toBe(
      false,
    );
    const response = {
      storageKey: "manual-evidence/7/8",
      uploadUrl: "https://s3.example/presigned",
      expiresAt: "2026-11-30T10:10:00.000Z",
    };
    expect(ManualEvidenceUploadResponseSchema.parse(response)).toEqual(response);
    for (const uploadUrl of [
      "http://s3.example/presigned",
      "http://localhost:9000/presigned",
      "javascript:x",
      "ftp://s3.example/presigned",
    ]) {
      expect(ManualEvidenceUploadResponseSchema.safeParse({ ...response, uploadUrl }).success).toBe(
        false,
      );
    }
    const devSchema = createManualEvidenceUploadResponseSchema("development");
    expect(
      devSchema.safeParse({ ...response, uploadUrl: "http://localhost:9000/presigned" }).success,
    ).toBe(true);
    expect(
      devSchema.safeParse({ ...response, uploadUrl: "http://127.0.0.1:9000/presigned" }).success,
    ).toBe(true);
    expect(
      devSchema.safeParse({ ...response, uploadUrl: "http://s3.example/presigned" }).success,
    ).toBe(false);
  });
});

describe("manual evidence read contract", () => {
  it("exposes only type, createdAt and an optional signed preview URL", () => {
    const item = {
      type: "receipt",
      createdAt: "2026-11-30T10:00:00.000Z",
      previewUrl: "https://s3.example/manual-evidence/7/x?signature=1",
    };
    expect(ManualEvidenceReadSchema.parse(item)).toEqual(item);
    expect(ManualEvidenceReadSchema.parse({ ...item, previewUrl: null }).previewUrl).toBeNull();
    expect(ManualEvidenceReadSchema.safeParse({ ...item, previewUrl: "not-a-url" }).success).toBe(
      false,
    );
    expect(
      ManualEvidenceReadSchema.safeParse({ ...item, storageKey: "manual-evidence/7/x" }).success,
    ).toBe(false);
    expect(OrderManualEvidenceResponseSchema.parse({ evidence: [item] })).toEqual({
      evidence: [item],
    });
    const localPreview = { ...item, previewUrl: "http://localhost:9000/x" };
    expect(createManualEvidenceReadSchema("development").safeParse(localPreview).success).toBe(
      true,
    );
    expect(createManualEvidenceReadSchema("production").safeParse(localPreview).success).toBe(
      false,
    );
  });
});

describe("terms acknowledgment contract", () => {
  it("keeps version/hash/timestamp without PII and requires three manual scopes", () => {
    expect(REQUIRED_MANUAL_DELIVERY_ACK_SCOPES).toEqual([
      "platform_role",
      "seller_terms",
      "pii_transfer",
    ]);
    expect(TermsAcknowledgmentSchema.parse(acknowledgment)).toEqual(acknowledgment);
    expect(TermsAcknowledgmentSchema.safeParse({ ...acknowledgment, party: "admin" }).success).toBe(
      false,
    );
    expect(
      TermsAcknowledgmentSchema.safeParse({ ...acknowledgment, termsHash: "short" }).success,
    ).toBe(false);
  });

  it("strictly rejects a client-supplied order status", () => {
    const body = {
      scope: "seller_terms",
      termsVersion: "2026-11-30",
      termsHash: sha256,
      acknowledged: true,
      status: "delivered",
    };
    expect(AcknowledgeOrderBodySchema.safeParse(body).success).toBe(false);
    expect(
      AcknowledgeOrderBodySchema.safeParse({
        scope: "manual_delivery",
        termsVersion: body.termsVersion,
        termsHash: body.termsHash,
        acknowledged: true,
      }).success,
    ).toBe(false);
    expect(
      AcknowledgeOrderBodySchema.parse({
        scope: body.scope,
        termsVersion: body.termsVersion,
        termsHash: body.termsHash,
        acknowledged: true,
      }).acknowledged,
    ).toBe(true);
  });
});

describe("seller deliver wire contract", () => {
  const body = {
    evidenceType: "track",
    evidenceRef: "TRACK-1",
    evidenceSha256: sha256,
    sellerAcknowledged: true,
    termsVersion: "2026-12-18-seller-ack",
    termsHash: "20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1",
  };

  it("accepts the strict manual body without buyer terms fields", () => {
    expect(SellerDeliverBodySchema.parse(body)).toEqual(body);
  });

  it("rejects client-supplied buyer terms and order status", () => {
    for (const extra of [
      { buyerTermsVersion: "2026-11-30-draft" },
      { buyerTermsHash: sha256 },
      { buyerTermsVersion: "2026-11-30-draft", buyerTermsHash: sha256 },
      { buyerAcknowledged: true },
      { status: "delivered" },
    ]) {
      expect(SellerDeliverBodySchema.safeParse({ ...body, ...extra }).success).toBe(false);
    }
  });

  it("rejects a NUL byte in seller terms fields before the database", () => {
    expect(SellerDeliverBodySchema.safeParse({ ...body, termsVersion: "v1\u0000" }).success).toBe(
      false,
    );
    expect(
      SellerDeliverBodySchema.safeParse({ ...body, returnPolicyVersion: "return\u0000v1" }).success,
    ).toBe(false);
  });
});

describe("order lifecycle errors contract", () => {
  it("exposes every lifecycle error code and rejects payment-only codes", () => {
    expect(OrderLifecycleErrorCodeSchema.options).toEqual(ORDER_LIFECYCLE_ERROR_CODES);
    for (const code of ORDER_LIFECYCLE_ERROR_CODES) {
      expect(OrderLifecycleErrorCodeSchema.parse(code)).toBe(code);
    }
    expect(OrderLifecycleErrorCodeSchema.safeParse("payment_requires_review").success).toBe(false);
  });

  it("MG-CODE-409 accepts manual_delivery_disabled as an order lifecycle error", () => {
    expect(OrderLifecycleErrorCodeSchema.safeParse("manual_delivery_disabled").success).toBe(true);
  });
});

describe("order response contracts", () => {
  it("parses checkout, list and detail responses", () => {
    expect(CheckoutResponseSchema.parse({ orders: [summary] })).toEqual({ orders: [summary] });
    expect(OrderListResponseSchema.parse({ orders: [], total: 0, nextCursor: null })).toEqual({
      orders: [],
      total: 0,
      nextCursor: null,
    });
    expect(OrderResponseSchema.parse({ order: summary })).toEqual({ order: summary });
  });

  it("rejects responses without the required collection", () => {
    expect(CheckoutResponseSchema.safeParse({ order: summary }).success).toBe(false);
    expect(OrderResponseSchema.safeParse({ orders: [summary] }).success).toBe(false);
  });
});

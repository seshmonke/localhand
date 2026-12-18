import {
  BUYER_TERMS_POLICY,
  MANUAL_EVIDENCE_CONTENT_TYPES,
  MANUAL_EVIDENCE_FILE_MAX_BYTES,
  MANUAL_EVIDENCE_READ_MAX,
  MANUAL_EVIDENCE_STORAGE_KEY_PATTERN,
  ManualEvidenceStorageKeySchema,
  ORDER_STATUS_EVENTS_MAX,
  REQUIRED_MANUAL_DELIVERY_ACK_SCOPES,
  SELLER_ACK_POLICY,
  matchesTermsPolicy,
  normalizeReturnPolicyVersion,
  type AcknowledgeOrderBody,
  type DeliveryProvider,
  type DeliveryStatus,
  type ManualEvidenceUploadRequest,
  type BuyerAckScope,
  type ManualEvidence,
  type ManualEvidenceRead,
  type ManualEvidenceType,
  type OrderActorRole,
  type OrderLifecycleErrorCode,
  type OrderStatus,
  type OrderStatusEvent,
  type OrderSummary,
  type TermsAcknowledgment,
} from "@localhand/shared";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { requireDb } from "../db/client.js";
import {
  orderDeliveries,
  orderManualEvidence,
  orderStatusEvents,
  orderTermsAcknowledgments,
  orders,
  sellers,
  shops,
} from "../db/schema.js";
import { markManualDelivered, markManualSellerReported } from "../delivery/shipment.service.js";
import {
  canReadManualEvidence,
  canRequestManualEvidenceUpload,
  nextManualEvidenceScanAction,
} from "./manual-evidence.files.js";
import { createManualEvidenceStorageKey, type EvidenceStorage } from "./manual-evidence.storage.js";
import { recordOrderStatusEvent, type OrderDbTransaction } from "./order-lifecycle.audit.js";
import { guardManualDelivery } from "./order-lifecycle.manual-gate.js";
import { canTransition, type LifecycleDelivery } from "./order-lifecycle.state.js";
import { getBuyerOrder, getSellerOrder } from "./orders.service.js";
type Database = ReturnType<typeof requireDb>;
type QueryExecutor = Pick<Database, "select">;
type Scope = { buyerUserId: number } | { sellerUserId: number };
type Actor = "buyer" | "seller";
type FailureContext = {
  orderId?: number;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  actorRole?: OrderActorRole;
  deleteFailed?: boolean;
};
export type LifecycleFailure = { ok: false; code: OrderLifecycleErrorCode } & FailureContext;
export type OrderLifecycleResult = { ok: true; order: OrderSummary } | LifecycleFailure;
export type OrderEventsResult = { ok: true; events: OrderStatusEvent[] } | LifecycleFailure;
export type AcknowledgeResult =
  { ok: true; acknowledgment: TermsAcknowledgment } | LifecycleFailure;
export type UploadResult =
  { ok: true; storageKey: string; uploadUrl: string; expiresAt: string } | LifecycleFailure;
export type EvidenceResult = { ok: true; evidence: ManualEvidenceRead[] } | LifecycleFailure;
export type SellerDeliverInput = {
  evidenceType?: ManualEvidenceType;
  evidenceRef?: string;
  evidenceSha256?: string;
  sellerAcknowledged?: boolean;
  termsVersion?: string;
  termsHash?: string;
  returnPolicyVersion?: string;
};
function fail(code: OrderLifecycleErrorCode, context: FailureContext = {}): LifecycleFailure {
  return { ok: false, code, ...context };
}
class LifecycleAbort extends Error {
  constructor(
    readonly code: OrderLifecycleErrorCode,
    readonly context: FailureContext,
  ) {
    super(code);
    this.name = "LifecycleAbort";
  }
}
const ORDER_STATUS_EVENT_UNIQUE_CONSTRAINT = "order_status_events_order_id_to_status_unique";
type DatabaseErrorShape = { code?: unknown; constraint?: unknown; cause?: unknown };
function asDatabaseError(error: unknown): DatabaseErrorShape | null {
  return typeof error === "object" && error !== null ? (error as DatabaseErrorShape) : null;
}
/**
 * Only the lifecycle event unique guard (`23505` on
 * `order_status_events_order_id_to_status_unique`) maps to a 409. Drizzle
 * wraps pg errors in `DrizzleQueryError.cause`; other database errors stay 500.
 */
function isDuplicateOrderStatusEventError(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current = asDatabaseError(error);
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.code === "23505" && current.constraint === ORDER_STATUS_EVENT_UNIQUE_CONSTRAINT) {
      return true;
    }
    current = asDatabaseError(current.cause);
  }
  return false;
}
async function lockOrder(tx: OrderDbTransaction, orderId: number): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`order:${orderId}`}, 0))`);
}
async function findScopedOrder(
  db: QueryExecutor,
  orderId: number,
  scope: Scope,
  forUpdate = false,
) {
  const scopeCondition =
    "buyerUserId" in scope
      ? eq(orders.buyerUserId, scope.buyerUserId)
      : eq(sellers.userId, scope.sellerUserId);
  const query = db
    .select({ id: orders.id, status: orders.status })
    .from(orders)
    .innerJoin(shops, eq(orders.shopId, shops.id))
    .innerJoin(sellers, eq(shops.sellerId, sellers.id))
    .where(and(eq(orders.id, orderId), scopeCondition))
    .limit(1);
  const rows = forUpdate ? await query.for("update", { of: orders }) : await query;
  return rows[0] ?? null;
}
async function loadDelivery(db: QueryExecutor, orderId: number, forUpdate = false) {
  const query = db
    .select({
      id: orderDeliveries.id,
      provider: orderDeliveries.provider,
      status: orderDeliveries.status,
      trackNumber: orderDeliveries.trackNumber,
    })
    .from(orderDeliveries)
    .where(eq(orderDeliveries.orderId, orderId))
    .limit(1);
  const rows = forUpdate ? await query.for("update") : await query;
  return rows[0] ?? null;
}
function toLifecycleDelivery(
  delivery: Awaited<ReturnType<typeof loadDelivery>>,
): LifecycleDelivery | null {
  if (!delivery) {
    return null;
  }
  return {
    provider: delivery.provider as DeliveryProvider,
    status: delivery.status as DeliveryStatus,
    trackNumber: delivery.trackNumber,
  };
}
async function findSellerAcknowledgment(tx: OrderDbTransaction, orderId: number) {
  const [row] = await tx
    .select({
      userId: orderTermsAcknowledgments.userId,
      termsHash: orderTermsAcknowledgments.termsHash,
      returnPolicyVersion: orderTermsAcknowledgments.returnPolicyVersion,
    })
    .from(orderTermsAcknowledgments)
    .where(
      and(
        eq(orderTermsAcknowledgments.orderId, orderId),
        eq(orderTermsAcknowledgments.party, "seller"),
        eq(orderTermsAcknowledgments.scope, "manual_delivery"),
        eq(orderTermsAcknowledgments.termsVersion, SELLER_ACK_POLICY.version),
      ),
    )
    .limit(1);
  return row ?? null;
}
async function hasBuyerAcknowledged(tx: OrderDbTransaction, orderId: number): Promise<boolean> {
  const rows = await tx
    .select({ scope: orderTermsAcknowledgments.scope })
    .from(orderTermsAcknowledgments)
    .where(
      and(
        eq(orderTermsAcknowledgments.orderId, orderId),
        eq(orderTermsAcknowledgments.party, "buyer"),
        eq(orderTermsAcknowledgments.termsVersion, BUYER_TERMS_POLICY.version),
        eq(orderTermsAcknowledgments.termsHash, BUYER_TERMS_POLICY.hash),
        inArray(orderTermsAcknowledgments.scope, [...REQUIRED_MANUAL_DELIVERY_ACK_SCOPES]),
      ),
    );
  return REQUIRED_MANUAL_DELIVERY_ACK_SCOPES.every((scope) =>
    rows.some((row) => row.scope === scope),
  );
}
type EvidencePlan = {
  evidence: ManualEvidence;
  storageKey: string | null;
  contentType: string | null;
  sizeBytes: number | null;
};
async function resolveEvidence(
  orderId: number,
  input: SellerDeliverInput,
  storage: EvidenceStorage | null,
  filesEnabled: boolean,
): Promise<EvidencePlan | LifecycleFailure> {
  if (!input.evidenceType || !input.evidenceRef || !input.evidenceSha256) {
    return fail("manual_evidence_required");
  }
  if (!/^[0-9a-f]{64}$/.test(input.evidenceSha256)) {
    return fail("manual_evidence_invalid");
  }
  const type = input.evidenceType;
  const base = { type, ref: input.evidenceRef, sha256: input.evidenceSha256 };
  if (type === "track" || type === "handover_code") {
    return {
      evidence: { ...base, storageKey: null },
      storageKey: null,
      contentType: null,
      sizeBytes: null,
    };
  }
  if (
    !ManualEvidenceStorageKeySchema.safeParse(input.evidenceRef).success ||
    !input.evidenceRef.startsWith(`manual-evidence/${orderId}/`) ||
    !MANUAL_EVIDENCE_STORAGE_KEY_PATTERN.test(input.evidenceRef)
  ) {
    return fail("manual_evidence_invalid");
  }
  const gate = canRequestManualEvidenceUpload(type, filesEnabled);
  if (!gate.allowed) {
    return fail(gate.code);
  }
  if (!storage) {
    return fail("manual_evidence_files_disabled");
  }
  const object = await storage.head(input.evidenceRef);
  if (!object) {
    return fail("evidence_not_found");
  }
  if (
    !(MANUAL_EVIDENCE_CONTENT_TYPES as readonly string[]).includes(object.contentType) ||
    object.sizeBytes <= 0 ||
    object.sizeBytes > MANUAL_EVIDENCE_FILE_MAX_BYTES
  ) {
    let failed = false;
    await storage.delete(input.evidenceRef).catch(() => {
      failed = true;
    });
    return fail("manual_evidence_invalid", failed ? { deleteFailed: true } : {});
  }
  const scanAction = nextManualEvidenceScanAction(object.scanStatus);
  if (scanAction === "delete_and_manual_review") {
    let deleteFailed = false;
    await storage.delete(input.evidenceRef).catch(() => {
      deleteFailed = true;
    });
    return fail("manual_evidence_files_disabled", deleteFailed ? { deleteFailed: true } : {});
  }
  if (scanAction !== "keep") {
    return fail("manual_evidence_files_disabled");
  }
  return {
    evidence: { ...base, storageKey: input.evidenceRef },
    storageKey: input.evidenceRef,
    contentType: object.contentType,
    sizeBytes: object.sizeBytes,
  };
}
type TransactionOutcome = { ok: true } | LifecycleFailure;
async function applyShip(
  tx: OrderDbTransaction,
  orderId: number,
  scope: { sellerUserId: number },
  trackNumber: string | undefined,
): Promise<TransactionOutcome> {
  const current = await findScopedOrder(tx, orderId, scope, true);
  if (!current) {
    return fail("not_found", { orderId });
  }
  const delivery = await loadDelivery(tx, orderId, true);
  const context = {
    orderId,
    fromStatus: current.status,
    toStatus: "shipped" as const,
    actorRole: "seller" as const,
  };
  const decision = canTransition({
    action: "ship",
    orderStatus: current.status,
    delivery: toLifecycleDelivery(delivery),
    trackNumber,
  });
  if (!decision.ok) {
    return fail(decision.code, context);
  }
  if (decision.outcome === "replay") {
    if (trackNumber !== undefined) {
      if (delivery?.provider === "manual") {
        if (trackNumber !== delivery.trackNumber) {
          return fail("track_mismatch", context);
        }
      } else {
        return fail("invalid_request", context);
      }
    }
    return { ok: true };
  }
  if (delivery?.provider === "manual" && delivery.status !== "manual") {
    return fail("shipment_required", context);
  }
  const occurredAt = new Date();
  const [updated] = await tx
    .update(orders)
    .set({ status: "shipped", shippedAt: occurredAt, updatedAt: occurredAt })
    .where(and(eq(orders.id, orderId), eq(orders.status, "paid")))
    .returning({ id: orders.id });
  if (!updated) {
    throw new LifecycleAbort("invalid_order_transition", context);
  }
  if (delivery?.provider === "manual") {
    const marked = await markManualSellerReported(tx, orderId);
    if (!marked) {
      throw new LifecycleAbort("invalid_order_transition", context);
    }
  }
  await recordOrderStatusEvent(tx, {
    orderId,
    fromStatus: "paid",
    toStatus: "shipped",
    actorRole: "seller",
    actorUserId: scope.sellerUserId,
    occurredAt,
  });
  return { ok: true };
}
export async function ship(
  userId: number,
  orderId: number,
  trackNumber: string | undefined,
): Promise<OrderLifecycleResult> {
  const scope: Scope = { sellerUserId: userId };
  if (!(await findScopedOrder(requireDb(), orderId, scope))) {
    return fail("not_found", { orderId });
  }
  let outcome: TransactionOutcome;
  try {
    outcome = await requireDb().transaction(async (tx) => {
      await lockOrder(tx, orderId);
      return applyShip(tx, orderId, { sellerUserId: userId }, trackNumber);
    });
  } catch (error) {
    if (error instanceof LifecycleAbort) {
      return fail(error.code, error.context);
    }
    if (isDuplicateOrderStatusEventError(error)) {
      return fail("invalid_order_transition", {
        orderId,
        fromStatus: "paid",
        toStatus: "shipped",
        actorRole: "seller",
      });
    }
    throw error;
  }
  if (!outcome.ok) {
    return outcome;
  }
  const order = await getSellerOrder(userId, orderId);
  return order ? { ok: true, order } : fail("not_found", { orderId });
}
async function applyDeliver(
  tx: OrderDbTransaction,
  orderId: number,
  currentStatus: OrderStatus,
  delivery: Awaited<ReturnType<typeof loadDelivery>>,
  actor: Actor,
  actorUserId: number,
  input: SellerDeliverInput | null,
  storage: EvidenceStorage | null,
  filesEnabled: boolean,
  manualDeliveryApiEnabled: boolean,
): Promise<TransactionOutcome> {
  const context = {
    orderId,
    fromStatus: currentStatus,
    toStatus: "delivered" as const,
    actorRole: actor,
  };
  let plan: EvidencePlan | null = null;
  let buyerAcknowledged = false;
  const returnPolicyVersion = normalizeReturnPolicyVersion(input?.returnPolicyVersion);
  if (actor === "buyer") {
    const decision = canTransition({
      action: "buyer_deliver",
      orderStatus: currentStatus,
      delivery: toLifecycleDelivery(delivery),
    });
    if (!decision.ok) {
      return fail(decision.code, context);
    }
    if (decision.outcome === "replay") {
      return { ok: true };
    }
  } else {
    if (currentStatus === "delivered") {
      return { ok: true };
    }
    if (currentStatus !== "shipped") {
      return fail("order_not_shipped", context);
    }
    if (!delivery) {
      return fail("shipment_required", context);
    }
    if (delivery.provider === "manual") {
      if (delivery.status !== "seller_reported" || !delivery.trackNumber) {
        return fail("shipment_required", context);
      }
      const resolved = await guardManualDelivery(manualDeliveryApiEnabled, () =>
        resolveEvidence(orderId, input ?? {}, storage, filesEnabled),
      );
      if ("ok" in resolved) {
        return { ...resolved, ...context };
      }
      plan = resolved;
      if (!input?.sellerAcknowledged || !input.termsVersion || !input.termsHash) {
        return fail("acknowledgment_required", context);
      }
      if (!matchesTermsPolicy(SELLER_ACK_POLICY, input.termsVersion, input.termsHash)) {
        return fail("acknowledgment_required", context);
      }
      buyerAcknowledged = await hasBuyerAcknowledged(tx, orderId);
      if (!buyerAcknowledged) {
        return fail("acknowledgment_required", context);
      }
      const storedSellerAck = await findSellerAcknowledgment(tx, orderId);
      if (
        storedSellerAck &&
        (storedSellerAck.userId !== actorUserId ||
          storedSellerAck.termsHash !== SELLER_ACK_POLICY.hash ||
          storedSellerAck.returnPolicyVersion !== returnPolicyVersion)
      ) {
        return fail("acknowledgment_required", context);
      }
    } else if (delivery.status !== "delivered") {
      return fail("delivery_not_delivered", context);
    }
    const decision = canTransition({
      action: "seller_deliver",
      orderStatus: currentStatus,
      delivery: toLifecycleDelivery(delivery),
      evidence: plan?.evidence ?? null,
      buyerAcknowledged,
      sellerAcknowledged: input?.sellerAcknowledged === true,
    });
    if (!decision.ok || decision.outcome === "replay") {
      return decision.ok ? { ok: true } : fail(decision.code, context);
    }
  }
  const occurredAt = new Date();
  const [updated] = await tx
    .update(orders)
    .set({ status: "delivered", deliveredAt: occurredAt, updatedAt: occurredAt })
    .where(and(eq(orders.id, orderId), eq(orders.status, "shipped")))
    .returning({ id: orders.id });
  if (!updated) {
    throw new LifecycleAbort("invalid_order_transition", context);
  }
  if (plan && delivery) {
    const marked = await markManualDelivered(tx, orderId);
    if (!marked) {
      throw new LifecycleAbort("invalid_order_transition", context);
    }
    await tx.insert(orderManualEvidence).values({
      orderId,
      deliveryId: delivery.id,
      type: plan.evidence.type,
      storageKey: plan.storageKey,
      contentType: plan.contentType,
      sizeBytes: plan.sizeBytes,
      sha256: plan.evidence.sha256,
      actorUserId,
    });
    await tx
      .insert(orderTermsAcknowledgments)
      .values({
        orderId,
        party: "seller",
        userId: actorUserId,
        scope: "manual_delivery",
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
        returnPolicyVersion,
      })
      .onConflictDoNothing();
  }
  await recordOrderStatusEvent(tx, {
    orderId,
    fromStatus: "shipped",
    toStatus: "delivered",
    actorRole: actor,
    actorUserId,
    occurredAt,
  });
  return { ok: true };
}
export async function deliver(
  userId: number,
  orderId: number,
  actor: Actor,
  input: SellerDeliverInput | null = null,
  storage: EvidenceStorage | null = null,
  filesEnabled = false,
  manualDeliveryApiEnabled = false,
): Promise<OrderLifecycleResult> {
  const scope: Scope = actor === "buyer" ? { buyerUserId: userId } : { sellerUserId: userId };
  if (!(await findScopedOrder(requireDb(), orderId, scope))) {
    return fail("not_found", { orderId });
  }
  let outcome: TransactionOutcome;
  try {
    outcome = await requireDb().transaction(async (tx) => {
      await lockOrder(tx, orderId);
      const current = await findScopedOrder(tx, orderId, scope, true);
      if (!current) {
        return fail("not_found", { orderId });
      }
      const delivery = await loadDelivery(tx, orderId, true);
      return applyDeliver(
        tx,
        orderId,
        current.status,
        delivery,
        actor,
        userId,
        input,
        storage,
        filesEnabled,
        manualDeliveryApiEnabled,
      );
    });
  } catch (error) {
    if (error instanceof LifecycleAbort) {
      return fail(error.code, error.context);
    }
    if (isDuplicateOrderStatusEventError(error)) {
      return fail("invalid_order_transition", {
        orderId,
        fromStatus: "shipped",
        toStatus: "delivered",
        actorRole: actor,
      });
    }
    throw error;
  }
  if (!outcome.ok) {
    return outcome;
  }
  const order =
    actor === "buyer"
      ? await getBuyerOrder(userId, orderId)
      : await getSellerOrder(userId, orderId);
  return order ? { ok: true, order } : fail("not_found", { orderId });
}
export async function listOrderEvents(
  userId: number,
  orderId: number,
  actor: Actor,
): Promise<OrderEventsResult> {
  const scope: Scope = actor === "buyer" ? { buyerUserId: userId } : { sellerUserId: userId };
  if (!(await findScopedOrder(requireDb(), orderId, scope))) {
    return fail("not_found", { orderId });
  }
  const rows = await requireDb()
    .select({
      fromStatus: orderStatusEvents.fromStatus,
      toStatus: orderStatusEvents.toStatus,
      actorRole: orderStatusEvents.actorRole,
      occurredAt: orderStatusEvents.occurredAt,
    })
    .from(orderStatusEvents)
    .where(eq(orderStatusEvents.orderId, orderId))
    .orderBy(asc(orderStatusEvents.occurredAt), asc(orderStatusEvents.id))
    .limit(ORDER_STATUS_EVENTS_MAX);
  return {
    ok: true,
    events: rows.map((row) => ({
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      actorRole: row.actorRole,
      occurredAt: row.occurredAt.toISOString(),
    })),
  };
}
export async function acknowledge(
  userId: number,
  orderId: number,
  input: AcknowledgeOrderBody,
  manualDeliveryApiEnabled: boolean,
): Promise<AcknowledgeResult> {
  if (!(await findScopedOrder(requireDb(), orderId, { buyerUserId: userId }))) {
    return fail("not_found", { orderId });
  }
  const returnPolicyVersion = normalizeReturnPolicyVersion(input.returnPolicyVersion);
  const writeAcknowledgment = () => {
    if (!matchesTermsPolicy(BUYER_TERMS_POLICY, input.termsVersion, input.termsHash)) {
      return fail("acknowledgment_required", { orderId, actorRole: "buyer" });
    }
    return requireDb().transaction(async (tx) => {
      await lockOrder(tx, orderId);
      await tx
        .insert(orderTermsAcknowledgments)
        .values({
          orderId,
          party: "buyer",
          userId,
          scope: input.scope,
          termsVersion: input.termsVersion,
          termsHash: input.termsHash,
          returnPolicyVersion,
        })
        .onConflictDoNothing();
      const [acknowledgment] = await tx
        .select({
          userId: orderTermsAcknowledgments.userId,
          party: orderTermsAcknowledgments.party,
          scope: orderTermsAcknowledgments.scope,
          termsVersion: orderTermsAcknowledgments.termsVersion,
          termsHash: orderTermsAcknowledgments.termsHash,
          returnPolicyVersion: orderTermsAcknowledgments.returnPolicyVersion,
          acknowledgedAt: orderTermsAcknowledgments.acknowledgedAt,
        })
        .from(orderTermsAcknowledgments)
        .where(
          and(
            eq(orderTermsAcknowledgments.orderId, orderId),
            eq(orderTermsAcknowledgments.party, "buyer"),
            eq(orderTermsAcknowledgments.scope, input.scope),
            eq(orderTermsAcknowledgments.termsVersion, input.termsVersion),
          ),
        )
        .limit(1);
      if (!acknowledgment) {
        throw new Error("acknowledgment insert returned no row");
      }
      if (
        acknowledgment.userId !== userId ||
        acknowledgment.termsHash !== input.termsHash ||
        acknowledgment.returnPolicyVersion !== returnPolicyVersion
      ) {
        return fail("acknowledgment_required", { orderId, actorRole: "buyer" });
      }
      return acknowledgment;
    });
  };
  const row = await guardManualDelivery(manualDeliveryApiEnabled, writeAcknowledgment);
  if (row && "ok" in row) {
    return { ...row, orderId, actorRole: "buyer" };
  }
  if (!row) {
    throw new Error("acknowledgment insert returned no row");
  }
  return {
    ok: true,
    acknowledgment: {
      party: "buyer",
      scope: row.scope as BuyerAckScope,
      termsVersion: row.termsVersion,
      termsHash: row.termsHash,
      returnPolicyVersion: row.returnPolicyVersion,
      acknowledgedAt: row.acknowledgedAt.toISOString(),
    },
  };
}
export async function createManualEvidenceUpload(
  userId: number,
  orderId: number,
  input: ManualEvidenceUploadRequest,
  storage: EvidenceStorage | null,
  filesEnabled: boolean,
): Promise<UploadResult> {
  const order = await findScopedOrder(requireDb(), orderId, { sellerUserId: userId });
  if (!order) {
    return fail("not_found", { orderId });
  }
  const delivery = await loadDelivery(requireDb(), orderId);
  const allowedOrder = order.status === "paid" || order.status === "shipped";
  const allowedDelivery = delivery?.status !== "canceled" && delivery?.status !== "failed";
  if (!allowedOrder || !allowedDelivery) {
    return fail("invalid_order_transition", { orderId, fromStatus: order.status });
  }
  const gate = canRequestManualEvidenceUpload(input.type, filesEnabled);
  if (!gate.allowed) {
    return fail(gate.code, { orderId });
  }
  if (!storage) {
    return fail("manual_evidence_files_disabled", { orderId });
  }
  try {
    const storageKey = createManualEvidenceStorageKey(orderId);
    const uploaded = await storage.createUploadUrl(storageKey, input.contentType, input.sizeBytes);
    return {
      ok: true,
      storageKey,
      uploadUrl: uploaded.url,
      expiresAt: uploaded.expiresAt,
    };
  } catch {
    return fail("manual_evidence_files_disabled", { orderId });
  }
}
export async function listManualEvidence(
  userId: number,
  orderId: number,
  actor: Actor,
  storage: EvidenceStorage | null,
  filesEnabled: boolean,
): Promise<EvidenceResult> {
  const scope: Scope = actor === "buyer" ? { buyerUserId: userId } : { sellerUserId: userId };
  if (!(await findScopedOrder(requireDb(), orderId, scope))) {
    return fail("not_found", { orderId });
  }
  const rows = await requireDb()
    .select({
      type: orderManualEvidence.type,
      storageKey: orderManualEvidence.storageKey,
      createdAt: orderManualEvidence.createdAt,
    })
    .from(orderManualEvidence)
    .where(and(eq(orderManualEvidence.orderId, orderId), isNull(orderManualEvidence.deletedAt)))
    .orderBy(desc(orderManualEvidence.createdAt), desc(orderManualEvidence.id))
    .limit(MANUAL_EVIDENCE_READ_MAX);
  const evidence: ManualEvidenceRead[] = [];
  for (const row of rows) {
    let previewUrl: string | null = null;
    if (
      (row.type === "receipt" || row.type === "photo") &&
      row.storageKey !== null &&
      filesEnabled &&
      storage
    ) {
      try {
        const object = await storage.head(row.storageKey);
        const readable =
          object !== null &&
          canReadManualEvidence(row.type, filesEnabled, object.scanStatus) &&
          (MANUAL_EVIDENCE_CONTENT_TYPES as readonly string[]).includes(object.contentType) &&
          object.sizeBytes > 0 &&
          object.sizeBytes <= MANUAL_EVIDENCE_FILE_MAX_BYTES;
        if (readable) {
          previewUrl = await storage.createReadUrl(row.storageKey);
        }
      } catch {
        previewUrl = null;
      }
    }
    evidence.push({
      type: row.type,
      createdAt: row.createdAt.toISOString(),
      previewUrl,
    });
  }
  return { ok: true, evidence };
}

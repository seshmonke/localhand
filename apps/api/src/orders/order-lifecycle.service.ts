import {
  ORDER_STATUS_EVENTS_MAX,
  type DeliveryProvider,
  type DeliveryStatus,
  type OrderActorRole,
  type OrderLifecycleErrorCode,
  type OrderStatus,
  type OrderStatusEvent,
  type OrderSummary,
} from "@localhand/shared";
import { and, asc, eq, sql } from "drizzle-orm";
import { requireDb } from "../db/client.js";
import { orderDeliveries, orderStatusEvents, orders, sellers, shops } from "../db/schema.js";
import { markManualSellerReported } from "../delivery/shipment.service.js";
import { recordOrderStatusEvent, type OrderDbTransaction } from "./order-lifecycle.audit.js";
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
};

export type LifecycleFailure = { ok: false; code: OrderLifecycleErrorCode } & FailureContext;
export type OrderLifecycleResult = { ok: true; order: OrderSummary } | LifecycleFailure;
export type OrderEventsResult = { ok: true; events: OrderStatusEvent[] } | LifecycleFailure;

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
    .select({
      id: orders.id,
      status: orders.status,
      shopId: orders.shopId,
      buyerUserId: orders.buyerUserId,
    })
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
  // Body is validated before the replay short-circuit: a CDEK ship never
  // accepts a track, and a manual body must match the stored track even on
  // replay. The client cannot probe or smuggle a status through a replay.
  if (trackNumber !== undefined) {
    if (delivery?.provider === "manual") {
      if (trackNumber !== delivery.trackNumber) {
        return fail("track_mismatch", context);
      }
    } else {
      return fail("invalid_request", context);
    }
  }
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
): Promise<TransactionOutcome> {
  const context = {
    orderId,
    fromStatus: currentStatus,
    toStatus: "delivered" as const,
    actorRole: actor,
  };
  const decision = canTransition({
    action: actor === "buyer" ? "buyer_deliver" : "seller_deliver",
    orderStatus: currentStatus,
    delivery: toLifecycleDelivery(delivery),
  });
  if (!decision.ok) {
    return fail(decision.code, context);
  }
  if (decision.outcome === "replay") {
    return { ok: true };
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
      return applyDeliver(tx, orderId, current.status, delivery, actor, userId);
    });
  } catch (error) {
    if (error instanceof LifecycleAbort) {
      return fail(error.code, error.context);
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

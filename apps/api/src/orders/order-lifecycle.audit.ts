import type { OrderActorRole, OrderStatus } from "@localhand/shared";
import { orderStatusEvents } from "../db/schema.js";
import type { requireDb } from "../db/client.js";

type Database = ReturnType<typeof requireDb>;
export type OrderDbTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type OrderStatusEventInput = {
  orderId: number;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  actorRole: OrderActorRole;
  actorUserId: number;
  occurredAt: Date;
};

/**
 * Appends the audit event inside the caller's transaction and returns its id.
 *
 * The unique `(order_id, to_status)` constraint is the replay guard: a
 * duplicate insert throws and aborts the transaction. There is deliberately no
 * `ON CONFLICT DO NOTHING` — a status change must never commit without its
 * event.
 */
export async function recordOrderStatusEvent(
  tx: OrderDbTransaction,
  input: OrderStatusEventInput,
): Promise<number> {
  const [row] = await tx
    .insert(orderStatusEvents)
    .values({
      orderId: input.orderId,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      actorRole: input.actorRole,
      actorUserId: input.actorUserId,
      occurredAt: input.occurredAt,
    })
    .returning({ id: orderStatusEvents.id });

  if (!row) {
    throw new Error("order status event insert returned no row");
  }
  return row.id;
}

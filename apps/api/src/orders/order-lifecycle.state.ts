import type {
  DeliveryProvider,
  DeliveryStatus,
  ManualEvidence,
  OrderLifecycleErrorCode,
  OrderStatus,
} from "@localhand/shared";

export type LifecycleDelivery = {
  provider: DeliveryProvider;
  status: DeliveryStatus;
  trackNumber: string | null;
};

type ShipCommand = {
  action: "ship";
  orderStatus: OrderStatus;
  delivery: LifecycleDelivery | null;
  /** Seller body: manual only, must match the stored track. */
  trackNumber?: string | null;
};

type DeliverCommand = {
  action: "buyer_deliver" | "seller_deliver";
  orderStatus: OrderStatus;
  delivery: LifecycleDelivery | null;
  evidence?: ManualEvidence | null;
  buyerAcknowledged?: boolean;
  sellerAcknowledged?: boolean;
};

export type LifecycleCommand = ShipCommand | DeliverCommand;

export type LifecycleTransition = {
  ok: true;
  outcome: "transition";
  toStatus: "shipped" | "delivered";
  timestampField: "shippedAt" | "deliveredAt";
};

export type LifecycleReplay = {
  ok: true;
  outcome: "replay";
  status: "shipped" | "delivered";
};

export type LifecycleFailure = { ok: false; code: OrderLifecycleErrorCode };

export type LifecycleDecision = LifecycleTransition | LifecycleReplay | LifecycleFailure;

export class OrderTransitionError extends Error {
  readonly code: OrderLifecycleErrorCode;

  constructor(code: OrderLifecycleErrorCode) {
    super(code);
    this.name = "OrderTransitionError";
    this.code = code;
  }
}

function fail(code: OrderLifecycleErrorCode): LifecycleFailure {
  return { ok: false, code };
}

function transition(toStatus: "shipped" | "delivered"): LifecycleTransition {
  return {
    ok: true,
    outcome: "transition",
    toStatus,
    timestampField: toStatus === "shipped" ? "shippedAt" : "deliveredAt",
  };
}

function replay(status: "shipped" | "delivered"): LifecycleReplay {
  return { ok: true, outcome: "replay", status };
}

function decideShip(command: ShipCommand): LifecycleDecision {
  if (command.orderStatus === "shipped") {
    return replay("shipped");
  }
  if (command.orderStatus === "delivered") {
    return fail("invalid_order_transition");
  }
  if (command.orderStatus !== "paid") {
    return fail("order_not_paid");
  }

  const delivery = command.delivery;
  if (!delivery) {
    return fail("shipment_required");
  }
  if (delivery.status === "canceled" || delivery.status === "failed") {
    return fail("shipment_required");
  }

  if (delivery.provider === "manual") {
    if (!delivery.trackNumber) {
      return fail("shipment_required");
    }
    if (command.trackNumber !== undefined && command.trackNumber !== delivery.trackNumber) {
      return fail("track_mismatch");
    }
    return transition("shipped");
  }

  // CDEK/fake registration (`created`) is not a handoff: no body is accepted
  // and only an actual carrier movement proves the shipment.
  if (command.trackNumber !== undefined && command.trackNumber !== null) {
    return fail("invalid_request");
  }
  if (delivery.status === "in_transit" || delivery.status === "delivered") {
    return transition("shipped");
  }
  if (delivery.status === "created") {
    return fail("delivery_not_in_transit");
  }
  return fail("shipment_required");
}

function decideBuyerDeliver(command: DeliverCommand): LifecycleDecision {
  if (command.orderStatus === "delivered") {
    return replay("delivered");
  }
  if (command.orderStatus !== "shipped") {
    return fail("order_not_shipped");
  }
  if (!command.delivery) {
    return fail("delivery_not_delivered");
  }
  if (command.delivery.provider === "manual") {
    return fail("buyer_confirm_unavailable");
  }
  if (command.delivery.status !== "delivered") {
    return fail("delivery_not_delivered");
  }
  return transition("delivered");
}

function decideSellerDeliver(command: DeliverCommand): LifecycleDecision {
  if (command.orderStatus === "delivered") {
    return replay("delivered");
  }
  if (command.orderStatus !== "shipped") {
    return fail("order_not_shipped");
  }

  const delivery = command.delivery;
  if (!delivery) {
    return fail("shipment_required");
  }
  if (delivery.status === "canceled" || delivery.status === "failed") {
    return fail("shipment_required");
  }

  if (delivery.provider === "manual") {
    if (delivery.status !== "seller_reported") {
      return fail("shipment_required");
    }
    if (!delivery.trackNumber) {
      return fail("shipment_required");
    }
    if (!command.evidence) {
      return fail("manual_evidence_required");
    }
    if (!command.buyerAcknowledged || !command.sellerAcknowledged) {
      return fail("acknowledgment_required");
    }
    return transition("delivered");
  }

  if (delivery.status !== "delivered") {
    return fail("delivery_not_delivered");
  }
  return transition("delivered");
}

function assertNever(value: never): never {
  throw new Error(`unknown order lifecycle action: ${String(value)}`);
}

/** Pure server-side decision; the client never supplies the target status. */
export function canTransition(command: LifecycleCommand): LifecycleDecision {
  switch (command.action) {
    case "ship":
      return decideShip(command);
    case "buyer_deliver":
      return decideBuyerDeliver(command);
    case "seller_deliver":
      return decideSellerDeliver(command);
    default:
      return assertNever(command);
  }
}

export function assertTransition(command: LifecycleCommand): LifecycleTransition | LifecycleReplay {
  const decision = canTransition(command);
  if (!decision.ok) {
    throw new OrderTransitionError(decision.code);
  }
  return decision;
}

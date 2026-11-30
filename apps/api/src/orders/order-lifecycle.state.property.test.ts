import {
  ORDER_LIFECYCLE_ERROR_CODES,
  type DeliveryProvider,
  type DeliveryStatus,
  type OrderStatus,
} from "@localhand/shared";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  canTransition,
  type LifecycleCommand,
  type LifecycleDelivery,
} from "./order-lifecycle.state.js";

const orderStatusArb = fc.constantFrom<OrderStatus>(
  "new",
  "payment_pending",
  "paid",
  "shipped",
  "delivered",
);
const providerArb = fc.constantFrom<DeliveryProvider>("cdek", "manual", "fake");
const deliveryStatusArb = fc.constantFrom<DeliveryStatus>(
  "quoted",
  "created",
  "in_transit",
  "seller_reported",
  "delivered",
  "canceled",
  "manual",
  "failed",
);
const actionArb = fc.constantFrom("ship", "buyer_deliver", "seller_deliver");
const deliveryArb: fc.Arbitrary<LifecycleDelivery> = fc.record({
  provider: providerArb,
  status: deliveryStatusArb,
  trackNumber: fc.option(fc.string(), { nil: null }),
});

const RANK: Record<OrderStatus, number> = {
  new: 0,
  payment_pending: 1,
  paid: 2,
  shipped: 3,
  delivered: 4,
};

function commandFor(
  action: LifecycleCommand["action"],
  orderStatus: OrderStatus,
  delivery: LifecycleDelivery,
): LifecycleCommand {
  if (action === "ship") {
    return { action, orderStatus, delivery };
  }
  return {
    action,
    orderStatus,
    delivery,
    evidence: null,
    buyerAcknowledged: true,
    sellerAcknowledged: true,
  };
}

describe("order lifecycle state machine (property-based)", () => {
  it("never moves backward and never jumps over a step", () => {
    fc.assert(
      fc.property(actionArb, orderStatusArb, deliveryArb, (action, orderStatus, delivery) => {
        const decision = canTransition(commandFor(action, orderStatus, delivery));
        if (decision.ok && decision.outcome === "replay") {
          expect(decision.status).toBe(orderStatus);
          expect(RANK[decision.status]).toBe(RANK[orderStatus]);
        } else if (decision.ok) {
          expect(RANK[decision.toStatus]).toBe(RANK[orderStatus] + 1);
          expect(decision.timestampField).toBe(
            decision.toStatus === "shipped" ? "shippedAt" : "deliveredAt",
          );
          expect(
            (orderStatus === "paid" && decision.toStatus === "shipped") ||
              (orderStatus === "shipped" && decision.toStatus === "delivered"),
          ).toBe(true);
        } else {
          expect(ORDER_LIFECYCLE_ERROR_CODES).toContain(decision.code);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("never reopens delivered", () => {
    fc.assert(
      fc.property(actionArb, deliveryArb, (action, delivery) => {
        const decision = canTransition(commandFor(action, "delivered", delivery));
        if (!decision.ok) {
          expect(ORDER_LIFECYCLE_ERROR_CODES).toContain(decision.code);
        } else if (decision.outcome === "replay") {
          expect(decision.status).toBe("delivered");
        } else {
          throw new Error("delivered must never transition again");
        }
      }),
      { numRuns: 100 },
    );
  });
});

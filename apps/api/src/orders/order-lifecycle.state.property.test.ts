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
          expect("timestampField" in decision).toBe(false);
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

  it("never delivers a manual seller_reported order without evidence and both acknowledgments", () => {
    const evidence = {
      type: "track" as const,
      ref: "TRACK-1",
      sha256: "a".repeat(64),
      storageKey: null,
    };
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        (hasEvidence, buyerAcknowledged, sellerAcknowledged) => {
          const decision = canTransition({
            action: "seller_deliver",
            orderStatus: "shipped",
            delivery: { provider: "manual", status: "seller_reported", trackNumber: "TRACK-1" },
            evidence: hasEvidence ? evidence : null,
            buyerAcknowledged,
            sellerAcknowledged,
          });
          if (hasEvidence && buyerAcknowledged && sellerAcknowledged) {
            expect(decision).toMatchObject({
              ok: true,
              outcome: "transition",
              toStatus: "delivered",
            });
            return;
          }
          expect(decision.ok).toBe(false);
          if (!decision.ok) {
            expect(decision.code).toBe(
              hasEvidence ? "acknowledgment_required" : "manual_evidence_required",
            );
          }
        },
      ),
      { numRuns: 50 },
    );
  });

  it("binds manual ship to the stored track and rejects any CDEK body", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 16 }),
        fc.option(fc.string({ maxLength: 16 }), { nil: undefined }),
        fc.boolean(),
        (storedTrack, bodyTrack, isCdek) => {
          const delivery = isCdek
            ? { provider: "cdek" as const, status: "in_transit" as const, trackNumber: "CDEK-1" }
            : { provider: "manual" as const, status: "manual" as const, trackNumber: storedTrack };
          const decision = canTransition({
            action: "ship",
            orderStatus: "paid",
            delivery,
            trackNumber: bodyTrack,
          });
          if (isCdek) {
            if (bodyTrack === undefined) {
              expect(decision).toMatchObject({
                ok: true,
                outcome: "transition",
                toStatus: "shipped",
              });
            } else {
              expect(decision).toEqual({ ok: false, code: "invalid_request" });
            }
          } else if (bodyTrack === undefined || bodyTrack === storedTrack) {
            expect(decision).toMatchObject({
              ok: true,
              outcome: "transition",
              toStatus: "shipped",
            });
          } else {
            expect(decision).toEqual({ ok: false, code: "track_mismatch" });
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});

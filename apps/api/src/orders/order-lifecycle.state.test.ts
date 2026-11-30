import type { DeliveryStatus, OrderStatus } from "@localhand/shared";
import { describe, expect, it } from "vitest";
import {
  OrderTransitionError,
  assertTransition,
  canTransition,
  type LifecycleDelivery,
} from "./order-lifecycle.state.js";

const sha256 = "a".repeat(64);
const evidence = {
  type: "receipt" as const,
  ref: "manual-evidence/1/receipt",
  sha256,
  storageKey: "manual-evidence/1/receipt",
};

function cdek(status: DeliveryStatus, trackNumber: string | null = null): LifecycleDelivery {
  return { provider: "cdek", status, trackNumber };
}

function manual(
  trackNumber: string | null = "TRACK-1",
  status: DeliveryStatus = "manual",
): LifecycleDelivery {
  return { provider: "manual", status, trackNumber };
}

function ship(
  delivery: LifecycleDelivery | null,
  orderStatus: OrderStatus = "paid",
  trackNumber?: string,
) {
  return canTransition({ action: "ship", orderStatus, delivery, trackNumber });
}

describe("ship transition", () => {
  it("allows a manual track and a CDEK handoff", () => {
    expect(ship(manual())).toMatchObject({ ok: true, outcome: "transition", toStatus: "shipped" });
    expect(ship(cdek("in_transit"))).toMatchObject({
      ok: true,
      outcome: "transition",
      toStatus: "shipped",
    });
    expect(ship(cdek("delivered"))).toMatchObject({ ok: true, outcome: "transition" });
  });

  it("rejects missing delivery/track and CDEK created without handoff", () => {
    expect(ship(null)).toEqual({ ok: false, code: "shipment_required" });
    expect(ship(manual(null))).toEqual({ ok: false, code: "shipment_required" });
    expect(ship(cdek("created"))).toEqual({ ok: false, code: "delivery_not_in_transit" });
    for (const status of ["quoted", "canceled", "failed"] as const) {
      expect(ship(cdek(status))).toEqual({ ok: false, code: "shipment_required" });
    }
    for (const status of ["canceled", "failed"] as const) {
      expect(ship(manual("TRACK-1", status))).toEqual({ ok: false, code: "shipment_required" });
    }
  });

  it("binds the manual body to the stored track and rejects a CDEK body", () => {
    expect(ship(manual(), "paid", "TRACK-1")).toMatchObject({ ok: true });
    expect(ship(manual(), "paid", "OTHER")).toEqual({ ok: false, code: "track_mismatch" });
    expect(ship(cdek("in_transit"), "paid", "TRACK-1")).toEqual({
      ok: false,
      code: "invalid_request",
    });
  });

  it("rejects early/backward transitions and replays the target state", () => {
    expect(ship(null, "new")).toEqual({ ok: false, code: "order_not_paid" });
    expect(ship(null, "payment_pending")).toEqual({ ok: false, code: "order_not_paid" });
    expect(ship(null, "delivered")).toEqual({ ok: false, code: "invalid_order_transition" });
    expect(ship(null, "shipped")).toEqual({ ok: true, outcome: "replay", status: "shipped" });
  });
});

describe("deliver transition", () => {
  it("lets the buyer confirm only a tracked delivery marked delivered", () => {
    const decide = (delivery: LifecycleDelivery | null, orderStatus: OrderStatus = "shipped") =>
      canTransition({ action: "buyer_deliver", orderStatus, delivery });
    expect(decide(cdek("delivered"))).toMatchObject({
      ok: true,
      outcome: "transition",
      toStatus: "delivered",
    });
    expect(decide(cdek("created"))).toEqual({ ok: false, code: "delivery_not_delivered" });
    expect(decide(cdek("in_transit"))).toEqual({ ok: false, code: "delivery_not_delivered" });
    expect(decide(manual())).toEqual({ ok: false, code: "buyer_confirm_unavailable" });
    expect(decide(cdek("delivered"), "paid")).toEqual({ ok: false, code: "order_not_shipped" });
    expect(decide(cdek("delivered"), "delivered")).toEqual({
      ok: true,
      outcome: "replay",
      status: "delivered",
    });
  });

  it("lets the seller finish a manual delivery only with track, evidence and acks", () => {
    const decide = (overrides: Record<string, unknown> = {}) =>
      canTransition({
        action: "seller_deliver",
        orderStatus: "shipped",
        delivery: manual("TRACK-1", "seller_reported"),
        evidence,
        buyerAcknowledged: true,
        sellerAcknowledged: true,
        ...overrides,
      });
    expect(decide()).toMatchObject({ ok: true, outcome: "transition", toStatus: "delivered" });
    expect(decide({ delivery: manual(null) })).toEqual({ ok: false, code: "shipment_required" });
    expect(decide({ delivery: manual("TRACK-1", "manual") })).toEqual({
      ok: false,
      code: "shipment_required",
    });
    for (const status of ["canceled", "failed"] as const) {
      expect(decide({ delivery: manual("TRACK-1", status) })).toEqual({
        ok: false,
        code: "shipment_required",
      });
    }
    expect(decide({ evidence: null })).toEqual({ ok: false, code: "manual_evidence_required" });
    expect(decide({ buyerAcknowledged: false })).toEqual({
      ok: false,
      code: "acknowledgment_required",
    });
    expect(decide({ sellerAcknowledged: false })).toEqual({
      ok: false,
      code: "acknowledgment_required",
    });
  });

  it("lets the seller confirm a carrier delivery; replay is a no-op", () => {
    const decide = (delivery: LifecycleDelivery | null) =>
      canTransition({
        action: "seller_deliver",
        orderStatus: "shipped",
        delivery,
        sellerAcknowledged: true,
      });
    expect(decide(cdek("delivered"))).toMatchObject({
      ok: true,
      outcome: "transition",
      toStatus: "delivered",
    });
    expect(decide(cdek("in_transit"))).toEqual({ ok: false, code: "delivery_not_delivered" });
    expect(decide(null)).toEqual({ ok: false, code: "shipment_required" });
  });
});

describe("unknown action", () => {
  it("throws instead of falling through to seller deliver", () => {
    expect(() => canTransition({ action: "refund" } as never)).toThrow(
      /unknown order lifecycle action/,
    );
  });
});

describe("assertTransition", () => {
  it("returns an allowed decision and throws a typed error otherwise", () => {
    expect(
      assertTransition({ action: "ship", orderStatus: "paid", delivery: manual() }),
    ).toMatchObject({ ok: true });
    let error: unknown;
    try {
      assertTransition({ action: "ship", orderStatus: "new", delivery: null });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(OrderTransitionError);
    expect((error as OrderTransitionError).code).toBe("order_not_paid");
  });
});

import { describe, expect, it, vi } from "vitest";
import { guardManualDelivery } from "./order-lifecycle.manual-gate.js";

const buyerSentinel = { profile: "buyer" };
const sellerSentinel = { profile: "seller" };

describe("guardManualDelivery", () => {
  it("MG-BUYER-ON delegates once and returns the buyer sentinel unchanged", () => {
    const next = vi.fn(() => buyerSentinel);

    expect(guardManualDelivery(true, next)).toBe(buyerSentinel);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("MG-SELLER-ON delegates once and returns the seller sentinel unchanged", () => {
    const next = vi.fn(() => sellerSentinel);

    expect(guardManualDelivery(true, next)).toBe(sellerSentinel);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("MG-BUYER-OFF denies without calling the buyer continuation", () => {
    const next = vi.fn(() => buyerSentinel);
    const result = guardManualDelivery(false, next);

    expect.soft(result).toStrictEqual({ ok: false, code: "manual_delivery_disabled" });
    expect.soft(next).not.toHaveBeenCalled();
  });

  it("MG-SELLER-OFF denies without calling the seller continuation", () => {
    const next = vi.fn(() => sellerSentinel);
    const result = guardManualDelivery(false, next);

    expect.soft(result).toStrictEqual({ ok: false, code: "manual_delivery_disabled" });
    expect.soft(next).not.toHaveBeenCalled();
  });
});

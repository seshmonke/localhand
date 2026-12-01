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
});

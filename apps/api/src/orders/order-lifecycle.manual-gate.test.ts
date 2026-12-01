import fc from "fast-check";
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

  it("MG-GUARD-STRICT denies truthy non-booleans without delegation", () => {
    for (const enabled of [1 as unknown as boolean, "true" as unknown as boolean]) {
      const next = vi.fn(() => buyerSentinel);
      const result = guardManualDelivery(enabled, next);

      expect.soft(result).toStrictEqual({ ok: false, code: "manual_delivery_disabled" });
      expect.soft(next).not.toHaveBeenCalled();
    }
  });

  it("MG-PROP delegates exactly once only when enabled for either callback profile", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.integer(), (enabled, marker) => {
        for (const { profile } of [buyerSentinel, sellerSentinel]) {
          const sentinel = { profile, marker };
          const next = vi.fn(() => sentinel);
          const result = guardManualDelivery(enabled, next);

          expect(next).toHaveBeenCalledTimes(enabled ? 1 : 0);
          if (enabled) {
            expect(result).toBe(sentinel);
          } else {
            expect(result).toStrictEqual({ ok: false, code: "manual_delivery_disabled" });
          }
        }
      }),
      { seed: 5212026, numRuns: 100 },
    );
  });
});

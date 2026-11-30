import { afterEach, describe, expect, it, vi } from "vitest";
import { isBuyerConfirmDeliveredEnabled, isManualDeliveryAckEnabled } from "./features.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buyer lifecycle flags", () => {
  it("defaults to off when the env is not set", () => {
    expect(isBuyerConfirmDeliveredEnabled()).toBe(false);
    expect(isManualDeliveryAckEnabled()).toBe(false);
  });

  it("enables only for the literal true", () => {
    vi.stubEnv("VITE_BUYER_CONFIRM_DELIVERED_ENABLED", "true");
    vi.stubEnv("VITE_MANUAL_DELIVERY_ACK_ENABLED", "1");
    expect(isBuyerConfirmDeliveredEnabled()).toBe(true);
    expect(isManualDeliveryAckEnabled()).toBe(false);
  });

  it("accepts independent flags", () => {
    vi.stubEnv("VITE_BUYER_CONFIRM_DELIVERED_ENABLED", "false");
    vi.stubEnv("VITE_MANUAL_DELIVERY_ACK_ENABLED", "true");
    expect(isBuyerConfirmDeliveredEnabled()).toBe(false);
    expect(isManualDeliveryAckEnabled()).toBe(true);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  nextOrderListTrail,
  previousOrderListTrail,
  syncOrderListTrail,
} from "./order-list-navigation.js";

beforeEach(() => sessionStorage.clear());

describe("order cursor trail without storage", () => {
  it("keeps the in-tab history when sessionStorage is unavailable", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    try {
      expect(syncOrderListTrail("buyer", "a")).toEqual({ current: "a", previous: [] });
      expect(nextOrderListTrail("buyer", "a", "b")).toEqual({
        current: "b",
        previous: ["a"],
      });
      expect(previousOrderListTrail("buyer")).toEqual({
        cursor: "a",
        trail: { current: "a", previous: [] },
      });
    } finally {
      getItem.mockRestore();
      setItem.mockRestore();
    }
  });
});

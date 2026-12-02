import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearOrderListTrail,
  nextOrderListTrail,
  orderListTrailStorageKey,
  previousOrderListTrail,
  syncOrderListTrail,
  writeOrderListTrail,
} from "./order-list-navigation.js";

beforeEach(() => {
  sessionStorage.clear();
  for (const scope of ["buyer", "seller"] as const) {
    writeOrderListTrail(scope, { current: null, previous: [] });
  }
});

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

  it("keeps the in-tab trail when only writes are denied", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      expect(syncOrderListTrail("buyer", "a")).toEqual({ current: "a", previous: [] });
      expect(nextOrderListTrail("buyer", "a", "b")).toEqual({
        current: "b",
        previous: ["a"],
      });
      expect(syncOrderListTrail("buyer", "b")).toEqual({
        current: "b",
        previous: ["a"],
      });
      expect(previousOrderListTrail("buyer")).toEqual({
        cursor: "a",
        trail: { current: "a", previous: [] },
      });
    } finally {
      setItem.mockRestore();
    }
  });

  it("keeps buyer and seller trails independent when writes are denied", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      syncOrderListTrail("buyer", "buyer-1");
      nextOrderListTrail("buyer", "buyer-1", "buyer-2");
      syncOrderListTrail("seller", "seller-1");
      nextOrderListTrail("seller", "seller-1", "seller-2");

      expect(syncOrderListTrail("buyer", "buyer-2")).toEqual({
        current: "buyer-2",
        previous: ["buyer-1"],
      });
      expect(syncOrderListTrail("seller", "seller-2")).toEqual({
        current: "seller-2",
        previous: ["seller-1"],
      });
      expect(previousOrderListTrail("buyer")).toEqual({
        cursor: "buyer-1",
        trail: { current: "buyer-1", previous: [] },
      });
      expect(previousOrderListTrail("seller")).toEqual({
        cursor: "seller-1",
        trail: { current: "seller-1", previous: [] },
      });
    } finally {
      setItem.mockRestore();
    }
  });
});

describe("order cursor trail with working storage", () => {
  it("keeps history on the same cursor and resets on a different URL cursor", () => {
    expect(syncOrderListTrail("buyer", "a")).toEqual({ current: "a", previous: [] });
    expect(nextOrderListTrail("buyer", "a", "b")).toEqual({
      current: "b",
      previous: ["a"],
    });
    expect(syncOrderListTrail("buyer", "b")).toEqual({
      current: "b",
      previous: ["a"],
    });
    expect(syncOrderListTrail("buyer", "deep-link")).toEqual({
      current: "deep-link",
      previous: [],
    });
  });

  it("clears the history on reset", () => {
    syncOrderListTrail("buyer", "a");
    nextOrderListTrail("buyer", "a", "b");

    clearOrderListTrail("buyer");

    expect(syncOrderListTrail("buyer", null)).toEqual({ current: null, previous: [] });
    expect(previousOrderListTrail("buyer")).toBeNull();
  });

  it("best-effort clears stale storage when removeItem throws", () => {
    syncOrderListTrail("buyer", "a");
    nextOrderListTrail("buyer", "a", "b");
    const removeItem = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    try {
      clearOrderListTrail("buyer");
    } finally {
      removeItem.mockRestore();
    }

    expect(JSON.parse(sessionStorage.getItem(orderListTrailStorageKey("buyer"))!)).toEqual({
      current: null,
      previous: [],
    });
    expect(syncOrderListTrail("buyer", null)).toEqual({ current: null, previous: [] });
  });
});

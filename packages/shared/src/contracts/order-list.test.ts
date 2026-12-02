import { describe, expect, it } from "vitest";
import {
  CheckoutResponseSchema,
  ORDER_LIST_CURSOR_MAX_LENGTH,
  ORDER_LIST_LIMIT_DEFAULT,
  ORDER_LIST_LIMIT_MAX,
  OrderListCursorSchema,
  OrderListQuerySchema,
  OrderListResponseSchema,
} from "./order.js";

const cursor = "MjAyNi0xMi0wMVQxMjowMDowMC4xMjM0NTZafDQy";

describe("order list contract", () => {
  it("defaults limit to 20, coerces boundaries and ignores unknown params", () => {
    expect([ORDER_LIST_LIMIT_DEFAULT, ORDER_LIST_LIMIT_MAX, ORDER_LIST_CURSOR_MAX_LENGTH]).toEqual([
      20, 50, 128,
    ]);
    expect(OrderListQuerySchema.parse({})).toEqual({ limit: 20 });
    expect(OrderListQuerySchema.parse({ limit: "1" })).toEqual({ limit: 1 });
    expect(OrderListQuerySchema.parse({ cursor, limit: "50", foo: "bar" })).toEqual({
      cursor,
      limit: 50,
    });
  });

  it("rejects invalid query, cursor and response shapes", () => {
    for (const query of [
      { limit: "0" },
      { limit: "51" },
      { limit: "1.5" },
      { limit: "abc" },
      { limit: "" },
      { limit: ["10", "20"] },
      { cursor: "" },
      { cursor: `${cursor}=` },
      { cursor: "a".repeat(129) },
      { cursor: "a.b" },
      { cursor: ["a", "b"] },
    ]) {
      expect(OrderListQuerySchema.safeParse(query).success).toBe(false);
    }
    expect(OrderListCursorSchema.safeParse("a".repeat(128)).success).toBe(true);
    for (const value of ["", "a=b", "a b", "a.b", "a".repeat(129)]) {
      expect(OrderListCursorSchema.safeParse(value).success).toBe(false);
    }
    for (const response of [
      { orders: [] },
      { orders: [], total: 0 },
      { orders: [], total: -1, nextCursor: null },
      { orders: [], total: 1.5, nextCursor: null },
      { orders: [], total: 0, nextCursor: "" },
      { orders: [], total: 0, nextCursor: 42 },
    ]) {
      expect(OrderListResponseSchema.safeParse(response).success).toBe(false);
    }
  });

  it("accepts the cursor response and leaves checkout unchanged", () => {
    expect(OrderListResponseSchema.parse({ orders: [], total: 3, nextCursor: cursor })).toEqual({
      orders: [],
      total: 3,
      nextCursor: cursor,
    });
    expect(CheckoutResponseSchema.parse({ orders: [], total: 5, nextCursor: cursor })).toEqual({
      orders: [],
    });
  });

  it("declares exactly the public list fields, including no optional additions", () => {
    expect(Object.keys(OrderListResponseSchema.shape).sort()).toEqual([
      "nextCursor",
      "orders",
      "total",
    ]);
  });
});

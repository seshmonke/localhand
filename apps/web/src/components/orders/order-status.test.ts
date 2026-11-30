import type { OrderStatus } from "@localhand/shared";
import { describe, expect, it } from "vitest";
import { orderStatusKey, orderStatusLabel } from "./order-status.js";

const statuses: OrderStatus[] = ["new", "payment_pending", "paid"];

describe("order-status", () => {
  it("maps every paid-before status to a literal catalog key", () => {
    expect(statuses.map(orderStatusKey)).toEqual([
      "order.status.new",
      "order.status.payment_pending",
      "order.status.paid",
    ]);
  });

  it("keeps the labels that shared used to provide", () => {
    expect(statuses.map(orderStatusLabel)).toEqual(["Новый", "Ожидает оплаты", "Оплачен"]);
  });

  it("uses the compile-only paid fallback for shipped/delivered until C2", () => {
    expect(orderStatusKey("shipped")).toBe("order.status.paid");
    expect(orderStatusKey("delivered")).toBe("order.status.paid");
    expect(orderStatusLabel("shipped")).toBe("Оплачен");
  });
});

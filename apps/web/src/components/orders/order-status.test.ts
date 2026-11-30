import type { OrderStatus } from "@localhand/shared";
import { describe, expect, it } from "vitest";
import { orderStatusKey, orderStatusLabel } from "./order-status.js";

const statuses: OrderStatus[] = ["new", "payment_pending", "paid", "shipped", "delivered"];

describe("order-status", () => {
  it("maps every lifecycle status to a literal catalog key", () => {
    expect(statuses.map(orderStatusKey)).toEqual([
      "order.status.new",
      "order.status.payment_pending",
      "order.status.paid",
      "order.status.shipped",
      "order.status.delivered",
    ]);
  });

  it("labels every lifecycle status", () => {
    expect(statuses.map(orderStatusLabel)).toEqual([
      "Новый",
      "Ожидает оплаты",
      "Оплачен",
      "Отправлен",
      "Доставлен",
    ]);
  });
});

import type { OrderSummary } from "@localhand/shared";

/** Wire response for `GET /orders/mine` and `GET /seller/orders`. */
export function orderList(
  orders: OrderSummary[],
  overrides: { total?: number; nextCursor?: string | null } = {},
) {
  return {
    orders,
    total: overrides.total ?? orders.length,
    nextCursor: overrides.nextCursor ?? null,
  };
}

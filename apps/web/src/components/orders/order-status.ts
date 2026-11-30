import { t } from "@localhand/i18n";
import type { OrderStatus } from "@localhand/shared";

export type OrderStatusKey =
  | "order.status.new"
  | "order.status.payment_pending"
  | "order.status.paid"
  | "order.status.shipped"
  | "order.status.delivered";

/**
 * Shared owns the status union, web owns the copy. Keep the keys literal:
 * `packages/shared` must not import `@localhand/i18n` (ADR 0006), and the
 * i18n scanner only counts literal `t("…")` calls as production usages.
 */
const ORDER_STATUS_KEYS: Record<OrderStatus, OrderStatusKey> = {
  new: "order.status.new",
  payment_pending: "order.status.payment_pending",
  paid: "order.status.paid",
  shipped: "order.status.shipped",
  delivered: "order.status.delivered",
};

const ORDER_STATUS_LABEL_BUILDERS: Record<OrderStatusKey, () => string> = {
  "order.status.new": () => t("order.status.new"),
  "order.status.payment_pending": () => t("order.status.payment_pending"),
  "order.status.paid": () => t("order.status.paid"),
  "order.status.shipped": () => t("order.status.shipped"),
  "order.status.delivered": () => t("order.status.delivered"),
};

export function orderStatusKey(status: OrderStatus): OrderStatusKey {
  return ORDER_STATUS_KEYS[status];
}

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABEL_BUILDERS[orderStatusKey(status)]();
}

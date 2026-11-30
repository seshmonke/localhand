import { t } from "@localhand/i18n";
import type { OrderStatus } from "@localhand/shared";

export type OrderStatusKey =
  "order.status.new" | "order.status.payment_pending" | "order.status.paid";

/**
 * Shared owns the status union, web owns the copy. Keep the keys literal:
 * `packages/shared` must not import `@localhand/i18n` (ADR 0006), and the
 * i18n scanner only counts literal `t("…")` calls as production usages.
 *
 * A1 adds the lifecycle statuses to the contract before C2 adds their copy.
 * Until C2, map them onto the paid badge: no API returns those statuses yet,
 * and this keeps the strict `Record<OrderStatus, …>` compiling without
 * shipping unreviewed production strings.
 */
type BaseOrderStatus = Exclude<OrderStatus, "shipped" | "delivered">;

const ORDER_STATUS_KEYS: Record<BaseOrderStatus, OrderStatusKey> = {
  new: "order.status.new",
  payment_pending: "order.status.payment_pending",
  paid: "order.status.paid",
};

const ORDER_STATUS_LABEL_BUILDERS: Record<OrderStatusKey, () => string> = {
  "order.status.new": () => t("order.status.new"),
  "order.status.payment_pending": () => t("order.status.payment_pending"),
  "order.status.paid": () => t("order.status.paid"),
};

export function orderStatusKey(status: OrderStatus): OrderStatusKey {
  if (status === "shipped" || status === "delivered") {
    return "order.status.paid";
  }
  return ORDER_STATUS_KEYS[status];
}

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABEL_BUILDERS[orderStatusKey(status)]();
}

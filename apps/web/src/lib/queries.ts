import { useQuery, type QueryClient } from "@tanstack/react-query";
import {
  ORDER_LIST_LIMIT_DEFAULT,
  type CatalogQuery,
  type DeliveryStatus,
} from "@localhand/shared";
import {
  ApiError,
  fetchCatalog,
  fetchMe,
  fetchMyOrders,
  fetchOrder,
  fetchOrderEvents,
  fetchOrderManualEvidence,
  fetchOrderPayment,
  fetchProduct,
  fetchSellerDelivery,
  fetchSellerDeliveryTariffs,
  fetchSellerOrder,
  fetchSellerOrderEvents,
  fetchSellerOrderPayment,
  fetchSellerOrders,
  fetchSellerPaymentAccount,
  fetchSellerProducts,
  fetchSellerShop,
  fetchShop,
} from "./api.js";

export const authKeys = {
  me: ["auth", "me"] as const,
};

export const sellerKeys = {
  all: ["seller"] as const,
  shop: ["seller", "shop"] as const,
  products: ["seller", "products"] as const,
  orders: ["seller", "orders"] as const,
  ordersList: (cursor: string | null, limit: number) =>
    ["seller", "orders", { cursor, limit }] as const,
  order: (id: number) => ["seller", "orders", id] as const,
  orderPayment: (id: number) => ["seller", "orders", id, "payment"] as const,
  events: (id: number) => ["seller", "orders", id, "events"] as const,
  delivery: (id: number) => ["seller", "orders", id, "delivery"] as const,
  deliveryTariffs: (id: number) => ["seller", "orders", id, "delivery", "tariffs"] as const,
  paymentsAccount: ["seller", "payments", "account"] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  mine: ["orders", "mine"] as const,
  mineList: (cursor: string | null, limit: number) =>
    ["orders", "mine", { cursor, limit }] as const,
  detail: (id: number) => ["orders", "detail", id] as const,
  payment: (id: number) => ["orders", "detail", id, "payment"] as const,
  events: (id: number) => ["orders", "detail", id, "events"] as const,
  evidence: (id: number) => ["orders", "detail", id, "evidence"] as const,
};

export type OrderListScope = "buyer" | "seller";

export async function clearSellerQueries(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: sellerKeys.all });
  queryClient.removeQueries({ queryKey: sellerKeys.all });
}

export async function clearBuyerQueries(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: orderKeys.all });
  queryClient.removeQueries({ queryKey: orderKeys.all });
}

export function useMeQuery() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    retry: false,
  });
}

export function useSellerShopQuery() {
  return useQuery({
    queryKey: sellerKeys.shop,
    queryFn: fetchSellerShop,
  });
}

export function useSellerProductsQuery(enabled = true) {
  return useQuery({
    queryKey: sellerKeys.products,
    queryFn: fetchSellerProducts,
    enabled,
  });
}

export function useMyOrdersQuery(cursor: string | null = null) {
  const limit = ORDER_LIST_LIMIT_DEFAULT;
  return useQuery({
    queryKey: orderKeys.mineList(cursor, limit),
    queryFn: () => fetchMyOrders(cursor, limit),
    retry: false,
  });
}

export function useOrderQuery(id: number) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => fetchOrder(id),
    enabled: Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useOrderEventsQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: orderKeys.events(id),
    queryFn: () => fetchOrderEvents(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useOrderEvidenceQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: orderKeys.evidence(id),
    queryFn: () => fetchOrderManualEvidence(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useSellerOrdersQuery(enabled = true, cursor: string | null = null) {
  const limit = ORDER_LIST_LIMIT_DEFAULT;
  return useQuery({
    queryKey: sellerKeys.ordersList(cursor, limit),
    queryFn: () => fetchSellerOrders(cursor, limit),
    enabled,
    retry: false,
  });
}

export function useSellerOrderQuery(id: number) {
  return useQuery({
    queryKey: sellerKeys.order(id),
    queryFn: () => fetchSellerOrder(id),
    enabled: Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useSellerOrderEventsQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: sellerKeys.events(id),
    queryFn: () => fetchSellerOrderEvents(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useSellerPaymentAccountQuery() {
  return useQuery({
    queryKey: sellerKeys.paymentsAccount,
    queryFn: fetchSellerPaymentAccount,
    retry: false,
  });
}

export type OrderPaymentQueryOptions = {
  enabled?: boolean;
  /** Poll every 3s while a return-from-provider flow is waiting for a result. */
  poll?: boolean;
};

export function useOrderPaymentQuery(id: number, options: OrderPaymentQueryOptions = {}) {
  return useQuery({
    queryKey: orderKeys.payment(id),
    queryFn: () => fetchOrderPayment(id),
    enabled: (options.enabled ?? true) && Number.isInteger(id) && id > 0,
    retry: false,
    refetchInterval: options.poll
      ? (query) => {
          const status = query.state.data?.payment?.status;
          return status === undefined || status === "pending" ? 3_000 : false;
        }
      : false,
  });
}

export function useSellerOrderPaymentQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: sellerKeys.orderPayment(id),
    queryFn: () => fetchSellerOrderPayment(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    retry: false,
  });
}

const DELIVERY_POLL_INTERVAL_MS = 15_000;
const LIVE_DELIVERY_STATUSES: ReadonlySet<DeliveryStatus> = new Set(["created", "in_transit"]);

export function useSellerOrderDeliveryQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: sellerKeys.delivery(id),
    queryFn: () => fetchSellerDelivery(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    staleTime: 5_000,
    retry: false,
    refetchInterval: (query) => {
      const error = query.state.error;
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
        return false;
      }
      const status = query.state.data?.delivery.status;
      return status !== undefined && LIVE_DELIVERY_STATUSES.has(status)
        ? DELIVERY_POLL_INTERVAL_MS
        : false;
    },
  });
}

export function useSellerDeliveryTariffsQuery(id: number, enabled = false) {
  return useQuery({
    queryKey: sellerKeys.deliveryTariffs(id),
    queryFn: () => fetchSellerDeliveryTariffs(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
    retry: false,
  });
}

export function useCatalogQuery(query: CatalogQuery) {
  return useQuery({
    queryKey: ["catalog", query.q ?? "", query.sort, query.page, query.pageSize],
    queryFn: () => fetchCatalog(query),
  });
}

export function useShopQuery(slug: string) {
  return useQuery({
    queryKey: ["shop", slug],
    queryFn: () => fetchShop(slug),
    enabled: slug.length > 0,
  });
}

export function useProductQuery(id: number) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProduct(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

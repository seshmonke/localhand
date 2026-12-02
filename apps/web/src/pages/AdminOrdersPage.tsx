import { formatRubles, kopecks, type OrderSummary } from "@localhand/shared";
import { Button, buttonVariants } from "@localhand/ui";
import { useQueries } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { pluralizeItems } from "../cart/item-count.js";
import { focusOrderListStateHeading } from "../components/orders/focusOrderListStateHeading.js";
import {
  OrderListLiveRegion,
  useOrderListAnnouncement,
} from "../components/orders/OrderListAnnouncement.js";
import { OrderListPagination } from "../components/orders/OrderListPagination.js";
import { OrderListResetState } from "../components/orders/OrderListResetState.js";
import { ScreenState } from "../components/ScreenState.js";
import { PaymentReadStatus, type PaymentRead } from "../components/admin/payment-read.js";
import { SessionExpiredState } from "../components/admin/SessionExpiredState.js";
import { PageHeader, PageShell, Stack } from "../components/layout/index.js";
import { ApiError, fetchSellerOrderPayment } from "../lib/api.js";
import { sellerKeys, useSellerOrdersQuery, useSellerShopQuery } from "../lib/queries.js";
import { useOrderListNavigation } from "../lib/use-order-list-navigation.js";
import { formatOrderDate, formatOrderPhone, OrderStatusBadge } from "./OrdersPage.js";

export function AdminOrdersPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const nav = useOrderListNavigation("seller");
  const shopQuery = useSellerShopQuery();
  const shop = shopQuery.data?.shop ?? null;
  const ordersQuery = useSellerOrdersQuery(shop !== null, nav.cursor);
  const orders = ordersQuery.data?.orders ?? [];
  const total = ordersQuery.data?.total ?? 0;
  const nextCursor = ordersQuery.data?.nextCursor ?? null;
  const invalidCursor =
    ordersQuery.isError &&
    ordersQuery.error instanceof ApiError &&
    ordersQuery.error.status === 400 &&
    nav.cursor !== null;
  const outOfRange =
    ordersQuery.isSuccess && total > 0 && orders.length === 0 && nav.cursor !== null;
  const paymentQueries = useQueries({
    queries: orders.map((order) => ({
      queryKey: sellerKeys.orderPayment(order.id),
      queryFn: () => fetchSellerOrderPayment(order.id),
      retry: false,
      staleTime: 15_000,
    })),
  });
  const paymentReads: PaymentRead[] = orders.map((order, index) => {
    const query = paymentQueries[index];
    if (!query || query.isPending) {
      return { kind: "loading" };
    }
    if (query.isError) {
      return {
        kind: "error",
        retry: () => void query.refetch(),
        rateLimited: query.error instanceof ApiError && query.error.status === 429,
      };
    }
    return { kind: "ready", payment: query.data?.payment ?? null };
  });
  const listRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLDivElement>(null);
  const focusAfterNavigation = useRef(false);
  const { announcement, announce } = useOrderListAnnouncement();

  useEffect(() => {
    if (!focusAfterNavigation.current || !ordersQuery.isSuccess) {
      return;
    }
    focusAfterNavigation.current = false;
    if (outOfRange || orders.length === 0) {
      announce("");
      focusOrderListStateHeading(stateRef.current);
      return;
    }
    announce(t("orders.pagination.loaded", { count: orders.length }));
    listRef.current?.focus();
  }, [announce, location.search, orders.length, ordersQuery.isSuccess, outOfRange, t]);

  function goNext() {
    if (nextCursor === null) {
      return;
    }
    focusAfterNavigation.current = true;
    nav.next(nextCursor);
  }

  function goPrev() {
    focusAfterNavigation.current = true;
    nav.prev();
  }

  function resetToList() {
    focusAfterNavigation.current = true;
    nav.reset();
  }

  return (
    <PageShell size="admin">
      <Stack gap={6}>
        <PageHeader
          size="admin"
          eyebrow={t("admin.order.eyebrow")}
          title={t("admin.order.list.title")}
          description={
            shop ? t("admin.order.list.description.shop") : t("admin.order.list.description.noShop")
          }
        />

        <OrderListLiveRegion announcement={announcement} />

        <div ref={stateRef}>
          {shopQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.order.shop.loading.title")}
              description={t("admin.order.shop.loading.description")}
            />
          ) : null}

          {shopQuery.isError ? (
            <OrdersLoadError
              error={shopQuery.error}
              onRetry={() => void shopQuery.refetch()}
              next={`${location.pathname}${location.search}`}
            />
          ) : null}

          {shopQuery.isSuccess && !shop ? (
            <ScreenState
              kind="empty"
              title={t("admin.order.shop.empty.title")}
              description={t("admin.order.shop.empty.description")}
              action={
                <Link to="/admin/shop" className={buttonVariants({ variant: "outline" })}>
                  {t("admin.order.shop.empty.action")}
                </Link>
              }
            />
          ) : null}

          {shop ? (
            <>
              {ordersQuery.isPending ? (
                <ScreenState
                  kind="loading"
                  title={t("admin.order.list.loading.title")}
                  description={t("admin.order.list.loading.description")}
                />
              ) : null}

              {invalidCursor ? (
                <OrderListResetState variant="invalid" onReset={resetToList} />
              ) : null}

              {outOfRange ? (
                <OrderListResetState variant="outOfRange" onReset={resetToList} />
              ) : null}

              {ordersQuery.isError && !invalidCursor ? (
                <OrdersLoadError
                  error={ordersQuery.error}
                  onRetry={() => void ordersQuery.refetch()}
                  next={`${location.pathname}${location.search}`}
                />
              ) : null}

              {ordersQuery.isSuccess && total === 0 ? (
                <ScreenState
                  kind="empty"
                  title={t("admin.order.list.empty.title")}
                  description={t("admin.order.list.empty.description")}
                />
              ) : null}

              {ordersQuery.isSuccess && orders.length > 0 ? (
                <>
                  <section ref={listRef} aria-label={t("orders.pagination.label")} tabIndex={-1}>
                    <OrdersTable orders={orders} reads={paymentReads} ordersCursor={nav.cursor} />
                    <OrdersCards orders={orders} reads={paymentReads} ordersCursor={nav.cursor} />
                  </section>
                  {nextCursor !== null || nav.prevAvailable ? (
                    <div className="mt-6">
                      <OrderListPagination
                        prevDisabled={!nav.prevAvailable}
                        nextDisabled={nextCursor === null}
                        onPrev={goPrev}
                        onNext={goNext}
                      />
                    </div>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </Stack>
    </PageShell>
  );
}

function orderItemsLabel(order: OrderSummary): string {
  return order.items.map((item) => item.name).join(", ");
}

function OrdersTable({
  orders,
  reads,
  ordersCursor,
}: {
  orders: OrderSummary[];
  reads: PaymentRead[];
  ordersCursor: string | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="hidden lg:block">
      <table className="w-full table-fixed border-collapse border-[3px] border-ink bg-paper">
        <caption className="sr-only">{t("admin.order.table.caption")}</caption>
        <thead className="sticky top-0 z-10 bg-paper">
          <tr className="border-b-[3px] border-ink text-left font-mono text-[10px] uppercase tracking-[0.18em]">
            <th scope="col" className="w-[8%] px-3 py-4">
              {t("admin.order.table.number")}
            </th>
            <th scope="col" className="w-[15%] px-3 py-4">
              {t("admin.order.table.date")}
            </th>
            <th scope="col" className="w-[17%] px-3 py-4">
              {t("admin.order.buyer")}
            </th>
            <th scope="col" className="w-[20%] px-3 py-4">
              {t("order.items.title")}
            </th>
            <th scope="col" className="w-[11%] px-3 py-4">
              {t("order.payment.amount")}
            </th>
            <th scope="col" className="w-[10%] px-3 py-4">
              {t("admin.order.table.status")}
            </th>
            <th scope="col" className="w-[11%] px-3 py-4">
              {t("order.payment.title")}
            </th>
            <th scope="col" className="w-[8%] px-3 py-4">
              {t("admin.order.table.actions")}
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order, index) => {
            const read = reads[index] ?? { kind: "loading" as const };
            return (
              <tr key={order.id} className="border-b-[3px] border-ink align-top last:border-b-0">
                <th scope="row" className="px-3 py-4 text-left font-mono text-sm font-semibold">
                  {order.id}
                </th>
                <td className="break-words px-3 py-4 font-mono text-[11px] leading-relaxed">
                  {formatOrderDate(order.createdAt)}
                </td>
                <td className="break-words px-3 py-4 font-mono text-xs">
                  {formatOrderPhone(order.buyerPhone)}
                </td>
                <td className="px-3 py-4 text-sm leading-relaxed">
                  <span className="line-clamp-2 break-words">{orderItemsLabel(order)}</span>
                  {order.comment ? (
                    <span className="mt-2 line-clamp-2 block break-words text-xs text-ink/60">
                      {t("admin.order.comment", { comment: order.comment })}
                    </span>
                  ) : null}
                </td>
                <td className="break-words px-3 py-4 font-mono text-xs tabular-nums">
                  {formatRubles(kopecks(order.totalKopecks))}
                </td>
                <td className="px-3 py-4">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-3 py-4">
                  <PaymentReadStatus
                    orderStatus={order.status}
                    read={read}
                    emptyLabel={t("admin.order.payment.none")}
                  />
                </td>
                <td className="px-3 py-4">
                  <Link
                    to={`/admin/orders/${order.id}`}
                    state={{ ordersCursor }}
                    className="inline-flex min-h-11 items-center border-[3px] border-ink px-2 font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap hover:bg-ink hover:text-paper"
                  >
                    {t("admin.order.open")}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function OrdersCards({
  orders,
  reads,
  ordersCursor,
}: {
  orders: OrderSummary[];
  reads: PaymentRead[];
  ordersCursor: string | null;
}) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-4 lg:hidden">
      {orders.map((order, index) => {
        const read = reads[index] ?? { kind: "loading" as const };
        return (
          <li key={order.id} className="border-[3px] border-ink bg-paper p-4 shadow-brutal-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-lg uppercase leading-tight">
                  {t("order.title", { id: order.id })}
                </h2>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ink/60">
                  {formatOrderDate(order.createdAt)}
                </p>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wide text-ink/60">
                {t("order.payment.title")}
              </span>
              <PaymentReadStatus
                orderStatus={order.status}
                read={read}
                emptyLabel={t("admin.order.payment.none")}
              />
            </div>

            <p className="mt-4 font-mono text-xs">{formatOrderPhone(order.buyerPhone)}</p>
            <p className="mt-2 line-clamp-2 break-words text-sm leading-relaxed">
              {orderItemsLabel(order)}
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ink/60">
              {pluralizeItems(order.items.length)}
            </p>
            <p className="mt-4 font-mono text-base font-semibold tabular-nums">
              {formatRubles(kopecks(order.totalKopecks))}
            </p>

            <Link
              to={`/admin/orders/${order.id}`}
              state={{ ordersCursor }}
              className={buttonVariants({
                variant: "outline",
                className: "mt-4 w-full",
              })}
            >
              {t("admin.order.openDetail")}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function OrdersLoadError({
  error,
  onRetry,
  next,
}: {
  error: unknown;
  onRetry: () => void;
  next: string;
}) {
  const { t } = useTranslation();
  if (error instanceof ApiError && error.status === 401) {
    return <SessionExpiredState next={next} />;
  }

  return (
    <ScreenState
      kind="error"
      title={t("admin.order.list.error.title")}
      description={t("order.error.description")}
      action={<Button onClick={onRetry}>{t("common.retry")}</Button>}
    />
  );
}

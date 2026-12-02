import {
  formatRubles,
  kopecks,
  ORDER_LIST_LIMIT_DEFAULT,
  type DeliverySnapshot,
  type OrderPayment,
  type OrderSummary,
} from "@localhand/shared";
import { QueryClient } from "@tanstack/react-query";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { authKeys, orderKeys, sellerKeys } from "../lib/queries.js";
import { installFetchMock } from "../test/mock-api.js";
import { orderList } from "../test/order-list.js";
import { renderApp } from "../test/render-app.js";
import { formatOrderDate } from "./OrdersPage.js";

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };
const createdAt = "2026-11-27T10:00:00.000Z";

const order: OrderSummary = {
  id: 42,
  shop: { slug: "vintage-shop", name: "Винтаж на районе" },
  status: "new",
  totalKopecks: 420_000,
  buyerPhone: demoUser.phone,
  comment: null,
  createdAt,
  shippedAt: null,
  deliveredAt: null,
  delivery: null,
  items: [
    {
      productId: 1,
      name: "Куртка 90-х",
      priceKopecks: 420_000,
      quantity: 1,
    },
  ],
};

const inTransitDelivery: DeliverySnapshot = {
  provider: "cdek",
  status: "in_transit",
  cityCode: 44,
  cityName: "Москва",
  pointCode: "MSK001",
  pointAddress: "ул. Тестовая, 1, ПВЗ «Тестовый»",
  recipientName: "Иван Тестов",
  tariffCode: "136",
  tariffName: "Посылка склад-ПВЗ",
  priceKopecks: 45_000,
  periodMin: 2,
  periodMax: 5,
  providerOrderId: "cdek-order-42",
  providerNumber: "1234567890",
  carrier: "СДЭК",
  trackNumber: "1234567890",
  lastStatusCode: "IN_TRANSIT",
  lastStatusAt: "2026-11-27T12:00:00.000Z",
};

function payment(overrides: Partial<OrderPayment> = {}): OrderPayment {
  return {
    id: 5,
    status: "pending",
    amountKopecks: 420_000,
    currency: "RUB",
    confirmationUrl: "https://yookassa.example/confirm/abc",
    createdAt,
    paidAt: null,
    ...overrides,
  };
}

function price(value: number): string {
  return formatRubles(kopecks(value)).replace(/\s+/g, " ");
}

function currentSearch(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId("location").textContent?.split("?")[1] ?? "");
}

function ordersOnPage(startId: number, count = ORDER_LIST_LIMIT_DEFAULT): OrderSummary[] {
  return Array.from({ length: count }, (_, index) => ({ ...order, id: startId + index }));
}

function paymentRoutes(orders: OrderSummary[]) {
  return Object.fromEntries(
    orders.map((item) => [`GET /orders/${item.id}/payment`, { body: { payment: null } }]),
  );
}

function liveRegions(): HTMLOutputElement[] {
  return Array.from(document.querySelectorAll<HTMLOutputElement>("output[data-order-list-live]"));
}

function liveRegionTexts(): string[] {
  return liveRegions().map((element) => element.textContent ?? "");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("OrdersPage", () => {
  it("lists buyer orders with status, shop, items, total and a detail link", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([order]) },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/orders"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Мои заказы" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Заказы, оформленные с вашего номера. Статус оплаты — в каждом заказе."),
    ).toBeInTheDocument();

    expect(await screen.findByRole("heading", { level: 2, name: "Заказ №42" })).toBeInTheDocument();
    expect(document.querySelector('[aria-label="Статус оплаты"]')).not.toBeNull();
    expect(screen.getByText(/Магазин:/)).toBeInTheDocument();
    expect(screen.getByText("Оплата")).toBeInTheDocument();
    expect(screen.getByText("Новый")).toBeInTheDocument();
    expect(await screen.findByText("Оплата не начата")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Винтаж на районе" })).toHaveAttribute(
      "href",
      "/shops/vintage-shop",
    );
    expect(screen.getByRole("link", { name: "Куртка 90-х" })).toHaveAttribute(
      "href",
      "/products/1",
    );
    expect(screen.getAllByText(price(420_000)).length).toBeGreaterThan(0);
    expect(screen.getByText(formatOrderDate(createdAt))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Подробнее" })).toHaveAttribute("href", "/orders/42");
  });

  it("shows a delivery line only for orders with delivery", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": {
        body: orderList([
          { ...order, status: "paid", totalKopecks: 465_000, delivery: inTransitDelivery },
          { ...order, id: 43, delivery: null },
        ]),
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/43/payment": { body: { payment: null } },
    });

    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(within(card).getByText(/Доставка:/)).toHaveTextContent(
      `Доставка: ${price(45_000)} · В пути`,
    );
    expect(screen.getAllByText(/Доставка:/)).toHaveLength(1);
  });

  it("shows shipped and delivered labels with the paid-or-later fallback", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": {
        body: orderList([
          {
            ...order,
            status: "shipped",
            shippedAt: createdAt,
            delivery: inTransitDelivery,
          },
          {
            ...order,
            id: 43,
            status: "delivered",
            shippedAt: createdAt,
            deliveredAt: createdAt,
          },
        ]),
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/43/payment": { body: { payment: null } },
    });

    renderApp(["/orders"]);

    const shipped = await screen.findByRole("article", { name: "Заказ №42" });
    expect(within(shipped).getByText("Отправлен")).toBeInTheDocument();
    expect((await within(shipped).findAllByText("Оплачен")).length).toBeGreaterThan(0);
    expect(within(shipped).getByText(/Доставка:/)).toBeInTheDocument();

    const delivered = screen.getByRole("article", { name: "Заказ №43" });
    expect(within(delivered).getByText("Доставлен")).toBeInTheDocument();
    expect((await within(delivered).findAllByText("Оплачен")).length).toBeGreaterThan(0);
  });

  it("hides the delivery line before payment", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": {
        body: orderList([{ ...order, status: "payment_pending", delivery: inTransitDelivery }]),
      },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(within(card).queryByText(/Доставка:/)).not.toBeInTheDocument();
  });

  it("shows the active payment status on the order card", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([order]) },
      "GET /orders/42/payment": { body: { payment: payment() } },
    });

    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(await within(card).findByText("Ожидает оплаты")).toBeInTheDocument();
    expect(within(card).queryByText("Оплата не начата")).not.toBeInTheDocument();
  });

  it("shows a paid payment status on the order card", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([{ ...order, status: "paid" }]) },
      "GET /orders/42/payment": {
        body: {
          payment: payment({
            status: "succeeded",
            confirmationUrl: null,
            paidAt: "2026-11-27T12:00:00.000Z",
          }),
        },
      },
    });

    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(await within(card).findByText("Оплата прошла")).toBeInTheDocument();
    expect(within(card).queryByText("Оплата не начата")).not.toBeInTheDocument();
  });

  it("does not turn a payment read error into 'payment not started'", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([order]) },
      "GET /orders/42/payment": () =>
        fail ? { status: 500, body: { error: "internal_error" } } : { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(await within(card).findByText("Статус оплаты недоступен")).toBeInTheDocument();
    expect(within(card).queryByText("Оплата не начата")).not.toBeInTheDocument();

    fail = false;
    await browser.click(within(card).getByRole("button", { name: "Повторить" }));

    expect(await within(card).findByText("Оплата не начата")).toBeInTheDocument();
  });

  it("shows a 429 hint and retry for a payment read", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([order]) },
      "GET /orders/42/payment": () =>
        fail ? { status: 429, body: { error: "rate_limited" } } : { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect(
      await within(card).findByText(
        "Статус оплаты временно недоступен. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    fail = false;
    await browser.click(within(card).getByRole("button", { name: "Повторить" }));
    expect(await within(card).findByText("Оплата не начата")).toBeInTheDocument();
  });

  it("falls back to the paid order status when no payment row exists", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([{ ...order, status: "paid" }]) },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/orders"]);

    const card = await screen.findByRole("article", { name: "Заказ №42" });
    expect((await within(card).findAllByText("Оплачен")).length).toBeGreaterThan(0);
    expect(within(card).queryByText("Оплата не начата")).not.toBeInTheDocument();
  });

  it("shows the loading state while buyer orders are fetched", async () => {
    let resolveOrders!: (value: { body: ReturnType<typeof orderList> }) => void;
    const ordersResponse = new Promise<{ body: ReturnType<typeof orderList> }>((resolve) => {
      resolveOrders = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": () => ordersResponse,
    });

    renderApp(["/orders"]);

    expect(await screen.findByText("Загружаем заказы")).toBeInTheDocument();
    expect(screen.getByText("Собираем ваши заказы.")).toBeInTheDocument();

    resolveOrders({ body: orderList([]) });
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
  });

  it("shows an empty state with a catalog link", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([]) },
    });

    renderApp(["/orders"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Добавьте товары в корзину и оформите первый заказ — он появится здесь."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute("href", "/");
  });

  it("shows a retryable error state", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": { status: 500, body: { error: "internal_error" } },
    });

    renderApp(["/orders"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказы не загрузились" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Попробуйте ещё раз. Если не получится — проверьте соединение."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });

  it("shows the buyer-neutral session expired state and clears buyer data on a 401", async () => {
    let sessionExpired = false;
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: 0 },
        mutations: { retry: false },
      },
    });
    client.setQueryData(authKeys.me, { user: demoUser });
    client.setQueryData(orderKeys.mineList(null, ORDER_LIST_LIMIT_DEFAULT), orderList([order]));
    client.setQueryData(sellerKeys.ordersList(null, ORDER_LIST_LIMIT_DEFAULT), orderList([]));

    installFetchMock({
      "GET /auth/me": () =>
        sessionExpired
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } },
      "GET /orders/mine": { status: 401, body: { error: "unauthorized" } },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders"], client);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Войдите снова, чтобы продолжить.")).toBeInTheDocument();

    sessionExpired = true;
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/login?next=%2Forders");
    expect(client.getQueryData(authKeys.me)).toBeUndefined();
    expect(client.getQueryCache().findAll({ queryKey: orderKeys.all })).toHaveLength(0);
  });

  it("walks next and prev, keeps params, focuses and bounds payment reads", async () => {
    const reads: number[] = [];
    const payment = (id: number) => () => {
      reads.push(id);
      return { body: { payment: null } };
    };
    const calls: Array<Record<string, string>> = [];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) => {
        calls.push(query);
        return query.cursor === "p2"
          ? { body: orderList([{ ...order, id: 44 }], { total: 3 }) }
          : {
              body: orderList(
                [
                  { ...order, id: 42 },
                  { ...order, id: 43 },
                ],
                { total: 3, nextCursor: "p2" },
              ),
            };
      },
      "GET /orders/42/payment": payment(42),
      "GET /orders/43/payment": payment(43),
      "GET /orders/44/payment": payment(44),
    });

    const browser = userEvent.setup();
    renderApp(["/orders?foo=bar&limit=50"]);
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect(calls[0]).toMatchObject({ limit: "20" });
    await waitFor(() => expect(currentSearch().toString()).toBe("foo=bar"));
    expect(screen.getByRole("button", { name: "Предыдущая страница" })).toBeDisabled();

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("article", { name: "Заказ №44" })).toBeInTheDocument();
    expect([calls[1]?.cursor, currentSearch().get("foo"), currentSearch().has("limit")]).toEqual([
      "p2",
      "bar",
      false,
    ]);
    expect(screen.getByRole("button", { name: "Следующая страница" })).toBeDisabled();
    expect(screen.getByText("Загружен 1 заказ")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus();

    await browser.click(screen.getByRole("button", { name: "Предыдущая страница" }));
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect([currentSearch().get("cursor"), screen.getByText("Загружено 2 заказа")]).toEqual([
      null,
      expect.anything(),
    ]);
    await waitFor(() => expect(reads.sort((left, right) => left - right)).toEqual([42, 43, 44]));
  });

  it("keeps the page history when only sessionStorage writes fail", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/mine": ({ query }) =>
          query.cursor === "p2"
            ? { body: orderList([{ ...order, id: 44 }], { total: 3 }) }
            : {
                body: orderList(
                  [
                    { ...order, id: 42 },
                    { ...order, id: 43 },
                  ],
                  { total: 3, nextCursor: "p2" },
                ),
              },
        ...paymentRoutes([order, { ...order, id: 43 }, { ...order, id: 44 }]),
      });

      const browser = userEvent.setup();
      renderApp(["/orders"]);
      expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();

      await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
      expect(await screen.findByRole("article", { name: "Заказ №44" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Предыдущая страница" })).toBeEnabled();

      await browser.click(screen.getByRole("button", { name: "Предыдущая страница" }));
      expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
      expect(currentSearch().has("cursor")).toBe(false);
    } finally {
      setItem.mockRestore();
    }
  });

  it("focuses the list and re-announces equal-size page changes", async () => {
    const pages = [ordersOnPage(100), ordersOnPage(200), ordersOnPage(300)];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) => {
        if (query.cursor === "p2") {
          return { body: orderList(pages[1]!, { total: 60, nextCursor: "p3" }) };
        }
        if (query.cursor === "p3") {
          return { body: orderList(pages[2]!, { total: 60 }) };
        }
        return { body: orderList(pages[0]!, { total: 60, nextCursor: "p2" }) };
      },
      ...paymentRoutes(pages.flat()),
    });

    const browser = userEvent.setup();
    renderApp(["/orders"]);

    expect(await screen.findByRole("article", { name: "Заказ №100" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(liveRegions()).toHaveLength(2);
    expect(liveRegions().every((region) => region.getAttribute("aria-live") === "polite")).toBe(
      true,
    );
    expect(liveRegionTexts()).toEqual(["", ""]);

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("article", { name: "Заказ №200" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(liveRegionTexts()).toEqual(["", "Загружено 20 заказов"]));

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("article", { name: "Заказ №300" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(liveRegionTexts()).toEqual(["Загружено 20 заказов", ""]));
  });

  it("resets out-of-range to the first page with focus and no zero announcement", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) =>
        query.cursor === "gone"
          ? { body: orderList([], { total: 3 }) }
          : { body: orderList([order, { ...order, id: 43 }], { total: 3, nextCursor: "gone" }) },
      ...paymentRoutes([order, { ...order, id: 43 }]),
    });

    const browser = userEvent.setup();
    renderApp(["/orders"]);
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    const outOfRangeHeading = await screen.findByRole("heading", {
      level: 2,
      name: "Страница не\u00A0существует",
    });
    expect(outOfRangeHeading).toHaveFocus();
    expect(screen.queryByText("Загружено 0 заказов")).not.toBeInTheDocument();

    await browser.click(screen.getByRole("button", { name: "На первую страницу" }));
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(liveRegionTexts()).toContain("Загружено 2 заказа"));
  });

  it("focuses the empty state heading after resetting an invalid cursor", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) =>
        query.cursor === "broken"
          ? { status: 400, body: { error: "invalid_request" } }
          : { body: orderList([], { total: 0 }) },
    });

    const browser = userEvent.setup();
    renderApp(["/orders?cursor=broken"]);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Ссылка на\u00A0страницу повреждена" }),
    ).toBeInTheDocument();

    await browser.click(screen.getByRole("button", { name: "На первую страницу" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toHaveFocus();
    expect(screen.queryByText("Загружено 0 заказов")).not.toBeInTheDocument();
  });

  it("keeps a deep-link cursor on the card back link and resets bad cursors", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": () => ({ body: orderList([order], { total: 21, nextCursor: "more" }) }),
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/events": { body: { events: [] } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders?cursor=deep"]);
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("button", { name: "Предыдущая страница" })).toBeDisabled();
    await browser.click(screen.getByRole("link", { name: "Подробнее" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №42" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute(
      "href",
      "/orders?cursor=deep",
    );
    await browser.click(screen.getByRole("link", { name: "К заказам" }));
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/orders?cursor=deep");

    cleanup();
    const calls: Array<string | undefined> = [];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) => {
        calls.push(query.cursor);
        return query.cursor === undefined
          ? { body: orderList([order]) }
          : query.cursor === "broken"
            ? { status: 400, body: { error: "invalid_request" } }
            : { body: orderList([], { total: 3 }) };
      },
      "GET /orders/42/payment": { body: { payment: null } },
    });
    renderApp(["/orders?cursor=&foo=bar"]);
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect(calls[0]).toBeUndefined();
    await waitFor(() => expect(currentSearch().toString()).toBe("foo=bar"));

    cleanup();
    renderApp(["/orders?cursor=broken&foo=bar"]);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Ссылка на\u00A0страницу повреждена" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Не удалось открыть страницу из ссылки.")).toBeInTheDocument();
    expect(calls).toEqual([undefined, "broken"]);
    await browser.click(screen.getByRole("button", { name: "На первую страницу" }));
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    expect(currentSearch().get("foo")).toBe("bar");
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );

    cleanup();
    renderApp(["/orders?cursor=gone"]);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Страница не\u00A0существует" }),
    ).toBeInTheDocument();
    expect(screen.getByText("В ваших заказах такой страницы нет.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Следующая страница" })).not.toBeInTheDocument();
    await browser.click(screen.getByRole("button", { name: "На первую страницу" }));
    expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
  });

  it("retries the same cursor on error and keeps it in the 401 login next", async () => {
    let fail = true;
    const calls: Array<string | undefined> = [];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/mine": ({ query }) => {
        calls.push(query.cursor);
        return fail
          ? { status: 500, body: { error: "internal_error" } }
          : { body: orderList([{ ...order, id: 50 }], { total: 21 }) };
      },
      "GET /orders/50/payment": { body: { payment: null } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders?cursor=p2"]);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказы не загрузились" }),
    ).toBeInTheDocument();
    fail = false;
    await browser.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByRole("article", { name: "Заказ №50" })).toBeInTheDocument();
    expect([calls, currentSearch().get("cursor")]).toEqual([["p2", "p2"], "p2"]);

    cleanup();
    let sessionExpired = false;
    installFetchMock({
      "GET /auth/me": () =>
        sessionExpired
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } },
      "GET /orders/mine": { status: 401, body: { error: "unauthorized" } },
    });
    renderApp(["/orders?cursor=p2"]);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Сессия истекла" }),
    ).toBeInTheDocument();
    sessionExpired = true;
    await browser.click(screen.getByRole("button", { name: "Войти" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/login?next=%2Forders%3Fcursor%3Dp2");
  });

  it("loads the first page when session storage is unavailable", async () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    try {
      installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/mine": { body: orderList([order]) },
        "GET /orders/42/payment": { body: { payment: null } },
      });
      renderApp(["/orders"]);
      expect(await screen.findByRole("article", { name: "Заказ №42" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Предыдущая страница" })).not.toBeInTheDocument();
    } finally {
      getItem.mockRestore();
      setItem.mockRestore();
    }
  });
});

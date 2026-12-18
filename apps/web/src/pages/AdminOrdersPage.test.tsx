import {
  formatRubles,
  kopecks,
  ORDER_LIST_LIMIT_DEFAULT,
  type DeliverySnapshot,
  type OrderPayment,
  type OrderSummary,
} from "@localhand/shared";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFetchMock } from "../test/mock-api.js";
import { orderList } from "../test/order-list.js";
import { renderApp } from "../test/render-app.js";
import { formatOrderDate, formatOrderPhone } from "./OrdersPage.js";

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };
const firstBuyerPhone = phone("+7", "999", "111", "22", "33");
const secondBuyerPhone = phone("+7", "999", "444", "55", "66");
const createdAt = "2026-11-27T10:00:00.000Z";

const publishedShop = {
  id: 1,
  slug: "demo-shop",
  name: "Демо-магазин",
  description: null,
  cdekCityCode: null,
  cdekCityName: null,
  cdekShipmentPoint: null,
  status: "published" as const,
};

const firstOrder: OrderSummary = {
  id: 42,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "new",
  totalKopecks: 420_000,
  buyerPhone: firstBuyerPhone,
  comment: "Позвоните после 18:00",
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

const secondOrder: OrderSummary = {
  ...firstOrder,
  id: 43,
  totalKopecks: 89_900,
  buyerPhone: secondBuyerPhone,
  comment: null,
  items: [
    {
      productId: 2,
      name: "Ваза из стекла",
      priceKopecks: 89_900,
      quantity: 1,
    },
  ],
};

function payment(overrides: Partial<OrderPayment> = {}): OrderPayment {
  return {
    id: 5,
    status: "pending",
    amountKopecks: 420_000,
    currency: "RUB",
    confirmationUrl: null,
    createdAt,
    paidAt: null,
    ...overrides,
  };
}

function price(value: number): string {
  return formatRubles(kopecks(value)).replace(/\s+/g, " ");
}

function ordersOnPage(startId: number, count = ORDER_LIST_LIMIT_DEFAULT): OrderSummary[] {
  return Array.from({ length: count }, (_, index) => ({ ...firstOrder, id: startId + index }));
}

function paymentRoutes(orders: OrderSummary[]) {
  return Object.fromEntries(
    orders.map((item) => [`GET /seller/orders/${item.id}/payment`, { body: { payment: null } }]),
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
  vi.unstubAllEnvs();
});

describe("AdminOrdersPage", () => {
  it("lists shop orders in a desktop table and mobile cards", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { body: orderList([firstOrder, secondOrder]) },
      "GET /seller/orders/42/payment": { body: { payment: payment() } },
      "GET /seller/orders/43/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Заказы" })).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Заказы покупателей вашего магазина, новые первыми. Статус оплаты показан отдельно от статуса заказа.",
      ),
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Разделы кабинета" });
    expect(within(nav).getByRole("link", { name: "Заказы" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );

    const table = await screen.findByRole("table", { name: "Заказы вашего магазина" });
    for (const header of [
      "№",
      "Дата",
      "Покупатель",
      "Состав",
      "Сумма",
      "Статус",
      "Оплата",
      "Действия",
    ]) {
      expect(within(table).getByRole("columnheader", { name: header })).toBeInTheDocument();
    }
    expect(within(table).getByRole("rowheader", { name: "42" })).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: "43" })).toBeInTheDocument();
    expect(within(table).getAllByText(formatOrderPhone(firstBuyerPhone)).length).toBeGreaterThan(0);
    expect(within(table).getAllByText(formatOrderPhone(secondBuyerPhone)).length).toBeGreaterThan(
      0,
    );
    expect(within(table).getAllByText(formatOrderDate(createdAt)).length).toBe(2);
    expect(within(table).getByText("Куртка 90-х")).toBeInTheDocument();
    expect(within(table).getByText("Ваза из стекла")).toBeInTheDocument();
    expect(within(table).getByText(`Комментарий: Позвоните после 18:00`)).toBeInTheDocument();
    expect(within(table).getAllByText(price(420_000)).length).toBeGreaterThan(0);

    const desktopLink = within(table).getAllByRole("link", { name: "Открыть" })[0];
    expect(desktopLink).toHaveAttribute("href", "/admin/orders/42");

    expect(screen.getAllByRole("heading", { level: 2, name: "Заказ №42" }).length).toBe(1);
    const mobileLink = screen.getAllByRole("link", { name: "Открыть заказ" })[0];
    expect(mobileLink).toHaveAttribute("href", "/admin/orders/42");
    expect(screen.getAllByText("Новый").length).toBeGreaterThan(0);
  });

  it("shows an unavailable payment status with retry instead of 'no payment'", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { body: orderList([firstOrder]) },
      "GET /seller/orders/42/payment": () =>
        fail ? { status: 500, body: { error: "internal_error" } } : { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders"]);

    const table = await screen.findByRole("table", { name: "Заказы вашего магазина" });
    expect(await within(table).findByText("Статус оплаты недоступен")).toBeInTheDocument();
    expect(within(table).queryByText("Нет платежа")).not.toBeInTheDocument();

    fail = false;
    await browser.click(within(table).getByRole("button", { name: "Повторить" }));

    expect(await within(table).findByText("Нет платежа")).toBeInTheDocument();
  });

  it("falls back to the paid order status when no payment row exists", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { body: orderList([{ ...firstOrder, status: "paid" }]) },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders"]);

    const table = await screen.findByRole("table", { name: "Заказы вашего магазина" });
    expect((await within(table).findAllByText("Оплачен")).length).toBeGreaterThan(0);
    expect(within(table).queryByText("Нет платежа")).not.toBeInTheDocument();
  });

  it("shows lifecycle labels and the paid-or-later fallback in the seller list", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": {
        body: orderList([
          { ...firstOrder, status: "shipped", shippedAt: createdAt },
          {
            ...secondOrder,
            status: "delivered",
            shippedAt: createdAt,
            deliveredAt: createdAt,
          },
        ]),
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/43/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders"]);

    const table = await screen.findByRole("table", { name: "Заказы вашего магазина" });
    expect(within(table).getByText("Отправлен")).toBeInTheDocument();
    expect(within(table).getByText("Доставлен")).toBeInTheDocument();
    expect((await within(table).findAllByText("Оплачен")).length).toBeGreaterThan(0);
  });

  it("shows a 429 hint and retry for a seller payment read", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { body: orderList([firstOrder]) },
      "GET /seller/orders/42/payment": () =>
        fail ? { status: 429, body: { error: "rate_limited" } } : { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders"]);

    const table = await screen.findByRole("table", { name: "Заказы вашего магазина" });
    expect(
      await within(table).findByText(
        "Статус оплаты временно недоступен. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    fail = false;
    await browser.click(within(table).getByRole("button", { name: "Повторить" }));
    expect(await within(table).findByText("Нет платежа")).toBeInTheDocument();
  });

  it("shows an onboarding state for a seller without a shop and skips the orders request", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/admin/orders"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сначала создайте магазин" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Здесь появятся заказы покупателей.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Создать магазин" })).toHaveAttribute(
      "href",
      "/admin/shop",
    );
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/seller/orders"))).toBe(
      false,
    );
  });

  it("shows an empty state when the shop has no orders", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { body: orderList([]) },
    });

    renderApp(["/admin/orders"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Когда покупатель оформит заказ, он появится здесь с составом и контактами.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows the shop loading state while the seller shop is fetched", async () => {
    let resolveShop!: (value: { body: { shop: typeof publishedShop } }) => void;
    const shopResponse = new Promise<{ body: { shop: typeof publishedShop } }>((resolve) => {
      resolveShop = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": () => shopResponse,
      "GET /seller/orders": { body: orderList([]) },
    });

    renderApp(["/admin/orders"]);

    expect(await screen.findByText("Загружаем магазин")).toBeInTheDocument();
    expect(screen.getByText("Проверяем кабинет.")).toBeInTheDocument();

    resolveShop({ body: { shop: publishedShop } });
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
  });

  it("shows the orders loading state after the shop is known", async () => {
    let resolveOrders!: (value: { body: ReturnType<typeof orderList> }) => void;
    const ordersResponse = new Promise<{ body: ReturnType<typeof orderList> }>((resolve) => {
      resolveOrders = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": () => ordersResponse,
    });

    renderApp(["/admin/orders"]);

    expect(await screen.findByText("Загружаем заказы")).toBeInTheDocument();
    expect(screen.getByText("Показываем заказы магазина, новые первыми.")).toBeInTheDocument();

    resolveOrders({ body: orderList([]) });
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
  });

  it("shows a retryable error state", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { status: 500, body: { error: "internal_error" } },
    });

    renderApp(["/admin/orders"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказы не загрузились" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Попробуйте ещё раз. Если не получится — проверьте соединение."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });

  it("redirects to login when the seller orders request returns 401", async () => {
    let sessionExpired = false;
    installFetchMock({
      "GET /auth/me": () =>
        sessionExpired
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": { status: 401, body: { error: "unauthorized" } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders?cursor=seller-deep"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Войдите снова, чтобы продолжить.")).toBeInTheDocument();

    sessionExpired = true;
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/login?next=%2Fadmin%2Forders%3Fcursor%3Dseller-deep",
    );
  });

  it("focuses the list and re-announces equal-size seller page changes", async () => {
    const pages = [ordersOnPage(100), ordersOnPage(200), ordersOnPage(300)];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": ({ query }) => {
        if (query.cursor === "seller-p2") {
          return { body: orderList(pages[1]!, { total: 60, nextCursor: "seller-p3" }) };
        }
        if (query.cursor === "seller-p3") {
          return { body: orderList(pages[2]!, { total: 60 }) };
        }
        return { body: orderList(pages[0]!, { total: 60, nextCursor: "seller-p2" }) };
      },
      ...paymentRoutes(pages.flat()),
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders"]);

    expect(await screen.findByRole("rowheader", { name: "100" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(liveRegions()).toHaveLength(2);
    expect(liveRegions().every((region) => region.getAttribute("aria-live") === "polite")).toBe(
      true,
    );
    expect(liveRegionTexts()).toEqual(["", ""]);

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("rowheader", { name: "200" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(liveRegionTexts()).toEqual(["", "Загружено 20 заказов"]));

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("rowheader", { name: "300" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(liveRegionTexts()).toEqual(["Загружено 20 заказов", ""]));
  });

  it("does not move focus on a seller deep link", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": {
        body: orderList([firstOrder], { total: 2, nextCursor: "seller-next" }),
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders?cursor=seller-deep"]);

    expect(await screen.findByRole("rowheader", { name: "42" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(liveRegionTexts()).toEqual(["", ""]);
  });

  it("walks seller cursor pages, resets out-of-range and returns from the card", async () => {
    const calls: Array<Record<string, string>> = [];
    let firstPageLoads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/orders": ({ query }) => {
        calls.push(query);
        if (query.cursor === "gone") return { body: orderList([], { total: 2 }) };
        if (query.cursor === "seller-next") return { body: orderList([secondOrder], { total: 2 }) };
        firstPageLoads += 1;
        return {
          body: orderList([firstOrder], {
            total: 2,
            nextCursor: firstPageLoads === 1 ? "gone" : "seller-next",
          }),
        };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/43/payment": { body: { payment: null } },
      "GET /seller/orders/43": { body: { order: secondOrder } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders?tab=all"]);
    expect(await screen.findByRole("rowheader", { name: "42" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    const outOfRangeHeading = await screen.findByRole("heading", {
      level: 2,
      name: "Страница не\u00A0существует",
    });
    expect(outOfRangeHeading).toHaveFocus();
    expect(screen.getByText("В ваших заказах такой страницы нет.")).toBeInTheDocument();
    expect(screen.queryByText("Загружено 0 заказов")).not.toBeInTheDocument();
    await browser.click(screen.getByRole("button", { name: "На первую страницу" }));

    expect(await screen.findByRole("rowheader", { name: "42" })).toBeInTheDocument();
    expect(
      new URLSearchParams(screen.getByTestId("location").textContent?.split("?")[1]).get("tab"),
    ).toBe("all");
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Страницы заказов" })).toHaveFocus(),
    );
    await waitFor(() => expect(firstPageLoads).toBe(2));
    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("rowheader", { name: "43" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/admin/orders?tab=all&cursor=seller-next",
    );

    await browser.click(screen.getByRole("button", { name: "Предыдущая страница" }));
    expect(await screen.findByRole("rowheader", { name: "42" })).toBeInTheDocument();
    expect(
      new URLSearchParams(screen.getByTestId("location").textContent?.split("?")[1]).has("cursor"),
    ).toBe(false);

    await browser.click(screen.getByRole("button", { name: "Следующая страница" }));
    expect(await screen.findByRole("rowheader", { name: "43" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Заказы вашего магазина" });
    await browser.click(within(table).getByRole("link", { name: "Открыть" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №43" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute(
      "href",
      "/admin/orders?cursor=seller-next",
    );
    await browser.click(screen.getByRole("link", { name: "К заказам" }));
    expect(await screen.findByRole("rowheader", { name: "43" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/admin/orders?cursor=seller-next");
    await browser.click(screen.getByRole("button", { name: "Предыдущая страница" }));
    expect(await screen.findByRole("rowheader", { name: "42" })).toBeInTheDocument();
  });
});

describe("AdminOrderPage", () => {
  it("shows the delivery snapshot to the seller", async () => {
    const delivery: DeliverySnapshot = {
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
      carrier: null,
      trackNumber: "1234567890",
      lastStatusCode: "IN_TRANSIT",
      lastStatusAt: "2026-11-27T12:00:00.000Z",
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": {
        body: { order: { ...firstOrder, status: "paid", delivery } },
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders/42"]);

    const deliverySection = await screen.findByRole("region", { name: "Доставка" });
    expect(within(deliverySection).getByText("В пути")).toBeInTheDocument();
    expect(within(deliverySection).getByText("ПВЗ получателя")).toBeInTheDocument();
    expect(within(deliverySection).getByText("2–5 дн.")).toBeInTheDocument();
    expect(within(deliverySection).getByText("Перевозчик · 1234567890")).toBeInTheDocument();
  });

  it("shows the seller order details", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: firstOrder } },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders/42"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №42" })).toBeInTheDocument();
    expect(await screen.findByText("Новый")).toBeInTheDocument();
    const pageHeader = screen
      .getByRole("heading", { level: 1, name: "Заказ №42" })
      .closest("header");
    expect(pageHeader).not.toBeNull();
    expect(within(pageHeader as HTMLElement).getByText("Кабинет продавца")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Состав" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Покупатель" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Что дальше" })).toBeInTheDocument();
    expect(screen.getByText("Магазин:")).toBeInTheDocument();
    expect(screen.getByText("Итого")).toBeInTheDocument();
    expect(screen.getByText("Телефон")).toBeInTheDocument();
    expect(screen.getByText("Комментарий")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Состав заказа №42" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Свяжитесь с покупателем по телефону и согласуйте передачу товара. Статус оплаты показан отдельно от статуса заказа.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Все заказы" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );
    expect(screen.getByText(`Создан ${formatOrderDate(createdAt)}`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: formatOrderPhone(firstBuyerPhone) })).toHaveAttribute(
      "href",
      `tel:${firstBuyerPhone}`,
    );
    expect(screen.getByText("Позвоните после 18:00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Куртка 90-х" })).toHaveAttribute(
      "href",
      "/products/1",
    );
    expect(screen.getAllByText(price(420_000)).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );
    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(within(paymentSection).getByText(/Покупатель ещё не оплатил заказ/)).toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
  });

  it("shows manual_review as a payment badge separate from the order status", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": {
        body: { order: { ...firstOrder, status: "payment_pending" } },
      },
      "GET /seller/orders/42/payment": {
        body: { payment: payment({ status: "manual_review" }) },
      },
    });

    renderApp(["/admin/orders/42"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №42" })).toBeInTheDocument();
    expect(await screen.findByText("Ожидает оплаты")).toBeInTheDocument();
    const paymentSection = screen.getByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата на проверке")).toBeInTheDocument();
    expect(
      within(paymentSection).getByText(
        "Платёж проверит поддержка. Заказ не станет «Оплачен» автоматически.",
      ),
    ).toBeInTheDocument();
    expect(within(paymentSection).getByText(/платёж проверит поддержка/i)).toBeInTheDocument();
    expect(within(paymentSection).queryByText(/runbook|ops/i)).not.toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
  });

  it("hides the delivery card until the order is paid", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: firstOrder } },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders/42"]);

    expect(await screen.findByText("Новый")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Доставка" })).not.toBeInTheDocument();
  });

  it("shows a retryable payment read error on the seller order", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: firstOrder } },
      "GET /seller/orders/42/payment": () =>
        fail ? { status: 500, body: { error: "internal_error" } } : { body: { payment: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(
      await within(paymentSection).findByText("Статус оплаты недоступен."),
    ).toBeInTheDocument();

    fail = false;
    await browser.click(within(paymentSection).getByRole("button", { name: "Повторить" }));

    expect(
      await within(paymentSection).findByText(/Покупатель ещё не оплатил заказ/),
    ).toBeInTheDocument();
  });

  it("shows a 429 hint and retry for the seller order payment read", async () => {
    let reads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: firstOrder } },
      "GET /seller/orders/42/payment": () => {
        reads += 1;
        return reads === 1
          ? { status: 429, body: { error: "rate_limited" } }
          : { body: { payment: null } };
      },
    });
    const browser = userEvent.setup();
    renderApp(["/admin/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(
      await within(paymentSection).findByText(
        "Статус оплаты временно недоступен. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    await browser.click(within(paymentSection).getByRole("button", { name: "Повторить" }));
    expect(
      await within(paymentSection).findByText(/Покупатель ещё не оплатил заказ/),
    ).toBeInTheDocument();
    expect(reads).toBeGreaterThanOrEqual(2);
  });

  it("shows the paid order status when no payment row exists", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: { ...firstOrder, status: "paid" } } },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/admin/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплачен")).toBeInTheDocument();
    expect(
      within(paymentSection).getByText("Платёж не найден. Показываем статус заказа."),
    ).toBeInTheDocument();
    expect(
      within(paymentSection).queryByText(/Покупатель ещё не оплатил заказ/),
    ).not.toBeInTheDocument();
  });

  it("shows the paid payment amount and date on the seller order", async () => {
    const paidAt = "2026-11-27T12:00:00.000Z";
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { body: { order: { ...firstOrder, status: "paid" } } },
      "GET /seller/orders/42/payment": {
        body: { payment: payment({ status: "succeeded", paidAt }) },
      },
    });

    renderApp(["/admin/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect((await within(paymentSection).findAllByText("Оплата прошла")).length).toBeGreaterThan(0);
    expect(within(paymentSection).getByText(price(420_000))).toBeInTheDocument();
    expect(within(paymentSection).getByText(formatOrderDate(paidAt))).toBeInTheDocument();
  });

  it("ships a paid manual order and shows the read-only shipped state", async () => {
    const manualDelivery: DeliverySnapshot = {
      provider: "manual",
      status: "manual",
      cityCode: 0,
      cityName: "Не указан",
      pointCode: "manual",
      pointAddress: "Не указан",
      recipientName: "Не указан",
      tariffCode: null,
      tariffName: null,
      priceKopecks: 0,
      periodMin: null,
      periodMax: null,
      providerOrderId: null,
      providerNumber: null,
      carrier: "Почта России",
      trackNumber: "RA123456789RU",
      lastStatusCode: "MANUAL",
      lastStatusAt: createdAt,
    };
    const paidOrder: OrderSummary = {
      ...firstOrder,
      status: "paid",
      delivery: manualDelivery,
    };
    const shippedOrder: OrderSummary = {
      ...paidOrder,
      status: "shipped",
      shippedAt: createdAt,
      delivery: { ...manualDelivery, status: "seller_reported" },
    };
    let shipped = false;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => ({ body: { order: shipped ? shippedOrder : paidOrder } }),
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/42/delivery": { body: { delivery: manualDelivery, events: [] } },
      "GET /seller/orders/42/events": {
        body: {
          events: [
            {
              fromStatus: "paid",
              toStatus: "shipped",
              actorRole: "seller",
              occurredAt: createdAt,
            },
          ],
        },
      },
      "POST /seller/orders/42/ship": () => {
        shipped = true;
        return { body: { order: shippedOrder } };
      },
    });
    const browser = userEvent.setup();

    renderApp(["/admin/orders/42"]);

    const ship = await screen.findByRole("region", { name: "Отправка" });
    await browser.click(within(ship).getByRole("button", { name: "Отметить отправленным" }));

    expect(await screen.findByText("Заказ отмечен отправленным.")).toBeInTheDocument();
    const header = screen.getByRole("heading", { level: 1, name: "Заказ №42" }).closest("header");
    expect(header).not.toBeNull();
    expect(await within(header as HTMLElement).findByText("Отправлен")).toBeInTheDocument();

    const delivery = screen.getByRole("region", { name: "Доставка" });
    expect(within(delivery).getByText(/Продавец сообщил/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Отправка" })).not.toBeInTheDocument();

    const history = await screen.findByRole("region", { name: "История заказа" });
    expect(await within(history).findByText("Оплачен → Отправлен")).toBeInTheDocument();
    expect(within(history).getByText(/Продавец/)).toBeInTheDocument();
  });

  it("marks a shipped CDEK order delivered and shows the read-only delivered state", async () => {
    vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
    const cdekDelivery: DeliverySnapshot = {
      provider: "cdek",
      status: "delivered",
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
      carrier: null,
      trackNumber: "1234567890",
      lastStatusCode: "DELIVERED",
      lastStatusAt: createdAt,
    };
    const shippedOrder: OrderSummary = {
      ...firstOrder,
      status: "shipped",
      shippedAt: createdAt,
      delivery: cdekDelivery,
    };
    const deliveredOrder: OrderSummary = {
      ...shippedOrder,
      status: "delivered",
      deliveredAt: createdAt,
    };
    let delivered = false;
    let postBody: unknown;
    let orderReads = 0;
    let deliveryReads = 0;
    let eventReads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => {
        orderReads += 1;
        return { body: { order: delivered ? deliveredOrder : shippedOrder } };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return { body: { delivery: cdekDelivery, events: [] } };
      },
      "GET /seller/orders/42/events": () => {
        eventReads += 1;
        return { body: { events: [] } };
      },
      "POST /seller/orders/42/deliver": ({ body }) => {
        postBody = body;
        delivered = true;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();

    renderApp(["/admin/orders/42"]);

    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    await waitFor(() => expect(postBody).toBeUndefined());
    expect(await screen.findByText("Заказ отмечен доставленным.")).toBeInTheDocument();
    const header = screen.getByRole("heading", { level: 1, name: "Заказ №42" }).closest("header");
    expect(header).not.toBeNull();
    expect(await within(header as HTMLElement).findByText("Доставлен")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
    await waitFor(() => expect(orderReads).toBeGreaterThan(1));
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
  });

  it("marks a shipped manual order delivered with track evidence and seller acknowledgment", async () => {
    vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
    const manualDelivery: DeliverySnapshot = {
      provider: "manual",
      status: "manual",
      cityCode: 0,
      cityName: "Не указан",
      pointCode: "manual",
      pointAddress: "Не указан",
      recipientName: "Не указан",
      tariffCode: null,
      tariffName: null,
      priceKopecks: 0,
      periodMin: null,
      periodMax: null,
      providerOrderId: null,
      providerNumber: null,
      carrier: "Почта России",
      trackNumber: "RA123456789RU",
      lastStatusCode: "MANUAL",
      lastStatusAt: createdAt,
    };
    const shippedOrder: OrderSummary = {
      ...firstOrder,
      status: "shipped",
      shippedAt: createdAt,
      delivery: { ...manualDelivery, status: "seller_reported" },
    };
    const deliveredOrder: OrderSummary = {
      ...shippedOrder,
      status: "delivered",
      deliveredAt: createdAt,
      delivery: { ...manualDelivery, status: "delivered" },
    };
    let delivered = false;
    let postBody: unknown;
    let orderReads = 0;
    let deliveryReads = 0;
    let eventReads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => {
        orderReads += 1;
        return { body: { order: delivered ? deliveredOrder : shippedOrder } };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return {
          body: {
            delivery: delivered
              ? { ...manualDelivery, status: "delivered" }
              : { ...manualDelivery, status: "seller_reported" },
            events: [],
          },
        };
      },
      "GET /seller/orders/42/events": () => {
        eventReads += 1;
        return { body: { events: [] } };
      },
      "POST /seller/orders/42/deliver": ({ body }) => {
        postBody = body;
        delivered = true;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    const ackLabel =
      "Подтверждаю: данные о заказе и доставке верны; срок отправки, указанный в условиях продавца, соблюдён; с памяткой о возврате ознакомлен; персональные данные получателя использую только для выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.";

    renderApp(["/admin/orders/42"]);

    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(
      within(section).getByRole("checkbox", {
        name: ackLabel,
      }),
    );
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    await waitFor(() =>
      expect(postBody).toMatchObject({
        evidenceType: "track",
        evidenceRef: "RA123456789RU",
        evidenceSha256: "2aafad1dda8666b0ebe09b289807f8ccdab63efd3ede7ae641cd386d887bc75b",
        sellerAcknowledged: true,
      }),
    );
    expect(await screen.findByText("Заказ отмечен доставленным.")).toBeInTheDocument();
    const header = screen.getByRole("heading", { level: 1, name: "Заказ №42" }).closest("header");
    expect(header).not.toBeNull();
    expect(await within(header as HTMLElement).findByText("Доставлен")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Доставка" })).getByText("Доставлено"),
    ).toBeInTheDocument();
    await waitFor(() => expect(orderReads).toBeGreaterThan(1));
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
  });

  it("shows a not-found state for a foreign order", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/999": { status: 404, body: { error: "not_found" } },
    });

    renderApp(["/admin/orders/999"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказ не найден" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Заказ оформлен в другом магазине или ссылка устарела."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );
  });

  it("refetches the seller order and delivery after a ship 409 and keeps the action", async () => {
    const manualDelivery: DeliverySnapshot = {
      provider: "manual",
      status: "manual",
      cityCode: 0,
      cityName: "Не указан",
      pointCode: "manual",
      pointAddress: "Не указан",
      recipientName: "Не указан",
      tariffCode: null,
      tariffName: null,
      priceKopecks: 0,
      periodMin: null,
      periodMax: null,
      providerOrderId: null,
      providerNumber: null,
      carrier: "Почта России",
      trackNumber: "RA123456789RU",
      lastStatusCode: "MANUAL",
      lastStatusAt: createdAt,
    };
    const paidOrder: OrderSummary = { ...firstOrder, status: "paid", delivery: manualDelivery };
    let orderReads = 0;
    let deliveryReads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => {
        orderReads += 1;
        return { body: { order: paidOrder } };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return { body: { delivery: manualDelivery, events: [] } };
      },
      "POST /seller/orders/42/ship": {
        status: 409,
        body: { error: "shipment_required" },
      },
    });
    const browser = userEvent.setup();
    renderApp(["/admin/orders/42"]);

    const ship = await screen.findByRole("region", { name: "Отправка" });
    await browser.click(within(ship).getByRole("button", { name: "Отметить отправленным" }));

    expect(
      await within(ship).findByText("Сохраните трек или дождитесь, пока СДЭК примет заказ."),
    ).toBeInTheDocument();
    await waitFor(() => expect(orderReads).toBeGreaterThan(1));
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    expect(screen.getByRole("region", { name: "Отправка" })).toBeInTheDocument();
    const delivery = screen.getByRole("region", { name: "Доставка" });
    expect(within(delivery).getByText("Почта России · RA123456789RU")).toBeInTheDocument();
  });

  it("refetches seller order, events and delivery after a deliver 409 and keeps the action", async () => {
    vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
    const cdekDelivery: DeliverySnapshot = {
      provider: "cdek",
      status: "delivered",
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
      carrier: null,
      trackNumber: "1234567890",
      lastStatusCode: "DELIVERED",
      lastStatusAt: createdAt,
    };
    const shippedOrder: OrderSummary = {
      ...firstOrder,
      status: "shipped",
      shippedAt: createdAt,
      delivery: cdekDelivery,
    };
    let orderReads = 0;
    let eventReads = 0;
    let deliveryReads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => {
        orderReads += 1;
        return { body: { order: shippedOrder } };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return { body: { delivery: cdekDelivery, events: [] } };
      },
      "GET /seller/orders/42/events": () => {
        eventReads += 1;
        return { body: { events: [] } };
      },
      "POST /seller/orders/42/deliver": {
        status: 409,
        body: { error: "delivery_not_delivered" },
      },
    });
    const browser = userEvent.setup();
    renderApp(["/admin/orders/42"]);

    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    expect(
      await within(section).findByText(
        "СДЭК ещё не сообщил о доставке. Повторите, когда статус обновится.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(orderReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    expect(
      within(section).getByRole("button", { name: "Отметить доставленным" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Заказ отмечен доставленным.")).not.toBeInTheDocument();
  });

  it("shows seller order loading, a retryable error and then the order", async () => {
    let attempts = 0;
    let resolveFirst!: (value: { status: number; body: { error: string } }) => void;
    const firstRead = new Promise<{ status: number; body: { error: string } }>((resolve) => {
      resolveFirst = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": () => {
        attempts += 1;
        return attempts === 1 ? firstRead : { body: { order: firstOrder } };
      },
      "GET /seller/orders/42/payment": { body: { payment: null } },
    });
    const browser = userEvent.setup();
    renderApp(["/admin/orders/42"]);

    expect(await screen.findByText("Загружаем заказ")).toBeInTheDocument();
    await act(async () => {
      resolveFirst({ status: 500, body: { error: "internal_error" } });
    });
    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказ не загрузился" }),
    ).toBeInTheDocument();
    await browser.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №42" })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it("shows session expiry for a 401 seller order read", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/orders/42": { status: 401, body: { error: "unauthorized" } },
    });

    renderApp(["/admin/orders/42"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  });
});

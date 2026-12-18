import {
  formatRubles,
  kopecks,
  type DeliverySnapshot,
  type OrderPayment,
  type OrderSummary,
} from "@localhand/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFetchMock } from "../test/mock-api.js";
import { renderApp } from "../test/render-app.js";
import { BUYER_TERMS_HASH, BUYER_TERMS_VERSION } from "../lib/terms.js";
import { OrderPage } from "./OrderPage.js";
import { formatOrderDate, formatOrderPhone } from "./OrdersPage.js";

vi.mock("../lib/navigation.js", () => ({
  goToExternal: vi.fn(),
}));

const { goToExternal } = await import("../lib/navigation.js");

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };
const createdAt = "2026-11-27T10:00:00.000Z";
const confirmationUrl = "https://yookassa.example/confirm/abc";
const ATTEMPT_KEY = "11111111-1111-4111-8111-111111111111";

const order: OrderSummary = {
  id: 42,
  shop: { slug: "vintage-shop", name: "Винтаж на районе" },
  status: "new",
  totalKopecks: 509_900,
  buyerPhone: demoUser.phone,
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
    {
      productId: 2,
      name: "Ваза из стекла",
      priceKopecks: 89_900,
      quantity: 1,
    },
  ],
};

const deliveredDelivery: DeliverySnapshot = {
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
  carrier: "СДЭК",
  trackNumber: "1234567890",
  lastStatusCode: "DELIVERED",
  lastStatusAt: createdAt,
};

function payment(overrides: Partial<OrderPayment> = {}): OrderPayment {
  return {
    id: 5,
    status: "pending",
    amountKopecks: 509_900,
    currency: "RUB",
    confirmationUrl,
    createdAt,
    paidAt: null,
    ...overrides,
  };
}

function price(value: number): string {
  return formatRubles(kopecks(value)).replace(/\s+/g, " ");
}

function paymentRequests(fetchMock: ReturnType<typeof installFetchMock>) {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/api/orders/42/payment"));
}

function createPaymentCalls(fetchMock: ReturnType<typeof installFetchMock>) {
  return fetchMock.mock.calls.filter(
    ([url, init]) => String(url).endsWith("/api/orders/42/payments") && init?.method === "POST",
  );
}

function idempotencyKey(init?: RequestInit): string | undefined {
  const headers = init?.headers as Record<string, string> | undefined;
  return headers?.["Idempotency-Key"] ?? headers?.["idempotency-key"];
}

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubEnv("VITE_BUYER_CONFIRM_DELIVERED_ENABLED", "true");
  vi.stubEnv("VITE_MANUAL_DELIVERY_ACK_ENABLED", "true");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.mocked(goToExternal).mockReset();
});

describe("OrderPage", () => {
  it("shows the buyer order with items, total, phone, comment and created date", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/orders/42"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №42" })).toBeInTheDocument();
    expect(await screen.findByText("Новый")).toBeInTheDocument();
    expect(screen.getByText(`Создан ${formatOrderDate(createdAt)}`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Винтаж на районе" })).toHaveAttribute(
      "href",
      "/shops/vintage-shop",
    );
    expect(screen.getByRole("link", { name: "Куртка 90-х" })).toHaveAttribute(
      "href",
      "/products/1",
    );
    expect(screen.getByRole("link", { name: "Ваза из стекла" })).toHaveAttribute(
      "href",
      "/products/2",
    );
    expect(screen.getAllByText(price(420_000)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(price(89_900)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(price(509_900)).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: formatOrderPhone(demoUser.phone) })).toHaveAttribute(
      "href",
      `tel:${demoUser.phone}`,
    );
    expect(screen.getByText("Позвоните после 18:00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute("href", "/orders");

    const paymentSection = screen.getByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата не начата")).toBeInTheDocument();
    expect(within(paymentSection).getByRole("button", { name: "Оплатить" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Доставка" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "История заказа" })).not.toBeInTheDocument();
  });

  it("shows the delivery snapshot with pickup point, track and price", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": {
        body: { order: { ...order, status: "paid", delivery: deliveredDelivery } },
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    const deliverySection = await screen.findByRole("region", { name: "Доставка" });
    expect(within(deliverySection).getByText(deliveredDelivery.pointAddress)).toBeInTheDocument();
    expect(within(deliverySection).getByText("Иван Тестов")).toBeInTheDocument();
    expect(within(deliverySection).getByText(price(45_000))).toBeInTheDocument();
    expect(within(deliverySection).getByText("СДЭК · 1234567890")).toBeInTheDocument();
  });

  it("shows shipped status, seller-managed delivery and order history read-only", async () => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
        lastStatusCode: "seller_reported",
      },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: shippedOrder } },
      "GET /orders/42/payment": { body: { payment: payment() } },
      "GET /orders/42/events": {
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
    });

    renderApp(["/orders/42"]);

    expect(await screen.findByText("Отправлен")).toBeInTheDocument();
    const deliverySection = screen.getByRole("region", { name: "Доставка" });
    expect(within(deliverySection).getByText(/Продавец сообщил/)).toBeInTheDocument();
    expect(
      within(deliverySection).getByText(
        "Доставку организует продавец. После передачи товара доставку может подтвердить только продавец.",
      ),
    ).toBeInTheDocument();
    expect(within(deliverySection).getByText("Почта России · RA123456789RU")).toBeInTheDocument();

    const history = screen.getByRole("region", { name: "История заказа" });
    const historyList = await within(history).findByRole("list");
    expect(historyList.tagName).toBe("OL");
    expect(historyList).toHaveAttribute("aria-live", "polite");
    expect(within(history).getByText("Оплачен → Отправлен")).toBeInTheDocument();
    expect(within(history).getByText(/Продавец/)).toBeInTheDocument();
    expect(within(history).getByText(formatOrderDate(createdAt)).closest("time")).toHaveAttribute(
      "dateTime",
      createdAt,
    );

    expect(screen.queryByRole("button", { name: /Оплатить/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Подтвердить получение/ })).not.toBeInTheDocument();
  });

  it("renders both manual shipped sections with unique keys and no duplicate-key warning", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const shippedManualOrder: OrderSummary = {
        ...order,
        status: "shipped",
        shippedAt: createdAt,
        delivery: {
          ...deliveredDelivery,
          provider: "manual",
          status: "seller_reported",
          carrier: "Почта России",
          trackNumber: "RA123456789RU",
          lastStatusCode: "seller_reported",
        },
      };
      installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/42": { body: { order: shippedManualOrder } },
        "GET /orders/42/payment": { body: { payment: null } },
        "GET /orders/42/events": { body: { events: [] } },
        "GET /orders/42/manual-evidence": { body: { evidence: [] } },
      });

      renderApp(["/orders/42"]);

      expect(await screen.findByRole("region", { name: "Получение" })).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Условия доставки продавцом" }),
      ).toBeInTheDocument();
      const duplicateKeyWarnings = errorSpy.mock.calls.filter((call) =>
        call.some(
          (part) =>
            typeof part === "string" &&
            /Encountered two children with the same key|same key/i.test(part),
        ),
      );
      expect(duplicateKeyWarnings).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("resets manual ack state when switching to another order id", async () => {
    const manualDelivery: DeliverySnapshot = {
      ...deliveredDelivery,
      provider: "manual",
      status: "seller_reported",
      carrier: "Почта России",
      trackNumber: "RA123456789RU",
      lastStatusCode: "seller_reported",
    };
    const firstManualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: manualDelivery,
    };
    const secondManualOrder: OrderSummary = { ...firstManualOrder, id: 43 };
    installFetchMock({
      "GET /orders/42": { body: { order: firstManualOrder } },
      "GET /orders/43": { body: { order: secondManualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/43/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/43/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
      "GET /orders/43/manual-evidence": { body: { evidence: [] } },
    });
    function Harness() {
      const navigate = useNavigate();
      return (
        <>
          <button type="button" onClick={() => navigate("/orders/43")}>
            Следующий заказ
          </button>
          <Routes>
            <Route path="/orders/:id" element={<OrderPage />} />
          </Routes>
        </>
      );
    }
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 } },
    });
    const browser = userEvent.setup();
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/orders/42"]}>
          <Harness />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const ack = await screen.findByRole("region", { name: "Условия доставки продавцом" });
    const checkbox = within(ack).getByLabelText(
      "Я понимаю, что доставку организует продавец. Он — сторона договора доставки, а Local Hand не перевозчик и не сторона этого договора.",
    );
    await browser.click(checkbox);
    expect(checkbox).toBeChecked();

    await browser.click(screen.getByRole("button", { name: "Следующий заказ" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Заказ №43" })).toBeInTheDocument();
    const nextAck = await screen.findByRole("region", { name: "Условия доставки продавцом" });
    expect(
      within(nextAck).getByLabelText(
        "Я понимаю, что доставку организует продавец. Он — сторона договора доставки, а Local Hand не перевозчик и не сторона этого договора.",
      ),
    ).not.toBeChecked();
  });

  it("shows delivered status and the full lifecycle history without actions", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": {
        body: {
          order: {
            ...order,
            status: "delivered",
            shippedAt: createdAt,
            deliveredAt: createdAt,
            delivery: deliveredDelivery,
          },
        },
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": {
        body: {
          events: [
            {
              fromStatus: "paid",
              toStatus: "shipped",
              actorRole: "seller",
              occurredAt: createdAt,
            },
            {
              fromStatus: "shipped",
              toStatus: "delivered",
              actorRole: "buyer",
              occurredAt: createdAt,
            },
          ],
        },
      },
    });

    renderApp(["/orders/42"]);

    expect(await screen.findByText("Доставлен", { exact: true })).toBeInTheDocument();
    const deliverySection = screen.getByRole("region", { name: "Доставка" });
    expect(within(deliverySection).getByText("Доставлено")).toBeInTheDocument();
    const history = screen.getByRole("region", { name: "История заказа" });
    expect(await within(history).findByText("Отправлен → Доставлен")).toBeInTheDocument();
    const historyList = within(history).getByRole("list");
    expect(historyList.tagName).toBe("OL");
    expect(within(historyList).getAllByRole("listitem")).toHaveLength(2);
    expect(within(historyList).getAllByRole("listitem")[0]).toHaveTextContent(
      "Оплачен → Отправлен",
    );
    expect(within(historyList).getAllByRole("listitem")[1]).toHaveTextContent(
      "Отправлен → Доставлен",
    );
    expect(within(history).getByText(/Покупатель/)).toBeInTheDocument();
    const historyTimes = history.querySelectorAll("time");
    expect(historyTimes).toHaveLength(2);
    for (const time of historyTimes) {
      expect(time).toHaveAttribute("dateTime", createdAt);
    }
    expect(screen.queryByRole("button", { name: /Оплатить/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Подтвердить получение/ })).not.toBeInTheDocument();
  });

  it("shows history loading until events resolve", async () => {
    let resolveEvents!: (value: { body: { events: [] } }) => void;
    const eventsPromise = new Promise<{ body: { events: [] } }>((resolve) => {
      resolveEvents = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "shipped" } } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": () => eventsPromise,
    });

    renderApp(["/orders/42"]);

    const loading = await screen.findByText("Загружаем историю заказа…");
    expect(loading.tagName).toBe("OUTPUT");
    expect(loading).toHaveAttribute("aria-live", "polite");
    await act(async () => {
      resolveEvents({ body: { events: [] } });
    });
    expect(await screen.findByText("История появится после отправки заказа.")).toBeInTheDocument();
  });

  it("shows a 429 hint and retry for the history read", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": {
        body: { order: { ...order, status: "shipped", delivery: deliveredDelivery } },
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": {
        status: 429,
        body: { error: "rate_limited" },
      },
    });

    renderApp(["/orders/42"]);

    const history = await screen.findByRole("region", { name: "История заказа" });
    expect(
      await within(history).findByText(
        "История временно недоступна. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    expect(within(history).getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });

  it("shows session expiry for a 401 history read", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "shipped" } } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { status: 401, body: { error: "unauthorized" } },
    });

    renderApp(["/orders/42"]);

    const history = await screen.findByRole("region", { name: "История заказа" });
    expect(await within(history).findByText("Сессия истекла")).toBeInTheDocument();
    expect(within(history).getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(within(history).queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  });

  it("shows the generic history error for a 404 read, not page not-found", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "shipped" } } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { status: 404, body: { error: "not_found" } },
    });

    renderApp(["/orders/42"]);

    const history = await screen.findByRole("region", { name: "История заказа" });
    expect(
      await within(history).findByText("История заказа не загрузилась. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    expect(within(history).getByRole("button", { name: "Повторить" })).toBeInTheDocument();
    expect(within(history).queryByText("Заказ не найден")).not.toBeInTheDocument();
  });

  it.each(["new", "payment_pending"] as const)(
    "hides manual ack before payment (%s)",
    async (status) => {
      const manualOrder: OrderSummary = {
        ...order,
        status,
        delivery: {
          ...deliveredDelivery,
          provider: "manual",
          status: "manual",
          carrier: "Почта России",
          trackNumber: "RA123456789RU",
        },
      };
      installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/42": { body: { order: manualOrder } },
        "GET /orders/42/payment": { body: { payment: null } },
      });

      renderApp(["/orders/42"]);

      expect(await screen.findByRole("heading", { name: /Заказ №/ })).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Условия доставки продавцом" }),
      ).not.toBeInTheDocument();
    },
  );

  it("shows manual ack on a paid order", async () => {
    const paidOrder: OrderSummary = {
      ...order,
      status: "paid",
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "manual",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: paidOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
    });

    renderApp(["/orders/42"]);

    expect(
      await screen.findByRole("region", { name: "Условия доставки продавцом" }),
    ).toBeInTheDocument();
  });

  it("hides the confirm flow when the confirm flag is off", async () => {
    vi.unstubAllEnvs();
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: shippedOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    expect(await screen.findByText("Доставлено")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Получение" })).not.toBeInTheDocument();
    expect(screen.queryByText("Подтвердить получение")).not.toBeInTheDocument();
  });

  it("hides the manual ack when its flag is off and keeps evidence read-only", async () => {
    vi.unstubAllEnvs();
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
    });

    renderApp(["/orders/42"]);

    expect(
      await screen.findByRole("region", { name: "Доказательства доставки" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Условия доставки продавцом" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Подтвердить условия")).not.toBeInTheDocument();
  });

  it("confirms a CDEK delivery with a two-step action and refetches", async () => {
    let delivered = false;
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    let orderReads = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": () => {
        orderReads += 1;
        return {
          body: {
            order: delivered
              ? { ...shippedOrder, status: "delivered", deliveredAt: createdAt }
              : shippedOrder,
          },
        };
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "POST /orders/42/deliver": () => {
        delivered = true;
        return {
          body: { order: { ...shippedOrder, status: "delivered", deliveredAt: createdAt } },
        };
      },
    });
    const browser = userEvent.setup();

    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    expect(
      within(actions).queryByText(
        "Подтверждение получения недоступно: после передачи товара заказ завершает продавец.",
      ),
    ).toBeNull();
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    expect(within(actions).getByText("Подтвердите, что получили заказ.")).toBeInTheDocument();
    expect(within(actions).getByRole("button", { name: "Да, получил" })).toHaveFocus();
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(
          ([url, init]) =>
            String(url).endsWith("/api/orders/42/deliver") && init?.method === "POST",
        ),
      ).toHaveLength(1),
    );
    expect(await screen.findByText("Доставлен", { exact: true })).toBeInTheDocument();
    const deliverySection = screen.getByRole("region", { name: "Доставка" });
    expect(within(deliverySection).getByText("Доставлено")).toBeInTheDocument();
    expect(orderReads).toBeGreaterThan(1);
  });

  it("reads manual evidence with an https-only preview and no storage key", async () => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    let resolveEvidence!: (value: {
      body: {
        evidence: Array<{ type: string; createdAt: string; previewUrl: string | null }>;
      };
    }) => void;
    const evidencePromise = new Promise<{
      body: {
        evidence: Array<{ type: string; createdAt: string; previewUrl: string | null }>;
      };
    }>((resolve) => {
      resolveEvidence = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": () => evidencePromise,
    });

    renderApp(["/orders/42"]);

    const evidence = await screen.findByRole("region", { name: "Доказательства доставки" });
    expect(within(evidence).getByText("Загружаем доказательства доставки…")).toBeInTheDocument();
    await act(async () => {
      resolveEvidence({
        body: {
          evidence: [
            {
              type: "receipt",
              createdAt,
              previewUrl: "https://s3.example/manual-evidence/42/receipt",
            },
            { type: "track", createdAt, previewUrl: null },
          ],
        },
      });
    });

    expect(await within(evidence).findByText("Квитанция")).toBeInTheDocument();
    expect(within(evidence).getByText("Трек")).toBeInTheDocument();
    const preview = within(evidence).getByRole("link", { name: "Открыть файл: Квитанция" });
    expect(preview).toHaveAttribute("href", "https://s3.example/manual-evidence/42/receipt");
    expect(within(evidence).getAllByRole("link")).toHaveLength(1);
    expect(evidence.textContent).not.toMatch(/storageKey|storage_key/);
  });

  it("shows evidence loading/error and retries", async () => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": () =>
        fail ? { status: 500, body: { error: "internal_error" } } : { body: { evidence: [] } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const evidence = await screen.findByRole("region", { name: "Доказательства доставки" });
    expect(
      await within(evidence).findByText("Доказательства не загрузились. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    fail = false;
    await browser.click(within(evidence).getByRole("button", { name: "Повторить" }));
    expect(
      await within(evidence).findByText(
        "Доказательств пока нет. Продавец добавляет их при подтверждении доставки.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    [401, "Сессия истекла. Войдите снова."] as const,
    [
      404,
      "Заказ виден только тому номеру, с которого его оформили. Проверьте, с каким номером вы вошли.",
    ] as const,
  ])("shows a %i confirm error without retrying", async (status, message) => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: shippedOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "POST /orders/42/deliver": { status, body: { error: "request_failed" } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));
    expect(await within(actions).findByText(message)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(
        ([url, init]) => String(url).endsWith("/api/orders/42/deliver") && init?.method === "POST",
      ),
    ).toHaveLength(1);
  });

  it("shows the manual hint and submits the three buyer acknowledgments", async () => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
        lastStatusCode: "seller_reported",
      },
    };
    const ackCalls: Array<Record<string, unknown>> = [];
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
      "POST /orders/42/acknowledge": ({ body }) => {
        const input = body as { scope: string; termsVersion: string; termsHash: string };
        ackCalls.push(input as unknown as Record<string, unknown>);
        return {
          body: {
            acknowledgment: {
              party: "buyer",
              scope: input.scope,
              termsVersion: input.termsVersion,
              termsHash: input.termsHash,
              returnPolicyVersion: null,
              acknowledgedAt: createdAt,
            },
          },
        };
      },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    expect(
      within(actions).getByText(
        "Подтверждение получения недоступно: после передачи товара заказ завершает продавец.",
      ),
    ).toBeInTheDocument();
    expect(
      within(actions).queryByRole("button", { name: "Подтвердить получение" }),
    ).not.toBeInTheDocument();

    const ack = screen.getByRole("region", { name: "Условия доставки продавцом" });
    const submit = within(ack).getByRole("button", { name: "Подтвердить условия" });
    expect(submit).toBeDisabled();
    const boxes = [
      "Я понимаю, что доставку организует продавец. Он — сторона договора доставки, а Local Hand не перевозчик и не сторона этого договора.",
      "Я прочитал условия продавца: срок отправки, порядок возврата и стоимость доставки.",
      "Даю согласие на передачу продавцу имени получателя, телефона для связи и адреса доставки для выполнения заказа.",
    ];
    const requiredBoxes = boxes.map((label) => within(ack).getByLabelText(label));
    for (const box of requiredBoxes) expect(box).toBeRequired();
    await browser.click(requiredBoxes[0]!);
    await browser.click(requiredBoxes[1]!);
    expect(submit).toBeDisabled();
    await browser.click(requiredBoxes[2]!);
    expect(submit).toBeEnabled();
    const optional = within(ack).getByLabelText(
      "Я прочитал правила возврата продавца (необязательно).",
    );
    expect(optional).not.toBeRequired();
    await browser.click(optional);
    expect(submit).toBeEnabled();
    await browser.click(submit);

    expect(await within(ack).findByText("Подтверждение сохранено.")).toBeInTheDocument();
    expect(ackCalls.map((call) => call["scope"])).toEqual([
      "platform_role",
      "seller_terms",
      "pii_transfer",
      "return_policy",
    ]);
    expect(ackCalls.every((call) => call["acknowledged"] === true)).toBe(true);
    expect(ackCalls.every((call) => call["termsVersion"] === BUYER_TERMS_VERSION)).toBe(true);
    expect(ackCalls.every((call) => call["termsHash"] === BUYER_TERMS_HASH)).toBe(true);
  });

  it("keeps the buyer ack form after a rate limit and allows retry", async () => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    let attempts = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
      "POST /orders/42/acknowledge": ({ body }) => {
        attempts += 1;
        if (attempts === 1) return { status: 429, body: { error: "rate_limited" } };
        const input = body as { scope: string; termsVersion: string; termsHash: string };
        return {
          body: {
            acknowledgment: {
              party: "buyer",
              scope: input.scope,
              termsVersion: input.termsVersion,
              termsHash: input.termsHash,
              returnPolicyVersion: null,
              acknowledgedAt: createdAt,
            },
          },
        };
      },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const ack = await screen.findByRole("region", { name: "Условия доставки продавцом" });
    for (const label of [
      "Я понимаю, что доставку организует продавец. Он — сторона договора доставки, а Local Hand не перевозчик и не сторона этого договора.",
      "Я прочитал условия продавца: срок отправки, порядок возврата и стоимость доставки.",
      "Даю согласие на передачу продавцу имени получателя, телефона для связи и адреса доставки для выполнения заказа.",
    ]) {
      await browser.click(within(ack).getByLabelText(label));
    }
    await browser.click(within(ack).getByRole("button", { name: "Подтвердить условия" }));
    expect(
      await within(ack).findByText("Слишком много попыток. Подождите минуту и повторите."),
    ).toBeInTheDocument();
    expect(within(ack).getByRole("button", { name: "Подтвердить условия" })).toBeEnabled();
  });

  it("shows a 409 conflict and refetches the delivery confirm order and history", async () => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    let orderReads = 0;
    let eventReads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": () => {
        orderReads += 1;
        return { body: { order: shippedOrder } };
      },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": () => {
        eventReads += 1;
        return { body: { events: [] } };
      },
      "POST /orders/42/deliver": { status: 409, body: { error: "invalid_order_transition" } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));
    expect(
      await within(actions).findByText("Статус заказа изменился. Обновите страницу."),
    ).toBeInTheDocument();
    expect(within(actions).getByRole("button", { name: "Повторить" })).toBeInTheDocument();
    expect(orderReads).toBeGreaterThan(1);
    expect(eventReads).toBeGreaterThan(1);
  });

  it("shows a 429 hint and retry after confirm rate limit", async () => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    let attempts = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: shippedOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "POST /orders/42/deliver": () => {
        attempts += 1;
        return attempts === 1
          ? { status: 429, body: { error: "rate_limited" } }
          : { body: { order: { ...shippedOrder, status: "delivered", deliveredAt: createdAt } } };
      },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));
    expect(
      await within(actions).findByText("Слишком много попыток. Подождите минуту и повторите."),
    ).toBeInTheDocument();
    await browser.click(within(actions).getByRole("button", { name: "Повторить" }));
    expect(within(actions).getByText("Подтвердите, что получили заказ.")).toBeInTheDocument();
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));
    await waitFor(() => expect(attempts).toBe(2));
  });

  it("shows a 429 payment read hint and retry on the buyer order", async () => {
    let reads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () => {
        reads += 1;
        return reads === 1
          ? { status: 429, body: { error: "rate_limited" } }
          : { body: { payment: null } };
      },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(
      await within(paymentSection).findByText(
        "Статус оплаты временно недоступен. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    expect(
      within(paymentSection).queryByText("Не удалось загрузить статус оплаты."),
    ).not.toBeInTheDocument();
    await browser.click(within(paymentSection).getByRole("button", { name: "Повторить" }));
    expect(await within(paymentSection).findByText("Оплата не начата")).toBeInTheDocument();
    expect(reads).toBeGreaterThanOrEqual(2);
  });

  it("keeps the generic payment read error and retry for non-429 failures", async () => {
    let fail = true;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () =>
        fail ? { status: 500, body: { error: "internal_error" } } : { body: { payment: null } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(
      await within(paymentSection).findByText("Не удалось загрузить статус оплаты."),
    ).toBeInTheDocument();
    expect(
      within(paymentSection).queryByText(
        "Статус оплаты временно недоступен. Подождите минуту и повторите.",
      ),
    ).not.toBeInTheDocument();
    fail = false;
    await browser.click(within(paymentSection).getByRole("button", { name: "Повторить" }));
    expect(await within(paymentSection).findByText("Оплата не начата")).toBeInTheDocument();
  });

  it("creates a payment with an idempotency key and opens the confirmation page", async () => {
    const created = payment();
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: null } },
      "POST /orders/42/payments": { status: 201, body: { payment: created } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    await waitFor(() => expect(goToExternal).toHaveBeenCalledWith(confirmationUrl));
    const calls = createPaymentCalls(fetchMock);
    expect(calls).toHaveLength(1);
    const key = idempotencyKey(calls[0]?.[1]);
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it("keeps the same attempt key when the provider call fails", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: null } },
      "POST /orders/42/payments": { status: 502, body: { error: "provider_unavailable" } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await within(paymentSection).findByRole("button", { name: "Оплатить" });
    const pay = () =>
      browser.click(within(paymentSection).getByRole("button", { name: "Оплатить" }));

    await pay();
    expect(
      await within(paymentSection).findByText(/Платёжный сервис недоступен/),
    ).toBeInTheDocument();
    await pay();

    await waitFor(() => expect(createPaymentCalls(fetchMock)).toHaveLength(2));
    const keys = createPaymentCalls(fetchMock).map(([, init]) => idempotencyKey(init));
    expect(keys[0]).toBeTruthy();
    expect(keys[0]).toBe(keys[1]);
  });

  it("starts a new attempt key after a canceled payment", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": {
        body: { payment: payment({ status: "canceled", confirmationUrl: null }) },
      },
      "POST /orders/42/payments": { status: 201, body: { payment: payment() } },
    });
    window.sessionStorage.setItem("localhand.payment.attempt.42", ATTEMPT_KEY);

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата отменена")).toBeInTheDocument();
    await browser.click(
      await within(paymentSection).findByRole("button", { name: "Повторить оплату" }),
    );

    await waitFor(() => expect(createPaymentCalls(fetchMock)).toHaveLength(1));
    const key = idempotencyKey(createPaymentCalls(fetchMock)[0]?.[1]);
    expect(key).not.toBe(ATTEMPT_KEY);
  });

  it("refetches the order after a canceled payment and restores retry without reload", async () => {
    let orderReads = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": () => ({
        body: {
          order: orderReads++ === 0 ? { ...order, status: "payment_pending" } : order,
        },
      }),
      "GET /orders/42/payment": {
        body: { payment: payment({ status: "canceled", confirmationUrl: null }) },
      },
      "POST /orders/42/payments": { status: 201, body: { payment: payment() } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата отменена")).toBeInTheDocument();
    const retry = await within(paymentSection).findByRole("button", {
      name: "Повторить оплату",
    });
    await browser.click(retry);

    await waitFor(() => expect(createPaymentCalls(fetchMock)).toHaveLength(1));
    expect(orderReads).toBeGreaterThanOrEqual(2);
  });

  it("reuses a stored attempt key while no payment exists", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: null } },
      "POST /orders/42/payments": { status: 201, body: { payment: payment() } },
    });
    window.sessionStorage.setItem("localhand.payment.attempt.42", ATTEMPT_KEY);

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    await waitFor(() => expect(createPaymentCalls(fetchMock)).toHaveLength(1));
    expect(idempotencyKey(createPaymentCalls(fetchMock)[0]?.[1])).toBe(ATTEMPT_KEY);
  });

  it("resumes a pending attempt without a confirmation URL with the stored key", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": {
        body: { payment: payment({ confirmationUrl: null }) },
      },
      "POST /orders/42/payments": { status: 201, body: { payment: payment() } },
    });
    window.sessionStorage.setItem("localhand.payment.attempt.42", ATTEMPT_KEY);

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(
      await within(paymentSection).findByText("Не удалось подтвердить оплату"),
    ).toBeInTheDocument();
    expect(
      within(paymentSection).getByText(
        "Неизвестно, прошла ли оплата. Повторите её: новый платёж не создаст второе списание.",
      ),
    ).toBeInTheDocument();
    expect(within(paymentSection).queryByText(/Проверяем оплату/)).not.toBeInTheDocument();

    await browser.click(
      await within(paymentSection).findByRole("button", { name: "Повторить оплату" }),
    );

    await waitFor(() => expect(goToExternal).toHaveBeenCalledWith(confirmationUrl));
    const calls = createPaymentCalls(fetchMock);
    expect(calls).toHaveLength(1);
    expect(idempotencyKey(calls[0]?.[1])).toBe(ATTEMPT_KEY);
  });

  it("prioritizes a pending payment over the order status", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: payment() } },
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Ожидает оплаты")).toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: "Оплатить" }),
    ).not.toBeInTheDocument();
    expect(within(paymentSection).getByText(price(509_900))).toBeInTheDocument();
    expect(screen.getAllByText("Ожидает оплаты").length).toBeGreaterThan(0);
    expect(screen.queryByText("Новый")).not.toBeInTheDocument();

    const continueButton = within(paymentSection).getByRole("link", { name: "Продолжить оплату" });
    expect(continueButton).toHaveAttribute("href", confirmationUrl);
  });

  it("shows manual_review as a separate payment state without a pay button", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "payment_pending" } } },
      "GET /orders/42/payment": {
        body: { payment: payment({ status: "manual_review", confirmationUrl: null }) },
      },
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата на проверке")).toBeInTheDocument();
    expect(within(paymentSection).getByText(/Платёж проверит поддержка/)).toBeInTheDocument();
    expect(within(paymentSection).queryByText(/runbook|ops/i)).not.toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("link", { name: /Продолжить оплату/ }),
    ).not.toBeInTheDocument();
  });

  it("shows a succeeded payment and the paid date", async () => {
    const paidAt = "2026-11-27T12:00:00.000Z";
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "paid" } } },
      "GET /orders/42/payment": {
        body: {
          payment: payment({ status: "succeeded", confirmationUrl: null, paidAt }),
        },
      },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата прошла")).toBeInTheDocument();
    expect(
      within(paymentSection).getByText(`Оплачен ${formatOrderDate(paidAt)}`),
    ).toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
    const history = screen.getByRole("region", { name: "История заказа" });
    expect(
      await within(history).findByText("История появится после отправки заказа."),
    ).toBeInTheDocument();
  });

  it("refetches the active payment on a 409 payment_in_progress", async () => {
    let paymentReads = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () => {
        paymentReads += 1;
        return { body: { payment: paymentReads === 1 ? null : payment() } };
      },
      "POST /orders/42/payments": { status: 409, body: { error: "payment_in_progress" } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    expect(await within(paymentSection).findByText("Ожидает оплаты")).toBeInTheDocument();
    expect(paymentRequests(fetchMock).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/payment_in_progress/)).not.toBeInTheDocument();
  });

  it("refetches the order and payment on a 409 invalid_order_transition", async () => {
    let paymentReads = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () => {
        paymentReads += 1;
        return { body: { payment: paymentReads === 1 ? null : payment() } };
      },
      "POST /orders/42/payments": { status: 409, body: { error: "invalid_order_transition" } },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    expect(await within(paymentSection).findByText("Ожидает оплаты")).toBeInTheDocument();
    expect(paymentReads).toBeGreaterThanOrEqual(2);
    expect(paymentRequests(fetchMock).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/invalid_order_transition/)).not.toBeInTheDocument();
  });

  it("rechecks seller payment availability after a 409 and restores the pay button", async () => {
    let paymentReads = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () => {
        paymentReads += 1;
        return { body: { payment: null } };
      },
      "POST /orders/42/payments": {
        status: 409,
        body: { error: "seller_payment_unavailable" },
      },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    expect(
      await within(paymentSection).findByText(/Продавец не подключил приём платежей/),
    ).toBeInTheDocument();
    expect(paymentRequests(fetchMock).length).toBeGreaterThanOrEqual(1);

    await browser.click(
      await within(paymentSection).findByRole("button", { name: "Проверить ещё раз" }),
    );

    await waitFor(() => expect(paymentReads).toBeGreaterThanOrEqual(2));
    expect(
      await within(paymentSection).findByRole("button", { name: "Оплатить" }),
    ).toBeInTheDocument();
  });

  it("tells the buyer honestly when the seller has no connected payments", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": { body: { payment: null } },
      "POST /orders/42/payments": {
        status: 409,
        body: { error: "seller_payment_unavailable" },
      },
    });

    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

    expect(
      await within(paymentSection).findByText(/Продавец не подключил приём платежей/),
    ).toBeInTheDocument();
    expect(within(paymentSection).getByText("Оплата не подключена")).toBeInTheDocument();
    expect(screen.queryByText(/seller_payment_unavailable|409/)).not.toBeInTheDocument();
  });

  it("polls the payment status after returning from the provider", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let reads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "payment_pending" } } },
      "GET /orders/42/payment": () => {
        reads += 1;
        return {
          body: {
            payment:
              reads === 1
                ? payment()
                : payment({ status: "succeeded", confirmationUrl: null, paidAt: createdAt }),
          },
        };
      },
    });

    renderApp(["/orders/42?payment=return"]);

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Оплата" })).toHaveTextContent("Ожидает оплаты"),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_500);
    });

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Оплата" })).toHaveTextContent("Оплата прошла"),
    );
    expect(reads).toBeGreaterThanOrEqual(2);
  });

  it("offers a manual re-check after 60 seconds of polling", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let reads = 0;
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "payment_pending" } } },
      "GET /orders/42/payment": () => {
        reads += 1;
        return { body: { payment: payment() } };
      },
    });

    renderApp(["/orders/42?payment=return"]);

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Оплата" })).toHaveTextContent("Ожидает оплаты"),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });

    const recheck = await screen.findByRole("button", { name: "Проверить ещё раз" });
    const before = reads;
    await act(async () => {
      recheck.click();
    });
    await waitFor(() => expect(reads).toBeGreaterThan(before));
  });

  it("shows a not-found state for a missing or foreign order", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/999": { status: 404, body: { error: "not_found" } },
    });

    renderApp(["/orders/999"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказ не найден" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К заказам" })).toHaveAttribute("href", "/orders");
  });

  it("does not request an invalid order id", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
    });

    renderApp(["/orders/not-a-number"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказ не найден" }),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/api/orders/not-a-number")),
    ).toBe(false);
  });

  it("waits for carrier delivery before offering the confirm action", async () => {
    const inTransitOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: { ...deliveredDelivery, status: "in_transit", lastStatusCode: "IN_TRANSIT" },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: inTransitOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    expect(
      within(actions).getByText("Подтверждение появится, когда перевозчик сообщит о доставке."),
    ).toHaveAttribute("aria-live", "polite");
    expect(
      within(actions).queryByRole("button", { name: "Подтвердить получение" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Оплатить/ })).not.toBeInTheDocument();
  });

  it("cancels the confirmation step without confirming the delivery", async () => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: shippedOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    expect(within(actions).getByText("Подтвердите, что получили заказ.")).toBeInTheDocument();
    await browser.click(within(actions).getByRole("button", { name: "Отмена" }));
    expect(within(actions).queryByText("Подтвердите, что получили заказ.")).not.toBeInTheDocument();
    expect(
      within(actions).getByRole("button", { name: "Подтвердить получение" }),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) => String(url).endsWith("/api/orders/42/deliver") && init?.method === "POST",
      ),
    ).toBe(false);
  });

  it("disables the confirmation controls while the delivery request is pending", async () => {
    const shippedOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: deliveredDelivery,
    };
    let resolveDeliver!: (value: { body: { order: OrderSummary } }) => void;
    let delivered = false;
    let posts = 0;
    const deliveredOrder: OrderSummary = {
      ...shippedOrder,
      status: "delivered",
      deliveredAt: createdAt,
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": () => ({ body: { order: delivered ? deliveredOrder : shippedOrder } }),
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "POST /orders/42/deliver": () => {
        posts += 1;
        return new Promise((resolve) => {
          resolveDeliver = resolve;
        });
      },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const actions = await screen.findByRole("region", { name: "Получение" });
    await browser.click(within(actions).getByRole("button", { name: "Подтвердить получение" }));
    await browser.click(within(actions).getByRole("button", { name: "Да, получил" }));

    const pending = await within(actions).findByRole("button", { name: "Подтверждаем…" });
    expect(pending).toBeDisabled();
    expect(within(actions).getByRole("button", { name: "Отмена" })).toBeDisabled();
    await browser.click(pending);
    expect(posts).toBe(1);

    delivered = true;
    resolveDeliver({ body: { order: deliveredOrder } });
    expect(await screen.findByText("Доставлен", { exact: true })).toBeInTheDocument();
  });

  it.each([
    [
      "order_already_paid",
      "paid",
      payment({ status: "succeeded", confirmationUrl: null, paidAt: createdAt }),
      "Оплата прошла",
    ],
    [
      "payment_requires_review",
      "payment_pending",
      payment({ status: "manual_review", confirmationUrl: null }),
      "Оплата на проверке",
    ],
  ] as const)(
    "refetches order and payment after a 409 %s and hides the pay button",
    async (code, nextStatus, nextPayment, label) => {
      let orderReads = 0;
      let paymentReads = 0;
      const fetchMock = installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/42": () => {
          orderReads += 1;
          return {
            body: { order: { ...order, status: orderReads === 1 ? "new" : nextStatus } },
          };
        },
        "GET /orders/42/payment": () => {
          paymentReads += 1;
          return { body: { payment: paymentReads === 1 ? null : nextPayment } };
        },
        "GET /orders/42/events": { body: { events: [] } },
        "POST /orders/42/payments": { status: 409, body: { error: code } },
      });
      const browser = userEvent.setup();
      renderApp(["/orders/42"]);

      const paymentSection = await screen.findByRole("region", { name: "Оплата" });
      await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

      expect(await within(paymentSection).findByText(label)).toBeInTheDocument();
      await waitFor(() => expect(orderReads).toBeGreaterThanOrEqual(2));
      await waitFor(() => expect(paymentReads).toBeGreaterThanOrEqual(2));
      expect(paymentRequests(fetchMock).length).toBeGreaterThanOrEqual(2);
      expect(
        within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(code)).not.toBeInTheDocument();
    },
  );

  it("shows the paid fallback and no pay button for a paid order without a payment row", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "paid" } } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Заказ оплачен.")).toBeInTheDocument();
    expect(within(paymentSection).queryByText("Оплата не начата")).not.toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the payment creation state without a pay button while payment is pending", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: { ...order, status: "payment_pending" } } },
      "GET /orders/42/payment": { body: { payment: null } },
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText(/Платёж создаётся/)).toBeInTheDocument();
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the delivered order badge over a succeeded payment and hides the pay button", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": {
        body: {
          order: {
            ...order,
            status: "delivered",
            shippedAt: createdAt,
            deliveredAt: createdAt,
            delivery: deliveredDelivery,
          },
        },
      },
      "GET /orders/42/payment": {
        body: {
          payment: payment({ status: "succeeded", confirmationUrl: null, paidAt: createdAt }),
        },
      },
      "GET /orders/42/events": { body: { events: [] } },
    });

    renderApp(["/orders/42"]);

    expect(await screen.findByText("Доставлен", { exact: true })).toBeInTheDocument();
    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    expect(await within(paymentSection).findByText("Оплата прошла")).toBeInTheDocument();
    expect(screen.getAllByText("Оплата прошла")).toHaveLength(1);
    expect(
      within(paymentSection).queryByRole("button", { name: /Оплатить/ }),
    ).not.toBeInTheDocument();
  });

  it("shows order loading, a retryable error and then the order", async () => {
    let attempts = 0;
    let resolveFirst!: (value: { status: number; body: { error: string } }) => void;
    const firstRead = new Promise<{ status: number; body: { error: string } }>((resolve) => {
      resolveFirst = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": () => {
        attempts += 1;
        return attempts === 1 ? firstRead : { body: { order } };
      },
      "GET /orders/42/payment": { body: { payment: null } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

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

  it("shows session expiry for a 401 buyer order read", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { status: 401, body: { error: "unauthorized" } },
    });

    renderApp(["/orders/42"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  });

  it.each([
    [
      429,
      "rate_limited",
      "Доказательства временно недоступны. Подождите минуту и повторите.",
      true,
    ],
    [401, "unauthorized", "Сессия истекла. Войдите снова.", false],
  ] as const)("shows the evidence %i error state", async (status, error, message, retry) => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { status, body: { error } },
    });
    renderApp(["/orders/42"]);

    const evidence = await screen.findByRole("region", { name: "Доказательства доставки" });
    expect(await within(evidence).findByText(message)).toBeInTheDocument();
    if (retry) {
      expect(within(evidence).getByRole("button", { name: "Повторить" })).toBeInTheDocument();
    } else {
      expect(within(evidence).queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
    }
  });

  it.each([
    [401, "unauthorized", "Сессия истекла. Войдите снова."],
    [
      404,
      "not_found",
      "Заказ виден только тому номеру, с которого его оформили. Проверьте, с каким номером вы вошли.",
    ],
    [409, "manual_delivery_disabled", "Статус заказа изменился. Обновите страницу."],
  ] as const)("maps a %i buyer acknowledgment error", async (status, error, message) => {
    const manualOrder: OrderSummary = {
      ...order,
      status: "shipped",
      shippedAt: createdAt,
      delivery: {
        ...deliveredDelivery,
        provider: "manual",
        status: "seller_reported",
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      },
    };
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order: manualOrder } },
      "GET /orders/42/payment": { body: { payment: null } },
      "GET /orders/42/events": { body: { events: [] } },
      "GET /orders/42/manual-evidence": { body: { evidence: [] } },
      "POST /orders/42/acknowledge": { status, body: { error } },
    });
    const browser = userEvent.setup();
    renderApp(["/orders/42"]);

    const ack = await screen.findByRole("region", { name: "Условия доставки продавцом" });
    for (const label of [
      "Я понимаю, что доставку организует продавец. Он — сторона договора доставки, а Local Hand не перевозчик и не сторона этого договора.",
      "Я прочитал условия продавца: срок отправки, порядок возврата и стоимость доставки.",
      "Даю согласие на передачу продавцу имени получателя, телефона для связи и адреса доставки для выполнения заказа.",
    ]) {
      await browser.click(within(ack).getByLabelText(label));
    }
    await browser.click(within(ack).getByRole("button", { name: "Подтвердить условия" }));

    expect(await within(ack).findByText(message)).toBeInTheDocument();
    expect(within(ack).getByRole("button", { name: "Подтвердить условия" })).toBeEnabled();
  });

  it("shows the payment loading state while the payment read is pending", async () => {
    let resolvePayment!: (value: { body: { payment: null } }) => void;
    const paymentPromise = new Promise<{ body: { payment: null } }>((resolve) => {
      resolvePayment = resolve;
    });
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /orders/42": { body: { order } },
      "GET /orders/42/payment": () => paymentPromise,
    });

    renderApp(["/orders/42"]);

    const paymentSection = await screen.findByRole("region", { name: "Оплата" });
    const loading = await within(paymentSection).findByText("Проверяем оплату…");
    expect(loading.tagName).toBe("OUTPUT");
    expect(loading).toHaveAttribute("aria-live", "polite");
    await act(async () => {
      resolvePayment({ body: { payment: null } });
    });
    expect(await within(paymentSection).findByText("Оплата не начата")).toBeInTheDocument();
  });

  it.each([
    [
      "rate_limited",
      429,
      "rate_limited",
      "Слишком много попыток оплаты. Подождите минуту и попробуйте снова.",
    ],
    ["network", 0, "", "Не удалось начать оплату. Проверьте соединение и попробуйте снова."],
    ["generic", 400, "invalid_request", "Не удалось начать оплату. Попробуйте ещё раз."],
  ] as const)(
    "maps a %s payment creation error from the pay mutation",
    async (mode, status, code, message) => {
      installFetchMock({
        "GET /auth/me": { body: { user: demoUser } },
        "GET /orders/42": { body: { order } },
        "GET /orders/42/payment": { body: { payment: null } },
        "POST /orders/42/payments": () => {
          if (mode === "network") {
            throw new TypeError("Failed to fetch");
          }
          return { status, body: { error: code } };
        },
      });
      const browser = userEvent.setup();
      renderApp(["/orders/42"]);

      const paymentSection = await screen.findByRole("region", { name: "Оплата" });
      await browser.click(await within(paymentSection).findByRole("button", { name: "Оплатить" }));

      expect(await within(paymentSection).findByText(message)).toBeInTheDocument();
      expect(within(paymentSection).getByRole("button", { name: "Оплатить" })).toBeInTheDocument();
    },
  );
});

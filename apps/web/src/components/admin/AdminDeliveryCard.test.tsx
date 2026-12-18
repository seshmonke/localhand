import {
  MANUAL_EVIDENCE_FILE_MAX_BYTES,
  SELLER_ACK_POLICY,
  type DeliverySnapshot,
  type DeliveryTariffListResponse,
  type OrderSummary,
} from "@localhand/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFetchMock, type MockRoutes } from "../../test/mock-api.js";
import { AdminDeliveryCard } from "./AdminDeliveryCard.js";

const createdAt = "2026-11-27T10:00:00.000Z";
const quoted: DeliverySnapshot = {
  provider: "cdek",
  status: "quoted",
  cityCode: 44,
  cityName: "Москва",
  pointCode: "MSK001",
  pointAddress: "ул. Тестовая, 1, ПВЗ «Тестовый»",
  recipientName: "Иван Тестов",
  tariffCode: "137",
  tariffName: "Посылка склад-склад",
  priceKopecks: 41_000,
  periodMin: 2,
  periodMax: 5,
  providerOrderId: null,
  providerNumber: null,
  carrier: null,
  trackNumber: null,
  lastStatusCode: null,
  lastStatusAt: null,
};
const created: DeliverySnapshot = {
  ...quoted,
  status: "created",
  providerOrderId: "cdek-order-42",
  providerNumber: "CDEK-00042",
  trackNumber: "1234567890",
  lastStatusCode: "CREATED",
  lastStatusAt: createdAt,
};
const deliveredCdek: DeliverySnapshot = {
  ...created,
  status: "delivered",
  lastStatusCode: "DELIVERED",
  lastStatusAt: createdAt,
};
const manual: DeliverySnapshot = {
  ...quoted,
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
const testBuyerPhone = ["+7", "999", "000", "00", "07"].join("");

const orderBase: OrderSummary = {
  id: 42,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "paid",
  totalKopecks: 420_000,
  buyerPhone: testBuyerPhone,
  comment: null,
  createdAt,
  shippedAt: null,
  deliveredAt: null,
  delivery: manual,
  items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
};
const shippedOrder: OrderSummary = {
  ...orderBase,
  status: "shipped",
  shippedAt: createdAt,
  delivery: { ...manual, status: "seller_reported" },
};

function tariff(code: string, name: string, price: number, min: number, max: number) {
  return {
    shopId: 1,
    tariffCode: code,
    tariffName: name,
    priceKopecks: price,
    periodMin: min,
    periodMax: max,
  };
}
const tariffs: DeliveryTariffListResponse = {
  paid: { tariffCode: "137", priceKopecks: 45_000 },
  tariffs: [
    tariff("136", "Посылка склад-ПВЗ", 45_000, 2, 5),
    tariff("137", "Посылка склад-склад", 45_000, 1, 4),
  ],
};

function setupCard(
  routes: MockRoutes,
  props: Partial<Parameters<typeof AdminDeliveryCard>[0]> = {},
) {
  const fetchMock = installFetchMock(routes);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminDeliveryCard orderId={42} orderStatus="paid" delivery={quoted} {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { fetchMock, client, unmount: view.unmount };
}

function renderCard(
  routes: MockRoutes,
  props: Partial<Parameters<typeof AdminDeliveryCard>[0]> = {},
) {
  return setupCard(routes, props).fetchMock;
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function fillManualTrack(
  section: HTMLElement,
  carrier = "Почта России",
  trackNumber = "RA123456789RU",
) {
  const browser = userEvent.setup();
  await browser.type(within(section).getByLabelText("Перевозчик"), carrier);
  await browser.type(within(section).getByLabelText("Трек"), trackNumber);
  return browser;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("AdminDeliveryCard", () => {
  it("shows seller_reported read-only after shipment with the order history", async () => {
    renderCard(
      {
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
      },
      {
        orderStatus: "shipped",
        delivery: { ...manual, status: "seller_reported" },
      },
    );
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(within(section).getByText(/Продавец сообщил/)).toBeInTheDocument();
    expect(
      within(section).queryByRole("button", { name: "Создать отправление" }),
    ).not.toBeInTheDocument();
    expect(
      within(section).queryByRole("button", { name: "Сохранить трек" }),
    ).not.toBeInTheDocument();
    expect(
      within(section).queryByRole("button", { name: "Отметить отправленным" }),
    ).not.toBeInTheDocument();
    const history = screen.getByRole("region", { name: "История заказа" });
    expect(await within(history).findByText("Оплачен → Отправлен")).toBeInTheDocument();
    const historyList = within(history).getByRole("list");
    expect(historyList.tagName).toBe("OL");
    expect(historyList).toHaveAttribute("aria-live", "polite");
    expect(within(history).getByText(/Продавец/)).toBeInTheDocument();
    expect(history.querySelector("time")).toHaveAttribute("dateTime", createdAt);
  });

  it("creates a shipment with the paid tariff only and shows track and events", async () => {
    let shipped = false;
    const fetchMock = renderCard({
      "GET /seller/orders/42/delivery": () => ({
        body: shipped
          ? {
              delivery: created,
              events: [{ statusCode: "CREATED", statusName: "Создано", occurredAt: createdAt }],
            }
          : { delivery: quoted, events: [] },
      }),
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": () => {
        shipped = true;
        return { status: 201, body: { delivery: created } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(await within(section).findByText("Ожидает отправки")).toBeInTheDocument();
    const labels = [...section.querySelectorAll("dt")].map((node) => node.textContent);
    expect(labels).toEqual(["Город", "ПВЗ получателя", "Получатель", "Стоимость", "Тариф", "Срок"]);

    await browser.click(within(section).getByRole("button", { name: "Рассчитать тарифы" }));
    const paidLabel = await within(section).findByText(/Оплаченный тариф/);
    expect(paidLabel).toHaveTextContent("Посылка склад-склад");
    expect(paidLabel).toHaveTextContent("410");
    const list = within(section).getByRole("list", { name: "Доступные тарифы" });
    expect(within(list).getByText("Посылка склад-склад").closest("li")).toHaveTextContent("450");
    await browser.click(within(section).getByRole("button", { name: "Создать отправление" }));

    expect(
      await within(section).findByText(/Отправление создано\. Трек: 1234567890/),
    ).toBeInTheDocument();
    expect(await within(section).findByText("Создано")).toBeInTheDocument();
    expect(within(section).getByText("Перевозчик · 1234567890")).toBeInTheDocument();
    expect(within(section).queryByRole("button", { name: "Создать отправление" })).toBeNull();

    const post = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/api/seller/orders/42/delivery") && init?.method === "POST",
    );
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ tariffCode: "137" });
  });

  it("explains a tariff mismatch and keeps the quoted snapshot", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": {
        status: 409,
        body: { error: "delivery_tariff_mismatch" },
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    await browser.click(
      await within(section).findByRole("button", { name: "Создать отправление" }),
    );

    expect(
      await within(section).findByText(/Тариф изменился\. Пересчитайте тарифы/),
    ).toBeInTheDocument();
    expect(within(section).getByText("Ожидает отправки")).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "Создать отправление" })).toBeEnabled();
    expect(within(section).queryByText(/delivery_tariff_mismatch|409/)).toBeNull();
  });

  it("reports a provider outage and allows a retry", async () => {
    let attempts = 0;
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": () => {
        attempts += 1;
        return { status: 502, body: { error: "delivery_provider_error" } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    await browser.click(
      await within(section).findByRole("button", { name: "Создать отправление" }),
    );

    expect(
      await within(section).findByText(/СДЭК временно недоступен\. Повторите попытку позже/),
    ).toBeInTheDocument();
    const retry = within(section).getByRole("button", { name: "Создать отправление" });
    await browser.click(retry);
    await waitFor(() => expect(attempts).toBe(2));
  });

  it("reports a network error when creating a shipment", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": () => {
        throw new TypeError("Failed to fetch");
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    await browser.click(
      await within(section).findByRole("button", { name: "Создать отправление" }),
    );

    expect(
      await within(section).findByText("Не удалось создать отправление. Попробуйте ещё раз."),
    ).toBeInTheDocument();
  });

  it.each([
    ["delivery_not_paid", "Доставка доступна после оплаты."],
    ["delivery_snapshot_missing", "В заказе нет данных доставки — трек можно ввести вручную."],
    [
      "delivery_dimensions_missing",
      "У товаров не заполнены вес и габариты. Заполните их в карточках товаров.",
    ],
  ])("shows the %s conflict message", async (code, text) => {
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": { status: 409, body: { error: code } },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    await browser.click(
      await within(section).findByRole("button", { name: "Создать отправление" }),
    );

    expect(await within(section).findByText(text)).toBeInTheDocument();
  });

  it("reports a network error when saving a manual track", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "PATCH /seller/orders/42/delivery": () => {
        throw new TypeError("Failed to fetch");
      },
    });
    const section = screen.getByRole("region", { name: "Доставка" });
    await within(section).findByText("Ожидает отправки");
    const browser = await fillManualTrack(section);
    await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));

    expect(
      await within(section).findByText("Не удалось сохранить трек. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "Сохранить трек" })).toBeEnabled();
  });

  it("reports a network error when calculating tariffs", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": () => {
        throw new TypeError("Failed to fetch");
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));

    expect(
      await within(section).findByText("Не удалось рассчитать тарифы. Попробуйте ещё раз."),
    ).toBeInTheDocument();
  });

  it("refreshes data when create reports delivery_already_exists", async () => {
    let gets = 0;
    renderCard({
      "GET /seller/orders/42/delivery": () => {
        gets += 1;
        return { body: { delivery: quoted, events: [] } };
      },
      "GET /seller/orders/42/delivery/tariffs": { body: tariffs },
      "POST /seller/orders/42/delivery": {
        status: 409,
        body: { error: "delivery_already_exists" },
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    await browser.click(
      await within(section).findByRole("button", { name: "Создать отправление" }),
    );

    expect(
      await within(section).findByText("Отправление уже создано. Обновляем данные."),
    ).toBeInTheDocument();
    expect(within(section).queryByText(/delivery_already_exists|409/)).toBeNull();
    expect(gets).toBe(2);
  });

  it("shows an expired session for a 401 without hiding the snapshot", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { status: 401, body: { error: "unauthorized" } },
    });
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(
      await within(section).findByRole("heading", { name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(within(section).getByText("Иван Тестов")).toBeInTheDocument();
  });

  it("shows a not-found message for a 404 without hiding the snapshot", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": { status: 404, body: { error: "not_found" } },
    });
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(await within(section).findByText("Заказ не найден.")).toBeInTheDocument();
    expect(within(section).getByText("Иван Тестов")).toBeInTheDocument();
  });

  it("offers manual entry for a paid order without a delivery snapshot", () => {
    const fetchMock = renderCard({}, { delivery: null });
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(within(section).getByText("Доставка не оформлена")).toBeInTheDocument();
    expect(within(section).getByText(/Трек можно ввести вручную/)).toBeInTheDocument();
    expect(within(section).getByText(/Если отправление СДЭК не создано/)).toBeInTheDocument();
    expect(within(section).getByText("Латинские буквы, цифры и дефис.")).toBeInTheDocument();
    expect(within(section).getByLabelText("Перевозчик")).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "Сохранить трек" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the after-payment state and no actions for an unpaid order", () => {
    const fetchMock = renderCard({}, { orderStatus: "new", delivery: null });
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(within(section).getByText(/Доставка доступна после оплаты/)).toBeInTheDocument();
    expect(within(section).queryByRole("button")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("renders the newest event first and refreshes the delivery on demand", async () => {
    const newer = "2026-11-28T10:00:00.000Z";
    let gets = 0;
    renderCard({
      "GET /seller/orders/42/delivery": () => {
        gets += 1;
        return {
          body: {
            delivery: {
              ...created,
              status: "in_transit" as const,
              trackNumber: "1234567890",
              lastStatusCode: "IN_TRANSIT",
              lastStatusAt: newer,
            },
            events: [
              { statusCode: "CREATED", statusName: "Создано", occurredAt: createdAt },
              { statusCode: "IN_TRANSIT", statusName: "В пути", occurredAt: newer },
            ],
          },
        };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await within(section).findByText("Создано");
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([expect.stringContaining("В пути"), expect.stringContaining("Создано")]);
    expect(within(section).getByRole("button", { name: "Обновить" })).toHaveClass("h-11");
    await browser.click(within(section).getByRole("button", { name: "Обновить" }));
    await waitFor(() => expect(gets).toBe(2));
  });

  it("renders a single empty-history line and never exposes raw ids or codes", async () => {
    renderCard({
      "GET /seller/orders/42/delivery": {
        body: { delivery: { ...created, trackNumber: null }, events: [] },
      },
    });
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(await within(section).findByText("Событий пока нет.")).toBeInTheDocument();
    expect(within(section).getByText("Посылка склад-склад")).toBeInTheDocument();
    expect(within(section).queryByText("Трек")).toBeNull();
    for (const raw of ["cdek-order-42", "MSK001", "CREATED", "137", "CDEK-00042"]) {
      expect(within(section).queryByText(new RegExp(raw))).toBeNull();
    }
  });

  const manualEvent = {
    statusCode: "MANUAL",
    statusName: "Почта России",
    occurredAt: createdAt,
  };

  it.each([
    ["a quoted delivery", quoted as DeliverySnapshot | null, false, 2],
    ["a legacy order without a delivery snapshot", null as DeliverySnapshot | null, true, 1],
  ] as Array<[string, DeliverySnapshot | null, boolean, number]>)(
    "saves a manual carrier and track for %s",
    async (_, delivery, note, gets) => {
      let saved = false;
      const fetchMock = renderCard(
        {
          "GET /seller/orders/42/delivery": () => ({
            body: { delivery: saved ? manual : quoted, events: saved ? [manualEvent] : [] },
          }),
          "PATCH /seller/orders/42/delivery": () => {
            saved = true;
            return { body: { delivery: manual } };
          },
        },
        { delivery },
      );
      const browser = userEvent.setup();
      const section = screen.getByRole("region", { name: "Доставка" });
      if (note) {
        expect(within(section).getByText("Доставка не оформлена")).toBeInTheDocument();
        expect(
          within(section).getByText(/Город, ПВЗ и получатель не сохранены в заказе/),
        ).toBeInTheDocument();
      } else {
        await within(section).findByText("Ожидает отправки");
      }

      await browser.type(within(section).getByLabelText("Перевозчик"), "Почта России");
      await browser.type(within(section).getByLabelText("Трек"), "RA123456789RU");
      await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));

      expect(await within(section).findByText("Ручной трек сохранён.")).toBeInTheDocument();
      expect(within(section).getByText("Доставка продавцом")).toBeInTheDocument();
      expect(within(section).getByText("Почта России · RA123456789RU")).toBeInTheDocument();
      expect(within(section).queryByRole("button", { name: "Сохранить трек" })).toBeNull();

      const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
      expect(JSON.parse(String(patch?.[1]?.body))).toEqual({
        carrier: "Почта России",
        trackNumber: "RA123456789RU",
      });
      expect(
        fetchMock.mock.calls.filter(
          ([url, init]) =>
            String(url).endsWith("/api/seller/orders/42/delivery") &&
            (init?.method ?? "GET") === "GET",
        ),
      ).toHaveLength(gets);
    },
  );

  it.each([
    ["a CDEK order exists", created, "Отправление создано"],
    [
      "a provider order exists without a track",
      { ...created, trackNumber: null },
      "Отправление создано",
    ],
    ["the delivery is already manual", manual, "Доставка продавцом"],
    [
      "a track number already exists",
      { ...quoted, carrier: "СДЭК", trackNumber: "1234567890" },
      "Ожидает отправки",
    ],
  ] as Array<[string, DeliverySnapshot, string]>)(
    "does not offer the manual form when %s",
    async (_, snapshot, label) => {
      renderCard(
        { "GET /seller/orders/42/delivery": { body: { delivery: snapshot, events: [] } } },
        { delivery: snapshot },
      );
      const section = screen.getByRole("region", { name: "Доставка" });
      expect(await within(section).findByText(label)).toBeInTheDocument();
      expect(within(section).queryByRole("button", { name: "Сохранить трек" })).toBeNull();
    },
  );

  it.each([
    [401, "unauthorized"],
    [404, "not_found"],
  ])(
    "does not offer the manual form when the delivery request fails with %i",
    async (status, error) => {
      renderCard({ "GET /seller/orders/42/delivery": { status, body: { error } } });
      const section = screen.getByRole("region", { name: "Доставка" });
      if (status === 401) {
        expect(
          await within(section).findByRole("heading", { name: "Сессия истекла" }),
        ).toBeInTheDocument();
      } else {
        expect(await within(section).findByText("Заказ не найден.")).toBeInTheDocument();
      }
      expect(within(section).queryByRole("button", { name: "Сохранить трек" })).toBeNull();
    },
  );

  it("validates carrier and track on the client before sending", async () => {
    const fetchMock = renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await within(section).findByText("Ожидает отправки");

    await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));
    const carrierInput = within(section).getByLabelText("Перевозчик");
    const trackInput = within(section).getByLabelText("Трек");
    expect(carrierInput).toHaveFocus();
    expect(within(section).getByRole("alert")).toHaveTextContent("Проверьте выделенные поля.");
    expect(within(section).getByText("Укажите перевозчика.")).toBeInTheDocument();
    expect(within(section).getByText("Укажите трек.")).toBeInTheDocument();
    expect(carrierInput).toHaveAttribute("aria-invalid", "true");
    expect(carrierInput.getAttribute("aria-describedby")).toBe(
      within(section).getByText("Укажите перевозчика.").id,
    );
    expect(trackInput).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);

    await browser.type(carrierInput, "СДЭК");
    await browser.tab();
    expect(trackInput).toHaveFocus();
    await browser.type(trackInput, "AB C");
    await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));
    expect(
      await within(section).findByText("Только латинские буквы, цифры и дефис."),
    ).toBeInTheDocument();
    expect(trackInput).toHaveFocus();
    expect(within(section).getByRole("alert")).toHaveTextContent("Проверьте выделенные поля.");
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  });

  it.each([
    ["a conflict", 409, "delivery_already_exists", /Отправление уже создано/, false, 2],
    ["a provider error", 502, "delivery_provider_error", /СДЭК временно недоступен/, true, 1],
    ["a missing order", 404, "not_found", "Заказ не найден.", false, 1],
    ["an expired session", 401, "unauthorized", /Сессия истекла/, false, 1],
  ] as Array<[string, number, string, string | RegExp, boolean, number]>)(
    "handles %s when saving the manual track",
    async (_, status, code, text, form, gets) => {
      let attempts = 0;
      let saved = false;
      let getCount = 0;
      renderCard({
        "GET /seller/orders/42/delivery": () => {
          getCount += 1;
          return {
            body: { delivery: saved ? manual : quoted, events: saved ? [manualEvent] : [] },
          };
        },
        "PATCH /seller/orders/42/delivery": () => {
          attempts += 1;
          if (attempts > 1) {
            saved = true;
            return { body: { delivery: manual } };
          }
          return { status, body: { error: code } };
        },
      });
      const section = screen.getByRole("region", { name: "Доставка" });
      await within(section).findByText("Ожидает отправки");
      const browser = await fillManualTrack(section);
      await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));

      if (status === 401) {
        expect(
          await within(section).findByRole("heading", { name: "Сессия истекла" }),
        ).toBeInTheDocument();
      } else {
        expect(await within(section).findByText(text)).toBeInTheDocument();
      }
      const saveButton = within(section).queryByRole("button", { name: "Сохранить трек" });
      expect(saveButton === null).toBe(!form);
      if (form) {
        expect(saveButton).toBeEnabled();
        await browser.click(saveButton as HTMLElement);
        expect(await within(section).findByText("Ручной трек сохранён.")).toBeInTheDocument();
        expect(attempts).toBe(2);
        expect(getCount).toBe(2);
        return;
      }
      expect(getCount).toBe(gets);
    },
  );

  it("retries a failed delivery request without losing the snapshot", async () => {
    let gets = 0;
    renderCard({
      "GET /seller/orders/42/delivery": () => {
        gets += 1;
        if (gets === 1) {
          return { status: 502, body: { error: "delivery_provider_error" } };
        }
        return { body: { delivery: quoted, events: [] } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(
      await within(section).findByText(/СДЭК временно недоступен\. Повторите попытку позже/),
    ).toBeInTheDocument();
    expect(within(section).getByText("Иван Тестов")).toBeInTheDocument();

    await browser.click(within(section).getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(gets).toBe(2));
    await waitFor(() => expect(within(section).queryByText(/СДЭК временно недоступен/)).toBeNull());
  });

  it("retries a delivery request after a network error", async () => {
    let gets = 0;
    renderCard({
      "GET /seller/orders/42/delivery": () => {
        gets += 1;
        if (gets === 1) {
          throw new TypeError("Failed to fetch");
        }
        return { body: { delivery: quoted, events: [] } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(await within(section).findByText("Не удалось загрузить доставку.")).toBeInTheDocument();
    expect(within(section).getByText("Иван Тестов")).toBeInTheDocument();

    await browser.click(within(section).getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(gets).toBe(2));
    await waitFor(() =>
      expect(within(section).queryByText("Не удалось загрузить доставку.")).toBeNull(),
    );
  });

  it("retries tariffs after a transient provider error", async () => {
    let attempts = 0;
    renderCard({
      "GET /seller/orders/42/delivery": { body: { delivery: quoted, events: [] } },
      "GET /seller/orders/42/delivery/tariffs": () => {
        attempts += 1;
        if (attempts === 1) {
          return { status: 502, body: { error: "delivery_provider_error" } };
        }
        return { body: tariffs };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка" });
    await browser.click(await within(section).findByRole("button", { name: "Рассчитать тарифы" }));
    expect(
      await within(section).findByText(/СДЭК временно недоступен\. Повторите попытку позже/),
    ).toBeInTheDocument();

    await browser.click(within(section).getByRole("button", { name: "Рассчитать тарифы" }));
    expect(await within(section).findByText(/Оплаченный тариф/)).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it("does not send a manual track twice while the request is pending", async () => {
    let resolvePatch = () => {};
    let patches = 0;
    let saved = false;
    renderCard({
      "GET /seller/orders/42/delivery": () => ({
        body: { delivery: saved ? manual : quoted, events: saved ? [manualEvent] : [] },
      }),
      "PATCH /seller/orders/42/delivery": () => {
        patches += 1;
        return new Promise((resolve) => {
          resolvePatch = () => {
            saved = true;
            resolve({ body: { delivery: manual } });
          };
        });
      },
    });
    const section = screen.getByRole("region", { name: "Доставка" });
    await within(section).findByText("Ожидает отправки");
    const browser = await fillManualTrack(section);
    await browser.click(within(section).getByRole("button", { name: "Сохранить трек" }));

    const pending = within(section).getByRole("button", { name: "Сохраняем…" });
    expect(pending).toBeDisabled();
    await browser.click(pending);
    expect(patches).toBe(1);

    resolvePatch();
    expect(await within(section).findByText("Ручной трек сохранён.")).toBeInTheDocument();
    expect(patches).toBe(1);
  });

  it("wraps long manual track values and never exposes raw provider data", async () => {
    const longCarrier = "П".repeat(80);
    const longTrack = "A".repeat(64);
    const longManual: DeliverySnapshot = {
      ...manual,
      carrier: longCarrier,
      trackNumber: longTrack,
    };
    renderCard(
      { "GET /seller/orders/42/delivery": { body: { delivery: longManual, events: [] } } },
      { delivery: longManual },
    );
    const section = screen.getByRole("region", { name: "Доставка" });
    const track = await within(section).findByText(`${longCarrier} · ${longTrack}`);
    expect(track.closest("dd")).toHaveClass("break-words");
    for (const raw of ["manual", "MANUAL", "cdek", "payload", "hash"]) {
      expect(within(section).queryByText(new RegExp(raw))).toBeNull();
    }
  });

  it.each(["created", "in_transit"] as const)(
    "polls a %s delivery every 15 seconds, stops when delivered and cleans up",
    async (status) => {
      vi.useFakeTimers();
      try {
        let gets = 0;
        let live = true;
        const { unmount } = setupCard({
          "GET /seller/orders/42/delivery": () => {
            gets += 1;
            return {
              body: { delivery: { ...created, status: live ? status : "delivered" }, events: [] },
            };
          },
        });
        await advance(0);
        expect(gets).toBe(1);
        await advance(14_000);
        expect(gets).toBe(1);
        await advance(1_000);
        expect(gets).toBe(2);

        live = false;
        await advance(15_000);
        expect(gets).toBe(3);
        await advance(30_000);
        expect(gets).toBe(3);

        unmount();
        await advance(30_000);
        expect(gets).toBe(3);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it.each([
    [401, "unauthorized"],
    [404, "not_found"],
  ] as Array<[number, string]>)(
    "stops polling when the delivery request fails with %i",
    async (status, error) => {
      vi.useFakeTimers();
      try {
        let gets = 0;
        setupCard({
          "GET /seller/orders/42/delivery": () => {
            gets += 1;
            if (gets === 1) {
              return { body: { delivery: created, events: [] } };
            }
            return { status, body: { error } };
          },
        });
        await advance(0);
        expect(gets).toBe(1);
        await advance(15_000);
        expect(gets).toBe(2);
        await advance(30_000);
        expect(gets).toBe(2);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("ships a paid manual order with the saved track", async () => {
    let postBody: unknown;
    renderCard(
      {
        "GET /seller/orders/42/delivery": { body: { delivery: manual, events: [] } },
        "POST /seller/orders/42/ship": ({ body }) => {
          postBody = body;
          return { body: { order: shippedOrder } };
        },
      },
      { delivery: manual },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Отправка" });
    expect(within(section).getByLabelText("Трек")).toHaveValue("RA123456789RU");
    await browser.click(within(section).getByRole("button", { name: "Отметить отправленным" }));
    await waitFor(() => expect(postBody).toEqual({ trackNumber: "RA123456789RU" }));
    expect(await screen.findByText("Заказ отмечен отправленным.")).toBeInTheDocument();
  });

  it("shows disabled manual ship without a saved track and describes why", async () => {
    const noTrack = { ...manual, trackNumber: null };
    renderCard(
      { "GET /seller/orders/42/delivery": { body: { delivery: noTrack, events: [] } } },
      { delivery: noTrack },
    );
    const section = await screen.findByRole("region", { name: "Отправка" });
    const button = within(section).getByRole("button", { name: "Отметить отправленным" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    const hint = "Введите трек: без него отметить заказ отправленным нельзя.";
    expect(within(section).getByText(hint)).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(hint);
  });

  it("disables ship after clearing the manual track and describes why", async () => {
    renderCard(
      { "GET /seller/orders/42/delivery": { body: { delivery: manual, events: [] } } },
      { delivery: manual },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Отправка" });
    const input = within(section).getByLabelText("Трек");
    await browser.clear(input);
    const button = within(section).getByRole("button", { name: "Отметить отправленным" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    const hint = "Введите трек: без него отметить заказ отправленным нельзя.";
    expect(within(section).getByText(hint)).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(hint);
  });

  it("disables CDEK ship before the carrier handoff", async () => {
    renderCard(
      { "GET /seller/orders/42/delivery": { body: { delivery: created, events: [] } } },
      { delivery: created },
    );
    const section = await screen.findByRole("region", { name: "Отправка" });
    const button = within(section).getByRole("button", { name: "Отметить отправленным" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-describedby");
    expect(
      within(section).getByText(
        "Заказ ещё не передан в СДЭК. Отметить отправленным можно после того, как СДЭК примет заказ.",
      ),
    ).toBeInTheDocument();
    expect(within(section).queryByLabelText("Трек")).not.toBeInTheDocument();
  });

  it("keeps blocked CDEK ship keyboard-focusable and ignores Enter", async () => {
    const fetchMock = renderCard(
      { "GET /seller/orders/42/delivery": { body: { delivery: created, events: [] } } },
      { delivery: created },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Отправка" });
    const button = within(section).getByRole("button", { name: "Отметить отправленным" });
    button.focus();
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleDescription(
      "Заказ ещё не передан в СДЭК. Отметить отправленным можно после того, как СДЭК примет заказ.",
    );
    await browser.keyboard("{Enter}");
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/ship"))).toHaveLength(0);
  });

  it.each(["canceled", "failed"] as const)("hides manual ship for %s", async (status) => {
    const delivery = { ...manual, status };
    renderCard(
      {
        "GET /seller/orders/42/delivery": { body: { delivery, events: [] } },
      },
      { delivery },
    );
    await screen.findByRole("region", { name: "Доставка" });
    expect(screen.queryByRole("region", { name: "Отправка" })).not.toBeInTheDocument();
  });

  it.each(["quoted", "canceled", "failed"] as const)("hides CDEK ship for %s", async (status) => {
    const delivery = { ...created, status };
    renderCard(
      {
        "GET /seller/orders/42/delivery": { body: { delivery, events: [] } },
      },
      { delivery },
    );
    await screen.findByRole("region", { name: "Доставка" });
    expect(screen.queryByRole("region", { name: "Отправка" })).not.toBeInTheDocument();
  });

  it.each(["in_transit", "delivered"] as const)(
    "ships CDEK without a body after %s",
    async (status) => {
      const cdekDelivery = { ...created, status };
      let postBody: unknown;
      renderCard(
        {
          "GET /seller/orders/42/delivery": { body: { delivery: cdekDelivery, events: [] } },
          "POST /seller/orders/42/ship": ({ body }) => {
            postBody = body;
            return { body: { order: { ...shippedOrder, delivery: cdekDelivery } } };
          },
        },
        { delivery: cdekDelivery },
      );
      const browser = userEvent.setup();
      const section = await screen.findByRole("region", { name: "Отправка" });
      await browser.click(within(section).getByRole("button", { name: "Отметить отправленным" }));
      await waitFor(() => expect(postBody).toBeUndefined());
    },
  );

  it.each(["shipped", "delivered"] as const)(
    "does not show the not-paid hint on %s",
    async (status) => {
      renderCard(
        { "GET /seller/orders/42/events": { body: { events: [] } } },
        { orderStatus: status, delivery: { ...manual, status: "seller_reported" } },
      );
      const section = await screen.findByRole("region", { name: "Доставка" });
      expect(
        within(section).queryByText("Доставка доступна после оплаты."),
      ).not.toBeInTheDocument();
    },
  );

  it.each([
    [401, "Сессия истекла"],
    [404, "Заказ не найден."],
  ] as const)("shows a %i ship error", async (status, message) => {
    renderCard(
      {
        "GET /seller/orders/42/delivery": { body: { delivery: manual, events: [] } },
        "POST /seller/orders/42/ship": { status, body: { error: "request_failed" } },
      },
      { delivery: manual },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Отправка" });
    await browser.click(within(section).getByRole("button", { name: "Отметить отправленным" }));
    if (status === 401) {
      expect(await screen.findByRole("heading", { name: "Сессия истекла" })).toBeInTheDocument();
    } else {
      expect(await within(section).findByText(message)).toBeInTheDocument();
    }
  });

  it.each([
    ["track_mismatch", 400, "Трек не совпадает с сохранённым. Укажите номер из доставки."],
    ["shipment_required", 409, "Сохраните трек или дождитесь, пока СДЭК примет заказ."],
    ["delivery_not_in_transit", 409, "СДЭК ещё не принял заказ. Передайте его и повторите позже."],
    ["order_not_paid", 409, "Заказ ещё не оплачен. Отметить его отправленным можно после оплаты."],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите."],
  ] as const)("maps a %s ship error", async (code, status, message) => {
    let deliveryReads = 0;
    renderCard({
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return { body: { delivery: manual, events: [] } };
      },
      "POST /seller/orders/42/ship": { status, body: { error: code } },
    });
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Отправка" });
    await browser.click(within(section).getByRole("button", { name: "Отметить отправленным" }));
    expect(await within(section).findByText(message)).toBeInTheDocument();
    if (code === "track_mismatch") {
      expect(deliveryReads).toBe(1);
    } else {
      await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    }
  });
  it.each(["quoted", "delivered", "manual", "canceled", "failed"] as const)(
    "does not poll a %s delivery",
    async (status) => {
      vi.useFakeTimers();
      try {
        let gets = 0;
        setupCard({
          "GET /seller/orders/42/delivery": () => {
            gets += 1;
            return { body: { delivery: { ...quoted, status }, events: [] } };
          },
        });
        await advance(0);
        expect(gets).toBe(1);
        await advance(30_000);
        expect(gets).toBe(1);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("keeps a delivered seller order read-only", () => {
    const fetchMock = renderCard(
      {},
      { orderStatus: "delivered", delivery: { ...manual, status: "delivered" } },
    );
    const section = screen.getByRole("region", { name: "Доставка" });
    expect(within(section).getByText("Доставлено")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Отправка" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Сохранить трек" })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows seller history loading until events resolve", async () => {
    let resolveEvents!: (value: { body: { events: [] } }) => void;
    const eventsPromise = new Promise<{ body: { events: [] } }>((resolve) => {
      resolveEvents = resolve;
    });
    renderCard(
      { "GET /seller/orders/42/events": () => eventsPromise },
      { orderStatus: "shipped", delivery: { ...manual, status: "seller_reported" } },
    );

    const history = screen.getByRole("region", { name: "История заказа" });
    const loading = await within(history).findByText("Загружаем историю заказа…");
    expect(loading.tagName).toBe("OUTPUT");
    expect(loading).toHaveAttribute("aria-live", "polite");
    await act(async () => {
      resolveEvents({ body: { events: [] } });
    });
    expect(
      await within(history).findByText("История появится после отправки заказа."),
    ).toBeInTheDocument();
  });

  it("shows a 429 seller history hint and retries", async () => {
    let eventsReads = 0;
    renderCard(
      {
        "GET /seller/orders/42/events": () => {
          eventsReads += 1;
          return eventsReads === 1
            ? { status: 429, body: { error: "rate_limited" } }
            : {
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
              };
        },
      },
      { orderStatus: "shipped", delivery: { ...manual, status: "seller_reported" } },
    );
    const browser = userEvent.setup();
    const history = screen.getByRole("region", { name: "История заказа" });

    expect(
      await within(history).findByText(
        "История временно недоступна. Подождите минуту и повторите.",
      ),
    ).toBeInTheDocument();
    await browser.click(within(history).getByRole("button", { name: "Повторить" }));
    expect(await within(history).findByText("Оплачен → Отправлен")).toBeInTheDocument();
    expect(eventsReads).toBe(2);
  });

  it("shows a generic seller history error and retries", async () => {
    let eventsReads = 0;
    renderCard(
      {
        "GET /seller/orders/42/events": () => {
          eventsReads += 1;
          return eventsReads === 1
            ? { status: 500, body: { error: "internal_error" } }
            : { body: { events: [] } };
        },
      },
      { orderStatus: "shipped", delivery: { ...manual, status: "seller_reported" } },
    );
    const browser = userEvent.setup();
    const history = screen.getByRole("region", { name: "История заказа" });

    expect(
      await within(history).findByText("История заказа не загрузилась. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    await browser.click(within(history).getByRole("button", { name: "Повторить" }));
    expect(
      await within(history).findByText("История появится после отправки заказа."),
    ).toBeInTheDocument();
    expect(eventsReads).toBe(2);
  });

  it("shows session expiry for a 401 seller history read", async () => {
    renderCard(
      { "GET /seller/orders/42/events": { status: 401, body: { error: "unauthorized" } } },
      { orderStatus: "shipped", delivery: { ...manual, status: "seller_reported" } },
    );
    const history = screen.getByRole("region", { name: "История заказа" });

    expect(
      await within(history).findByRole("heading", { name: "Сессия истекла" }),
    ).toBeInTheDocument();
    expect(within(history).getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(within(history).queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  });
});

describe("AdminDeliveryCard seller CDEK deliver", () => {
  const enableDeliver = () => vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
  const eventsRoute = { "GET /seller/orders/42/events": { body: { events: [] } } };

  it("hides the deliver action and sends no deliver requests while the flag is off", async () => {
    const fetchMock = renderCard(eventsRoute, {
      orderStatus: "shipped",
      delivery: deliveredCdek,
    });
    const section = await screen.findByRole("region", { name: "Доставка" });
    expect(within(section).queryByText("Завершение доставки")).not.toBeInTheDocument();
    expect(
      within(section).queryByRole("button", { name: "Отметить доставленным" }),
    ).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/deliver"))).toBe(false);
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/delivery"))).toBe(false);
  });

  it.each(["created", "in_transit"] as const)(
    "disables CDEK deliver while the delivery is %s and describes why",
    async (status) => {
      enableDeliver();
      const waiting = { ...created, status };
      const fetchMock = renderCard(
        {
          ...eventsRoute,
          "GET /seller/orders/42/delivery": { body: { delivery: waiting, events: [] } },
        },
        { orderStatus: "shipped", delivery: waiting },
      );
      const browser = userEvent.setup();
      const section = await screen.findByRole("region", { name: "Завершение доставки" });
      const button = within(section).getByRole("button", { name: "Отметить доставленным" });
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute("aria-disabled", "true");
      const hint = "СДЭК ещё не сообщил о доставке.";
      expect(within(section).getByText(hint)).toBeInTheDocument();
      expect(button).toHaveAccessibleDescription(hint);
      await browser.click(button);
      expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/deliver"))).toBe(false);
    },
  );

  it.each([
    ["Enter", "{Enter}"],
    ["Space", " "],
  ] as const)("keeps blocked CDEK deliver keyboard-focusable and ignores %s", async (_, key) => {
    enableDeliver();
    const inTransit = { ...created, status: "in_transit" as const };
    const fetchMock = renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": { body: { delivery: inTransit, events: [] } },
      },
      { orderStatus: "shipped", delivery: inTransit },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    button.focus();
    expect(button).toHaveFocus();
    await browser.keyboard(key);
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/deliver"))).toBe(false);
  });

  it.each([
    ["Enter", "{Enter}"],
    ["Space", " "],
  ] as const)("delivers CDEK with the keyboard via %s", async (_, key) => {
    enableDeliver();
    let posts = 0;
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": { body: { delivery: deliveredCdek, events: [] } },
        "POST /seller/orders/42/deliver": () => {
          posts += 1;
          return {
            body: {
              order: {
                ...orderBase,
                status: "delivered",
                deliveredAt: createdAt,
                delivery: deliveredCdek,
              },
            },
          };
        },
      },
      { orderStatus: "shipped", delivery: deliveredCdek },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    button.focus();
    expect(button).toHaveFocus();
    await browser.keyboard(key);
    await waitFor(() => expect(posts).toBe(1));
  });

  it("shows an expired session for a deliver 401 and hides the action", async () => {
    enableDeliver();
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": { body: { delivery: deliveredCdek, events: [] } },
        "POST /seller/orders/42/deliver": { status: 401, body: { error: "unauthorized" } },
      },
      { orderStatus: "shipped", delivery: deliveredCdek },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    expect(await screen.findByRole("heading", { name: "Сессия истекла" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
  });

  it("delivers a CDEK order without a body, refetches and becomes read-only", async () => {
    enableDeliver();
    let deliveryReads = 0;
    let eventReads = 0;
    let postBody: unknown;
    renderCard(
      {
        "GET /seller/orders/42/delivery": () => {
          deliveryReads += 1;
          return { body: { delivery: deliveredCdek, events: [] } };
        },
        "GET /seller/orders/42/events": () => {
          eventReads += 1;
          return { body: { events: [] } };
        },
        "POST /seller/orders/42/deliver": ({ body }) => {
          postBody = body;
          return {
            body: { order: { ...orderBase, status: "delivered", deliveredAt: createdAt } },
          };
        },
      },
      { orderStatus: "shipped", delivery: deliveredCdek },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute("aria-disabled", "true");
    await browser.click(button);

    await waitFor(() => expect(postBody).toBeUndefined());
    const notice = await screen.findByText("Заказ отмечен доставленным.");
    await waitFor(() => expect(notice).toHaveFocus());
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
    expect(screen.getByText("Доставлено")).toBeInTheDocument();
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
  });

  it("blocks a second deliver request while the first is pending", async () => {
    enableDeliver();
    let resolvePost!: (value: { body: { order: OrderSummary } }) => void;
    let posts = 0;
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": { body: { delivery: deliveredCdek, events: [] } },
        "POST /seller/orders/42/deliver": () => {
          posts += 1;
          return new Promise((resolve) => {
            resolvePost = resolve;
          });
        },
      },
      { orderStatus: "shipped", delivery: deliveredCdek },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));
    const pending = within(section).getByRole("button", { name: "Отмечаем…" });
    expect(pending).toBeDisabled();
    await browser.click(pending);
    expect(posts).toBe(1);
    resolvePost({
      body: { order: { ...orderBase, status: "delivered", deliveredAt: createdAt } },
    });
    expect(await screen.findByText("Заказ отмечен доставленным.")).toBeInTheDocument();
  });

  it.each([
    [
      "delivery_not_delivered",
      409,
      "СДЭК ещё не сообщил о доставке. Повторите, когда статус обновится.",
      "in_transit",
    ],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите.", "delivered"],
  ] as const)(
    "maps a %s deliver error and refetches without losing the snapshot",
    async (code, status, message, afterStatus) => {
      enableDeliver();
      let deliveryReads = 0;
      let eventReads = 0;
      renderCard(
        {
          "GET /seller/orders/42/delivery": () => {
            deliveryReads += 1;
            return {
              body: {
                delivery: deliveryReads === 1 ? deliveredCdek : { ...created, status: afterStatus },
                events: [],
              },
            };
          },
          "GET /seller/orders/42/events": () => {
            eventReads += 1;
            return { body: { events: [] } };
          },
          "POST /seller/orders/42/deliver": { status, body: { error: code } },
        },
        { orderStatus: "shipped", delivery: deliveredCdek },
      );
      const browser = userEvent.setup();
      const section = await screen.findByRole("region", { name: "Завершение доставки" });
      await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

      expect(await within(section).findByText(message)).toBeInTheDocument();
      expect(screen.getByText("Иван Тестов")).toBeInTheDocument();
      await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
      await waitFor(() => expect(eventReads).toBeGreaterThan(1));
      const button = within(section).getByRole("button", { name: "Отметить доставленным" });
      if (code === "rate_limited") {
        expect(button).not.toBeDisabled();
      } else {
        expect(button).toHaveAttribute("aria-disabled", "true");
      }
    },
  );
});

describe("AdminDeliveryCard seller manual deliver", () => {
  const enableDeliver = () => vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
  const manualSellerReported: DeliverySnapshot = { ...manual, status: "seller_reported" };
  const manualDelivered: DeliverySnapshot = { ...manualSellerReported, status: "delivered" };
  const eventsRoute = { "GET /seller/orders/42/events": { body: { events: [] } } };
  const deliveredOrder: OrderSummary = {
    ...orderBase,
    status: "delivered",
    deliveredAt: createdAt,
    delivery: manualDelivered,
  };
  const ackLabel =
    "Подтверждаю: данные о заказе и доставке верны; срок отправки, указанный в условиях продавца, соблюдён; с памяткой о возврате ознакомлен; персональные данные получателя использую только для выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.";
  const trackSha = "2aafad1dda8666b0ebe09b289807f8ccdab63efd3ede7ae641cd386d887bc75b";

  it("pins the seller acknowledgment wording length and SHA-256 to the policy pair", async () => {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ackLabel));
    const hash = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    expect(ackLabel).toHaveLength(252);
    expect(hash).toBe(SELLER_ACK_POLICY.hash);
  });

  it("hides manual deliver actions and sends no deliver requests while the flag is off", async () => {
    const fetchMock = renderCard(eventsRoute, {
      orderStatus: "shipped",
      delivery: manualSellerReported,
    });
    const section = await screen.findByRole("region", { name: "Доставка" });
    expect(within(section).queryByText("Завершение доставки")).not.toBeInTheDocument();
    expect(within(section).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/delivery"))).toBe(false);
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/deliver"))).toBe(false);
  });

  it("shows read-only track evidence and keeps submit disabled until the seller acknowledges", async () => {
    enableDeliver();
    const fetchMock = renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": { body: { delivery: manualSellerReported, events: [] } },
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });

    const evidence = within(section).getByRole("group", { name: "Доказательство доставки" });
    const track = within(evidence).getByLabelText("Трек");
    expect(track).toHaveValue("RA123456789RU");
    expect(track).toHaveAttribute("readonly");
    expect(track).toHaveAccessibleDescription(
      "Трек из доставки. Он сохранится как доказательство, изменить его нельзя.",
    );

    const ack = within(section).getByRole("checkbox", { name: ackLabel });
    expect(ack).not.toBeChecked();
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(button).toBeDisabled();
    expect(
      within(section).getByRole("group", { name: "Подтверждение продавца" }),
    ).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(
      "Без подтверждения отметить заказ доставленным нельзя.",
    );
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);

    await browser.click(ack);
    expect(ack).toBeChecked();
    expect(button).not.toBeDisabled();
    expect(within(section).getByText("Заказ можно отметить доставленным.")).toBeInTheDocument();
  });

  it("posts track evidence and the seller acknowledgment, then refetches and becomes read-only", async () => {
    enableDeliver();
    let deliveryReads = 0;
    let eventReads = 0;
    let postBody: unknown;
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": () => {
          deliveryReads += 1;
          return {
            body: {
              delivery: deliveryReads === 1 ? manualSellerReported : manualDelivered,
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
          return { body: { order: deliveredOrder } };
        },
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    await waitFor(() =>
      expect(postBody).toEqual({
        evidenceType: "track",
        evidenceRef: "RA123456789RU",
        evidenceSha256: trackSha,
        sellerAcknowledged: true,
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
      }),
    );
    const notice = await screen.findByText("Заказ отмечен доставленным.");
    await waitFor(() => expect(notice).toHaveFocus());
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).not.toBeInTheDocument();
    expect(screen.getByText("Доставлено")).toBeInTheDocument();
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
  });

  it("explains that the buyer has not acknowledged and does not show a false success", async () => {
    enableDeliver();
    let deliveryReads = 0;
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": () => {
          deliveryReads += 1;
          return { body: { delivery: manualSellerReported, events: [] } };
        },
        "POST /seller/orders/42/deliver": {
          status: 409,
          body: { error: "acknowledgment_required" },
        },
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    expect(
      await within(section).findByText(
        "Не хватает подтверждения условий доставки. Покупатель должен подтвердить их в своём заказе.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Заказ отмечен доставленным.")).not.toBeInTheDocument();
    expect(screen.getByText(/Продавец сообщил/)).toBeInTheDocument();
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    expect(within(section).getByRole("button", { name: "Отметить доставленным" })).toBeEnabled();
  });

  it.each([
    [
      "manual_evidence_invalid",
      400,
      "Доказательство доставки не принято. Обновите страницу и повторите.",
      false,
    ],
    [
      "manual_evidence_required",
      409,
      "Не хватает доказательства доставки. Обновите страницу и повторите.",
      true,
    ],
    [
      "manual_delivery_disabled",
      409,
      "Подтверждение доставки продавцом сейчас недоступно. Заказ останется отправленным.",
      true,
    ],
    [
      "order_not_shipped",
      409,
      "Заказ ещё не отправлен. Отметить его доставленным можно после отправки.",
      true,
    ],
    ["shipment_required", 409, "Данные доставки изменились. Обновите страницу.", true],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите.", true],
  ] as const)("maps a %s manual deliver error", async (code, status, message, refetches) => {
    enableDeliver();
    let deliveryReads = 0;
    renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": () => {
          deliveryReads += 1;
          return { body: { delivery: manualSellerReported, events: [] } };
        },
        "POST /seller/orders/42/deliver": { status, body: { error: code } },
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    expect(await within(section).findByText(message)).toBeInTheDocument();
    expect(screen.queryByText("Заказ отмечен доставленным.")).not.toBeInTheDocument();
    expect(screen.getByText(/Продавец сообщил/)).toBeInTheDocument();
    if (refetches) {
      await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    } else {
      expect(deliveryReads).toBe(1);
    }
  });
});

describe("AdminDeliveryCard seller manual deliver files", () => {
  const enableDeliver = () => vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
  const enableFiles = () => vi.stubEnv("VITE_MANUAL_EVIDENCE_FILES_ENABLED", "true");
  const manualSellerReported: DeliverySnapshot = { ...manual, status: "seller_reported" };
  const manualDelivered: DeliverySnapshot = { ...manualSellerReported, status: "delivered" };
  const eventsRoute = { "GET /seller/orders/42/events": { body: { events: [] } } };
  const deliveredOrder: OrderSummary = {
    ...orderBase,
    status: "delivered",
    deliveredAt: createdAt,
    delivery: manualDelivered,
  };
  const ackLabel =
    "Подтверждаю: данные о заказе и доставке верны; срок отправки, указанный в условиях продавца, соблюдён; с памяткой о возврате ознакомлен; персональные данные получателя использую только для выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.";
  const trackSha = "2aafad1dda8666b0ebe09b289807f8ccdab63efd3ede7ae641cd386d887bc75b";
  const storageKey = "manual-evidence/42/evidence-1";
  const uploadUrl = "https://s3.example/manual-evidence/42/evidence-1";
  const uploadRoute = "POST /seller/orders/42/manual-evidence/upload-url";
  const putRoute = "PUT /manual-evidence/42/evidence-1";
  const receiptSha = "9e85aa95f04db5f108534e48b63e75e8045a7ecab59988405e70a9260300a0d6";
  const photoSha = "2a6927613ddc903379f3e02145f22074ccf048c7753cfa1ed8ee26c746682997";
  const receiptFile = () => new File(["receipt bytes"], "receipt.png", { type: "image/png" });
  const photoFile = () => new File(["photo bytes"], "photo.jpg", { type: "image/jpeg" });
  const uploadBody = { storageKey, uploadUrl, expiresAt: "2026-12-01T10:10:00.000Z" };
  const fileDeliverBody = (evidenceType: "receipt" | "photo", sha: string) => ({
    evidenceType,
    evidenceRef: storageKey,
    evidenceSha256: sha,
    sellerAcknowledged: true,
    termsVersion: SELLER_ACK_POLICY.version,
    termsHash: SELLER_ACK_POLICY.hash,
  });

  async function renderFiles(routes: MockRoutes = {}) {
    enableDeliver();
    enableFiles();
    const fetchMock = renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": {
          body: { delivery: manualSellerReported, events: [] },
        },
        ...routes,
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    return { fetchMock, section };
  }

  function chooseType(
    browser: ReturnType<typeof userEvent.setup>,
    section: HTMLElement,
    name: string,
  ) {
    const group = within(section).getByRole("radiogroup", { name: "Тип доказательства" });
    return browser.click(within(group).getByRole("radio", { name }));
  }

  it.each([false, true])("keeps the track flow and sends no upload (files %s)", async (filesOn) => {
    enableDeliver();
    if (filesOn) enableFiles();
    let postBody: unknown;
    const fetchMock = renderCard(
      {
        ...eventsRoute,
        "GET /seller/orders/42/delivery": {
          body: { delivery: manualSellerReported, events: [] },
        },
        "POST /seller/orders/42/deliver": ({ body }) => {
          postBody = body;
          return { body: { order: deliveredOrder } };
        },
      },
      { orderStatus: "shipped", delivery: manualSellerReported },
    );
    const browser = userEvent.setup();
    const section = await screen.findByRole("region", { name: "Завершение доставки" });
    if (filesOn) {
      expect(
        within(section).getByRole("radiogroup", { name: "Тип доказательства" }),
      ).toBeInTheDocument();
    } else {
      expect(within(section).queryByRole("radiogroup")).toBeNull();
    }
    expect(within(section).queryByLabelText("Файл")).toBeNull();

    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));
    await waitFor(() =>
      expect(postBody).toEqual({
        evidenceType: "track",
        evidenceRef: "RA123456789RU",
        evidenceSha256: trackSha,
        sellerAcknowledged: true,
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
      }),
    );
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("upload-url"))).toBe(false);
  });

  it("renders no deliver section when only the files flag is on", async () => {
    enableFiles();
    const fetchMock = renderCard(eventsRoute, {
      orderStatus: "shipped",
      delivery: manualSellerReported,
    });
    await screen.findByRole("region", { name: "Доставка" });
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).toBeNull();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("upload-url"))).toBe(false);
  });

  it("shows the ack title and evidence types, selects with the keyboard and waits for file and ack", async () => {
    const { fetchMock, section } = await renderFiles();
    const browser = userEvent.setup();
    expect(
      within(section).getByRole("group", { name: "Подтверждение продавца" }),
    ).toBeInTheDocument();
    const group = within(section).getByRole("radiogroup", { name: "Тип доказательства" });
    expect(within(group).getAllByRole("radio")).toHaveLength(3);
    const receipt = within(group).getByRole("radio", { name: "Квитанция" });
    receipt.focus();
    expect(receipt).toHaveFocus();
    await browser.keyboard(" ");
    expect(receipt).toBeChecked();

    const input = within(section).getByLabelText("Файл");
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,application/pdf");
    expect(input).toHaveAccessibleDescription(
      "JPEG, PNG или PDF, до 10 МБ. Покупатель увидит доказательство в заказе.",
    );
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(button).toBeDisabled();
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    expect(button).toBeDisabled();
    expect(
      within(section).getByText("Приложите файл: без него отметить заказ доставленным нельзя."),
    ).toHaveAttribute("aria-live", "polite");
    await browser.upload(input, receiptFile());
    expect(button).toBeEnabled();
    expect(within(section).getByText("Заказ можно отметить доставленным.")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("upload-url"))).toBe(false);
  });

  it.each([
    ["text/html", "notes.html", undefined, "Нужен JPEG, PNG или PDF. Выберите другой файл."],
    ["image/png", "big.png", MANUAL_EVIDENCE_FILE_MAX_BYTES + 1, "Больше 10 МБ. Выберите другой."],
  ] as const)("rejects an invalid %s file before upload", async (type, name, size, message) => {
    const { fetchMock, section } = await renderFiles();
    const browser = userEvent.setup();
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await chooseType(browser, section, "Фото");
    const file = new File(["x"], name, { type });
    if (size !== undefined) {
      Object.defineProperty(file, "size", { value: size });
    }
    const input = within(section).getByLabelText("Файл");
    fireEvent.change(input, { target: { files: [file] } });

    expect(within(section).getByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain(within(section).getByText(message).id);
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(button).toBeDisabled();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("upload-url"))).toBe(false);

    fireEvent.change(input, { target: { files: [photoFile()] } });
    expect(within(section).queryByText(message)).toBeNull();
    expect(button).toBeEnabled();
  });

  it("uploads a receipt to the signed URL and delivers storageKey with sha256 of file bytes", async () => {
    let sentUpload: unknown;
    let sentDeliver: unknown;
    let deliveryReads = 0;
    let eventReads = 0;
    const { fetchMock, section } = await renderFiles({
      "GET /seller/orders/42/delivery": () => {
        deliveryReads += 1;
        return {
          body: {
            delivery: deliveryReads === 1 ? manualSellerReported : manualDelivered,
            events: [],
          },
        };
      },
      "GET /seller/orders/42/events": () => {
        eventReads += 1;
        return { body: { events: [] } };
      },
      [uploadRoute]: ({ body }) => {
        sentUpload = body;
        return { body: uploadBody };
      },
      [putRoute]: { status: 200 },
      "POST /seller/orders/42/deliver": ({ body }) => {
        sentDeliver = body;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    const receipt = receiptFile();
    await chooseType(browser, section, "Квитанция");
    await browser.upload(within(section).getByLabelText("Файл"), receipt);
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    await waitFor(() => expect(sentDeliver).toEqual(fileDeliverBody("receipt", receiptSha)));
    expect(sentUpload).toEqual({
      type: "receipt",
      contentType: "image/png",
      sizeBytes: receipt.size,
    });
    const put = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === uploadUrl && init?.method === "PUT",
    );
    if (!put) throw new Error("PUT was not called");
    const putHeaders = put[1]?.headers as Record<string, string> | undefined;
    expect(put[1]?.body).toBe(receipt);
    expect(putHeaders?.["Content-Type"]).toBe("image/png");
    expect(put[1]?.credentials).toBe("omit");

    const notice = await screen.findByText("Заказ отмечен доставленным.");
    await waitFor(() => expect(notice).toHaveFocus());
    expect(screen.queryByRole("region", { name: "Завершение доставки" })).toBeNull();
    expect(screen.getByText("Доставлено")).toBeInTheDocument();
    await waitFor(() => expect(deliveryReads).toBeGreaterThan(1));
    await waitFor(() => expect(eventReads).toBeGreaterThan(1));
    expect(document.body.textContent).not.toContain(storageKey);
    expect(document.body.textContent).not.toContain(receiptSha);
  });

  it("clears the chosen file when the evidence type changes and sends only the new file", async () => {
    let sentUploads: unknown[] = [];
    let sentDelivers: unknown[] = [];
    const { section } = await renderFiles({
      [uploadRoute]: ({ body }) => {
        sentUploads = [...sentUploads, body];
        return { body: uploadBody };
      },
      [putRoute]: { status: 200 },
      "POST /seller/orders/42/deliver": ({ body }) => {
        sentDelivers = [...sentDelivers, body];
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    await chooseType(browser, section, "Квитанция");
    await browser.upload(within(section).getByLabelText("Файл"), receiptFile());
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await chooseType(browser, section, "Фото");

    const input = within(section).getByLabelText("Файл");
    expect((input as HTMLInputElement).value).toBe("");
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(button).toBeDisabled();
    await browser.upload(input, photoFile());
    expect(button).toBeEnabled();
    await browser.click(button);

    await waitFor(() => expect(sentDelivers).toEqual([fileDeliverBody("photo", photoSha)]));
    expect(sentUploads).toEqual([
      { type: "photo", contentType: "image/jpeg", sizeBytes: photoFile().size },
    ]);
  });

  it.each([
    ["invalid_request", 400, "Загрузка не удалась. Попробуйте ещё раз."],
    [
      "manual_evidence_files_disabled",
      409,
      "Загрузка квитанции или фото недоступна. Выберите трек.",
    ],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите."],
  ] as const)(
    "maps an upload-url %s error and keeps the file for retry",
    async (code, status, message) => {
      let attempts = 0;
      let sentDeliver: unknown;
      const { section } = await renderFiles({
        [uploadRoute]: () => {
          attempts += 1;
          return attempts === 1 ? { status, body: { error: code } } : { body: uploadBody };
        },
        [putRoute]: { status: 200 },
        "POST /seller/orders/42/deliver": ({ body }) => {
          sentDeliver = body;
          return { body: { order: deliveredOrder } };
        },
      });
      const browser = userEvent.setup();
      await chooseType(browser, section, "Квитанция");
      await browser.upload(within(section).getByLabelText("Файл"), receiptFile());
      await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
      const button = within(section).getByRole("button", { name: "Отметить доставленным" });
      await browser.click(button);

      expect(await within(section).findByText(message)).toBeInTheDocument();
      expect(within(section).getByRole("checkbox", { name: ackLabel })).toBeChecked();
      expect(button).toBeEnabled();
      await browser.click(button);
      await waitFor(() => expect(sentDeliver).toEqual(fileDeliverBody("receipt", receiptSha)));
      expect(attempts).toBe(2);
    },
  );

  it.each([
    [400, "Загрузка не удалась. Попробуйте ещё раз."],
    [409, "Загрузка не удалась. Попробуйте ещё раз."],
    [429, "Слишком много попыток. Подождите минуту и повторите."],
  ] as const)("maps a %i signed-url upload error and keeps the file", async (status, message) => {
    let puts = 0;
    let sentDeliver: unknown;
    const { section } = await renderFiles({
      [uploadRoute]: { body: uploadBody },
      [putRoute]: () => {
        puts += 1;
        return puts === 1 ? { status } : { status: 200 };
      },
      "POST /seller/orders/42/deliver": ({ body }) => {
        sentDeliver = body;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    await chooseType(browser, section, "Фото");
    await browser.upload(within(section).getByLabelText("Файл"), photoFile());
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    const button = within(section).getByRole("button", { name: "Отметить доставленным" });
    await browser.click(button);

    expect(await within(section).findByText(message)).toBeInTheDocument();
    expect(button).toBeEnabled();
    await browser.click(button);
    await waitFor(() => expect(sentDeliver).toEqual(fileDeliverBody("photo", photoSha)));
    expect(puts).toBe(2);
  });

  it.each([
    [
      "manual_evidence_invalid",
      400,
      "Доказательство доставки не принято. Обновите страницу и повторите.",
    ],
    [
      "manual_evidence_files_disabled",
      409,
      "Загрузка квитанции или фото недоступна. Выберите трек.",
    ],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите."],
  ] as const)(
    "maps a %s file deliver error and keeps the file for retry",
    async (code, status, message) => {
      let attempts = 0;
      const { section } = await renderFiles({
        [uploadRoute]: { body: uploadBody },
        [putRoute]: { status: 200 },
        "POST /seller/orders/42/deliver": () => {
          attempts += 1;
          return attempts === 1
            ? { status, body: { error: code } }
            : { body: { order: deliveredOrder } };
        },
      });
      const browser = userEvent.setup();
      await chooseType(browser, section, "Фото");
      await browser.upload(within(section).getByLabelText("Файл"), photoFile());
      await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
      const button = within(section).getByRole("button", { name: "Отметить доставленным" });
      await browser.click(button);

      expect(await within(section).findByText(message)).toBeInTheDocument();
      expect(button).toBeEnabled();
      await browser.click(button);
      expect(await screen.findByText("Заказ отмечен доставленным.")).toBeInTheDocument();
      expect(attempts).toBe(2);
    },
  );

  it("shows upload progress and blocks a second submit while the file uploads", async () => {
    let uploads = 0;
    let resolveUpload!: (value: {
      body: { storageKey: string; uploadUrl: string; expiresAt: string };
    }) => void;
    let sentDeliver: unknown;
    const { section } = await renderFiles({
      [uploadRoute]: () => {
        uploads += 1;
        return new Promise((resolve) => {
          resolveUpload = resolve;
        });
      },
      [putRoute]: { status: 200 },
      "POST /seller/orders/42/deliver": ({ body }) => {
        sentDeliver = body;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    await chooseType(browser, section, "Квитанция");
    await browser.upload(within(section).getByLabelText("Файл"), receiptFile());
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    const pending = await within(section).findByRole("button", { name: "Загружаем файл…" });
    expect(pending).toBeDisabled();
    await browser.click(pending);
    expect(uploads).toBe(1);
    resolveUpload({ body: uploadBody });
    await waitFor(() => expect(sentDeliver).toEqual(fileDeliverBody("receipt", receiptSha)));
    expect(await screen.findByText("Заказ отмечен доставленным.")).toBeInTheDocument();
  });

  it("freezes evidence controls while pending and keeps the form consistent after an error", async () => {
    let uploads = 0;
    let resolveUpload!: (value: { body: typeof uploadBody }) => void;
    let sentDeliver: unknown;
    const { section } = await renderFiles({
      [uploadRoute]: () => {
        uploads += 1;
        if (uploads === 1) {
          return new Promise((resolve) => {
            resolveUpload = resolve;
          });
        }
        return { body: uploadBody };
      },
      [putRoute]: { status: 200 },
      "POST /seller/orders/42/deliver": ({ body }) => {
        sentDeliver = body;
        return { status: 409, body: { error: "manual_evidence_files_disabled" } };
      },
    });
    const browser = userEvent.setup();
    await chooseType(browser, section, "Квитанция");
    await browser.upload(within(section).getByLabelText("Файл"), receiptFile());
    await browser.click(within(section).getByRole("checkbox", { name: ackLabel }));
    await browser.click(within(section).getByRole("button", { name: "Отметить доставленным" }));

    const pending = await within(section).findByRole("button", { name: "Загружаем файл…" });
    expect(pending).toBeDisabled();
    expect(pending).toHaveAttribute("aria-busy", "true");
    expect(within(section).getByText("Загружаем файл…", { selector: "output" })).toHaveAttribute(
      "aria-live",
      "polite",
    );
    const receipt = within(section).getByRole("radio", { name: "Квитанция" });
    const photo = within(section).getByRole("radio", { name: "Фото" });
    const file = within(section).getByLabelText("Файл");
    const ack = within(section).getByRole("checkbox", { name: ackLabel });
    expect(photo).toBeDisabled();
    expect(file).toBeDisabled();
    expect(ack).toBeDisabled();

    fireEvent.click(photo);
    fireEvent.click(ack);
    expect(receipt).toBeChecked();
    expect(ack).toBeChecked();

    resolveUpload({ body: uploadBody });
    expect(
      await within(section).findByText("Загрузка квитанции или фото недоступна. Выберите трек."),
    ).toBeInTheDocument();
    await waitFor(() => expect(sentDeliver).toEqual(fileDeliverBody("receipt", receiptSha)));
    expect(receipt).toBeChecked();
    expect(ack).toBeChecked();
    const fileAfter = within(section).getByLabelText("Файл");
    expect(fileAfter).not.toBeDisabled();
    expect((fileAfter as HTMLInputElement).files?.[0]?.name).toBe("receipt.png");
    const retry = within(section).getByRole("button", { name: "Отметить доставленным" });
    expect(retry).toBeEnabled();
    expect(retry).not.toHaveAttribute("aria-busy", "true");
  });
});

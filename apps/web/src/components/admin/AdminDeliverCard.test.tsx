import type { DeliverySnapshot, OrderSummary } from "@localhand/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFetchMock, type MockRoutes } from "../../test/mock-api.js";
import { SELLER_ACK_HASH, SELLER_ACK_VERSION } from "../../lib/terms.js";
import { AdminDeliverCard } from "./AdminDeliverCard.js";

const createdAt = "2026-11-27T10:00:00.000Z";
const buyerPhone = ["+7", "999", "000", "00", "07"].join("");
const manualDelivery: DeliverySnapshot = {
  provider: "manual",
  status: "seller_reported",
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
  lastStatusCode: "SELLER_REPORTED",
  lastStatusAt: createdAt,
};
const cdekDelivery: DeliverySnapshot = {
  ...manualDelivery,
  provider: "cdek",
  status: "delivered",
  trackNumber: "1234567890",
};
const manualOrder: OrderSummary = {
  id: 42,
  shop: { slug: "demo-shop", name: "Демо-магазин" },
  status: "shipped",
  totalKopecks: 420_000,
  buyerPhone,
  comment: null,
  createdAt,
  shippedAt: createdAt,
  deliveredAt: null,
  delivery: manualDelivery,
  items: [{ productId: 1, name: "Куртка 90-х", priceKopecks: 420_000, quantity: 1 }],
};
const deliveredOrder: OrderSummary = {
  ...manualOrder,
  status: "delivered",
  deliveredAt: createdAt,
  delivery: { ...manualDelivery, status: "delivered" },
};

function setup(routes: MockRoutes = {}) {
  const fetchMock = installFetchMock(routes);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminDeliverCard order={manualOrder} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { fetchMock, client };
}

beforeEach(() => {
  vi.stubEnv("VITE_SELLER_DELIVER_ACTIONS_ENABLED", "true");
  vi.stubEnv("VITE_MANUAL_EVIDENCE_FILES_ENABLED", "false");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AdminDeliverCard", () => {
  it("hides all deliver actions when the flag is off", () => {
    vi.unstubAllEnvs();
    const { fetchMock } = setup();
    expect(
      screen.queryByRole("region", { name: "Подтверждение доставки" }),
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("waits until the manual order is shipped with a track", () => {
    installFetchMock({});
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AdminDeliverCard
            order={{
              ...manualOrder,
              delivery: { ...manualDelivery, status: "manual" },
            }}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    expect(within(section).getByText(/Доставку можно подтвердить/)).toBeInTheDocument();
    expect(
      within(section).queryByRole("button", { name: "Подтвердить доставку" }),
    ).not.toBeInTheDocument();
  });

  it("submits a manual track evidence with seller acknowledgment", async () => {
    let body: unknown;
    const { fetchMock } = setup({
      "POST /seller/orders/42/deliver": ({ body: requestBody }) => {
        body = requestBody;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    expect(within(section).queryByRole("radio", { name: "Квитанция" })).not.toBeInTheDocument();
    const trackInput = within(section).getByLabelText("Номер трека");
    expect(trackInput).toHaveValue("RA123456789RU");
    expect(trackInput).toHaveAttribute("readonly");
    const submit = within(section).getByRole("button", { name: "Подтвердить доставку" });
    expect(submit).toBeDisabled();
    const ack = within(section).getByLabelText(/Данные о доставке верны/);
    expect(ack).toBeRequired();
    await browser.click(ack);
    expect(submit).toBeEnabled();
    await browser.click(submit);

    await waitFor(() => expect(body).toBeDefined());
    expect(body).toMatchObject({
      evidenceType: "track",
      evidenceRef: "RA123456789RU",
      sellerAcknowledged: true,
      termsVersion: SELLER_ACK_VERSION,
      termsHash: SELLER_ACK_HASH,
    });
    expect(body).not.toHaveProperty("buyerTermsVersion");
    expect(body).not.toHaveProperty("buyerTermsHash");
    expect((body as { evidenceSha256: string }).evidenceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(await within(section).findByText("Доставка подтверждена.")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/seller/orders/42/deliver")),
    ).toHaveLength(1);
  });

  it("uploads a receipt when files are enabled and submits the storage key", async () => {
    vi.stubEnv("VITE_MANUAL_EVIDENCE_FILES_ENABLED", "true");
    let deliverBody: unknown;
    setup({
      "POST /seller/orders/42/manual-evidence/upload-url": {
        body: {
          storageKey: "manual-evidence/42/receipt.png",
          uploadUrl: "http://localhost/s3-upload",
          expiresAt: createdAt,
        },
      },
      "PUT /s3-upload": { status: 200 },
      "POST /seller/orders/42/deliver": ({ body }) => {
        deliverBody = body;
        return { body: { order: deliveredOrder } };
      },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    await browser.click(within(section).getByRole("radio", { name: "Квитанция" }));
    const file = new File(["receipt"], "receipt.png", { type: "image/png" });
    await browser.upload(within(section).getByLabelText("Файл"), file);
    await browser.click(within(section).getByLabelText(/Данные о доставке верны/));
    await browser.click(within(section).getByRole("button", { name: "Подтвердить доставку" }));

    await waitFor(() => expect(deliverBody).toBeDefined());
    expect(deliverBody).toMatchObject({
      evidenceType: "receipt",
      evidenceRef: "manual-evidence/42/receipt.png",
      sellerAcknowledged: true,
    });
    expect((deliverBody as { evidenceSha256: string }).evidenceSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects a file with an unsupported type without uploading", async () => {
    vi.stubEnv("VITE_MANUAL_EVIDENCE_FILES_ENABLED", "true");
    const { fetchMock } = setup();
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    await browser.click(within(section).getByRole("radio", { name: "Квитанция" }));
    fireEvent.change(within(section).getByLabelText("Файл"), {
      target: { files: [new File(["text"], "receipt.txt", { type: "text/plain" })] },
    });
    expect(within(section).getByText("Выберите JPEG, PNG или PDF.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("upload-url"))).toHaveLength(
      0,
    );
  });

  it("rejects a file larger than 10 MB", async () => {
    vi.stubEnv("VITE_MANUAL_EVIDENCE_FILES_ENABLED", "true");
    setup();
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    await browser.click(within(section).getByRole("radio", { name: "Квитанция" }));
    const large = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "receipt.png", {
      type: "image/png",
    });
    await browser.upload(within(section).getByLabelText("Файл"), large);
    expect(
      within(section).getByText("Файл больше 10 МБ. Выберите файл меньше."),
    ).toBeInTheDocument();
  });

  it("submits CDEK deliver after the carrier delivered", async () => {
    let body: unknown = "not-called";
    installFetchMock({
      "POST /seller/orders/42/deliver": ({ body: requestBody }) => {
        body = requestBody;
        return { body: { order: { ...deliveredOrder, delivery: cdekDelivery } } };
      },
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AdminDeliverCard order={{ ...manualOrder, delivery: cdekDelivery }} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Доставка по данным СДЭК" });
    expect(
      within(section).getByText(
        "СДЭК сообщил о доставке. Подтвердите — статус заказа станет «Доставлен».",
      ),
    ).toBeInTheDocument();
    await browser.click(within(section).getByRole("button", { name: "Подтвердить доставку" }));
    await waitFor(() => expect(body).toBeUndefined());
  });

  it("disables CDEK deliver before the carrier delivered", () => {
    installFetchMock({});
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AdminDeliverCard
            order={{ ...manualOrder, delivery: { ...cdekDelivery, status: "in_transit" } }}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const section = screen.getByRole("region", { name: "Доставка по данным СДЭК" });
    expect(
      within(section).getByText("Статус доставки обновляется по данным СДЭК."),
    ).toBeInTheDocument();
    const button = within(section).getByRole("button", { name: "Подтвердить доставку" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(
      within(section).getByText("Подтвердить доставку можно, когда СДЭК сообщит о доставке."),
    ).toBeInTheDocument();
  });

  it.each([
    ["manual_evidence_required", 409, "Приложите доказательство доставки."],
    [
      "acknowledgment_required",
      409,
      "Покупатель ещё не подтвердил условия доставки. Без этого подтверждения заказ не станет «Доставлен».",
    ],
    ["shipment_required", 409, "Данные доставки не готовы. Проверьте блок «Доставка»."],
    ["manual_evidence_invalid", 400, "Проверьте тип доказательства, номер или файл."],
    ["manual_evidence_files_disabled", 409, "Загрузка файлов недоступна. Используйте трек."],
    [
      "manual_delivery_disabled",
      409,
      "Подтверждение доставки временно недоступно. Попробуйте позже.",
    ],
    ["rate_limited", 429, "Слишком много попыток. Подождите минуту и повторите."],
  ] as const)("maps a %s deliver error", async (code, status, message) => {
    setup({
      "POST /seller/orders/42/deliver": { status, body: { error: code } },
    });
    const browser = userEvent.setup();
    const section = screen.getByRole("region", { name: "Подтверждение доставки" });
    await browser.click(within(section).getByLabelText(/Данные о доставке верны/));
    await browser.click(within(section).getByRole("button", { name: "Подтвердить доставку" }));
    expect(await within(section).findByText(message)).toBeInTheDocument();
  });
});

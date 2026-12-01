import { QueryClient } from "@tanstack/react-query";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sellerKeys } from "../lib/queries.js";
import { installFetchMock } from "../test/mock-api.js";
import { orderList } from "../test/order-list.js";
import { renderApp } from "../test/render-app.js";
import { safeNext } from "./LoginPage.js";

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };
const typedPhone = "999 000-00-07";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("safeNext", () => {
  it("keeps admin, checkout and buyer order destinations", () => {
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("/admin/shop")).toBe("/admin/shop");
    expect(safeNext("/admin/products?tab=draft#top")).toBe("/admin/products?tab=draft#top");
    expect(safeNext("/admin/orders")).toBe("/admin/orders");
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("/checkout/")).toBe("/checkout/");
    expect(safeNext("/orders")).toBe("/orders");
    expect(safeNext("/orders/42")).toBe("/orders/42");
    expect(safeNext("/orders/42/")).toBe("/orders/42/");
    expect(safeNext("/orders/42?tab=items#top")).toBe("/orders/42?tab=items#top");
    expect(safeNext(null)).toBe("/admin");
  });

  it("rejects external, non-allowlisted and looping destinations", () => {
    expect(safeNext("https://evil.example/orders")).toBe("/admin");
    expect(safeNext("//evil.example/orders")).toBe("/admin");
    expect(safeNext("/\\evil.example/orders")).toBe("/admin");
    expect(safeNext("/%2F%2Fevil.example/orders")).toBe("/admin");
    expect(safeNext("/login")).toBe("/admin");
    expect(safeNext("/login?next=/login")).toBe("/admin");
    expect(safeNext("/orders/../login")).toBe("/admin");
    expect(safeNext("/orders//evil")).toBe("/admin");
    expect(safeNext("/orders/abc")).toBe("/admin");
    expect(safeNext("/orders/0")).toBe("/admin");
    expect(safeNext("/administrator")).toBe("/admin");
    expect(safeNext("/cart")).toBe("/admin");
  });
});

describe("LoginPage", () => {
  it("logs in with a phone code from the API and opens the admin", async () => {
    let meCalls = 0;
    const fetchMock = installFetchMock({
      "GET /auth/me": () => {
        meCalls += 1;
        return meCalls === 1
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } };
      },
      "POST /auth/request-code": { body: { ok: true, devCode: "123456" } },
      "POST /auth/verify-code": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/login"]);

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));

    expect(await screen.findByText("123456")).toBeInTheDocument();

    await browser.type(screen.getByLabelText("Код из сообщения"), "123456");
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Вход" })).not.toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/me",
      expect.objectContaining({ credentials: "include" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/verify-code",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ phone: phone("+7", "999", "000", "00", "07"), code: "123456" }),
      }),
    );
  });

  it("shows a clear message when the code is rejected with 401", async () => {
    installFetchMock({
      "GET /auth/me": { status: 401, body: { error: "unauthorized" } },
      "POST /auth/request-code": { body: { ok: true } },
      "POST /auth/verify-code": { status: 401, body: { error: "unauthorized" } },
    });

    const browser = userEvent.setup();
    renderApp(["/login"]);

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));

    await browser.type(await screen.findByLabelText("Код из сообщения"), "000000");
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(await screen.findByText(/Код неверный или истёк/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Вход" })).toBeInTheDocument();
    expect(screen.queryByText("Дев-режим")).not.toBeInTheDocument();
  });

  it("shows a rate-limit message when request-code returns 429", async () => {
    installFetchMock({
      "GET /auth/me": { status: 401, body: { error: "unauthorized" } },
      "POST /auth/request-code": { status: 429, body: { error: "rate_limited" } },
    });

    const browser = userEvent.setup();
    renderApp(["/login"]);

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Слишком много попыток входа");
  });

  it("uses buyer-neutral copy on the login screen", async () => {
    installFetchMock({
      "GET /auth/me": { status: 401, body: { error: "unauthorized" } },
    });

    renderApp(["/login"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(screen.getByText(/Один вход для покупателей и продавцов/)).toBeInTheDocument();
    expect(screen.queryByText("Кабинет продавца")).not.toBeInTheDocument();
  });

  it("returns to buyer orders after login when next points to /orders", async () => {
    let meCalls = 0;
    installFetchMock({
      "GET /auth/me": () => {
        meCalls += 1;
        return meCalls === 1
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } };
      },
      "POST /auth/request-code": { body: { ok: true } },
      "POST /auth/verify-code": { body: { user: demoUser } },
      "GET /orders/mine": { body: orderList([]) },
    });

    const browser = userEvent.setup();
    renderApp(["/login?next=%2Forders"]);

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));
    await browser.type(await screen.findByLabelText("Код из сообщения"), "123456");
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заказов пока нет" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/orders");
  });

  it("falls back to the admin for an external next value", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/login?next=%2F%2Fevil.example%2Forders"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/admin/shop");
  });

  it("redirects an authenticated seller from /login to the admin", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/login"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
  });

  it("does not loop when next points back to /login", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/login?next=%2Flogin"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Вход" })).not.toBeInTheDocument();
  });

  it("keeps an admin destination from next after login", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/login?next=%2Fadmin%2Fshop"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/seller/shop",
        expect.objectContaining({ credentials: "include" }),
      ),
    );
  });

  it("clears the previous seller cache before opening another account", async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { staleTime: 30_000, retry: false },
        mutations: { retry: false },
      },
    });
    const previousShop = {
      id: 1,
      slug: "previous-shop",
      name: "Магазин A",
      description: null,
      status: "published" as const,
    };
    client.setQueryData(sellerKeys.shop, { shop: previousShop });

    let meCalls = 0;
    installFetchMock({
      "GET /auth/me": () => {
        meCalls += 1;
        return meCalls === 1
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } };
      },
      "POST /auth/request-code": { body: { ok: true } },
      "POST /auth/verify-code": { body: { user: demoUser } },
      "GET /seller/shop": () => new Promise<never>(() => {}),
    });

    const browser = userEvent.setup();
    renderApp(["/login"], client);

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));
    await browser.type(await screen.findByLabelText("Код из сообщения"), "123456");
    await browser.click(screen.getByRole("button", { name: "Войти" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Загружаем магазин" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Магазин A")).not.toBeInTheDocument();
    expect(client.getQueryData(sellerKeys.shop)).toBeUndefined();
  });

  it("renders the phone hint, code step labels and seller aside", async () => {
    installFetchMock({
      "GET /auth/me": { status: 401, body: { error: "unauthorized" } },
      "POST /auth/request-code": { body: { ok: true, devCode: "123456" } },
    });

    const browser = userEvent.setup();
    renderApp(["/login"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(screen.getByText("Российский мобильный номер: 10 цифр после +7.")).toBeInTheDocument();
    expect(
      screen.getByText("Код действует 5 минут. Введите его на следующем шаге."),
    ).toBeInTheDocument();
    expect(screen.getByText("Свой магазин в общей витрине")).toBeInTheDocument();
    expect(
      screen.getByText("Один магазин на продавца: название, адрес витрины и описание."),
    ).toBeInTheDocument();
    expect(screen.getByText("Товары — в кабинете: карточки, цены и описания.")).toBeInTheDocument();
    expect(
      screen.getByText("Опубликовать магазин можно в кабинете, снять с витрины — в любой момент."),
    ).toBeInTheDocument();

    await browser.type(screen.getByLabelText("Телефон"), typedPhone);
    await browser.click(screen.getByRole("button", { name: "Получить код" }));

    expect(await screen.findByText(/Код из SMS:/)).toBeInTheDocument();
    expect(screen.getByLabelText("Код из сообщения")).toBeInTheDocument();
    expect(screen.getByText("Шесть цифр. Код действует 5 минут.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Изменить номер" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отправить код ещё раз" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { authKeys, sellerKeys } from "../lib/queries.js";
import { installFetchMock } from "../test/mock-api.js";
import { renderApp } from "../test/render-app.js";
import { AdminProductsPage } from "./AdminProductsPage.js";

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };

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

const draftProduct = {
  id: 11,
  name: "Куртка 90-х",
  description: "Тёплая куртка из девяностых.",
  priceKopecks: 420_000,
  imageUrl: null,
  weightG: null,
  lengthCm: null,
  widthCm: null,
  heightCm: null,
  status: "draft" as const,
};

const publishedProduct = {
  id: 12,
  name: "Ваза из стекла",
  description: null,
  priceKopecks: 89_900,
  imageUrl: "https://example.com/vase.jpg",
  weightG: null,
  lengthCm: null,
  widthCm: null,
  heightCm: null,
  status: "published" as const,
};

const hiddenProduct = {
  id: 13,
  name: "Плёночный фотоаппарат",
  description: null,
  priceKopecks: 350_000,
  imageUrl: null,
  weightG: null,
  lengthCm: null,
  widthCm: null,
  heightCm: null,
  status: "hidden" as const,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AdminProductsPage", () => {
  it("lists own products with every status in a captioned table", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": {
        body: { products: [draftProduct, publishedProduct, hiddenProduct] },
      },
    });

    renderApp(["/admin/products"]);

    expect(await screen.findByRole("heading", { level: 1, name: "Товары" })).toBeInTheDocument();

    const table = await screen.findByRole("table", { name: "Товары вашего магазина" });
    expect(table).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Название",
      "Цена",
      "Статус",
      "Действия",
    ]);

    expect(screen.getAllByText("Куртка 90-х").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ваза из стекла").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Плёночный фотоаппарат").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Черновик").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Опубликован").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Скрыт").length).toBeGreaterThan(0);

    const editLinks = [
      ...screen.getAllByRole("link", { name: "Изменить" }),
      ...screen.getAllByRole("link", { name: "Редактировать" }),
    ];
    expect(editLinks.some((link) => link.getAttribute("href") === "/admin/products/11")).toBe(true);
    expect(screen.getByRole("link", { name: "Новый товар" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
  });

  it("shows an empty state that links to the creation form", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": { body: { products: [] } },
    });

    renderApp(["/admin/products"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Товаров пока нет" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Создайте первую карточку. Она сохранится черновиком — опубликовать её можно после публикации магазина.",
      ),
    ).toBeInTheDocument();

    const createLinks = screen.getAllByRole("link", { name: "Новый товар" });
    expect(createLinks.length).toBeGreaterThan(0);
    expect(createLinks.every((link) => link.getAttribute("href") === "/admin/products/new")).toBe(
      true,
    );
  });

  it("shows a retryable error state when the product list fails", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": { status: 500, body: { error: "internal_error" } },
    });

    renderApp(["/admin/products"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Товары не загрузились" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Проверьте соединение и попробуйте снова.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });

  it("shows loading copy while the shop is being checked", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": () => new Promise<never>(() => {}),
    });

    renderApp(["/admin/products"]);

    expect(await screen.findByText("Секунду — проверяем магазин и карточки.")).toBeInTheDocument();
    expect(screen.getAllByText("Загружаем товары").length).toBeGreaterThan(0);
  });

  it("shows loading copy while the product list is being fetched", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": () => new Promise<never>(() => {}),
    });

    renderApp(["/admin/products"]);

    expect(await screen.findByText("Секунду — собираем карточки магазина.")).toBeInTheDocument();
  });

  it("clears the cached session and seller data before opening login on 401", async () => {
    let sessionExpired = false;
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: 0 },
        mutations: { retry: false },
      },
    });
    client.setQueryData(authKeys.me, { user: demoUser });
    client.setQueryData(sellerKeys.shop, { shop: publishedShop });

    installFetchMock({
      "GET /auth/me": () =>
        sessionExpired
          ? { status: 401, body: { error: "unauthorized" } }
          : { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": { status: 401, body: { error: "unauthorized" } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/products"], client);

    const loginButton = await screen.findByRole("button", { name: "Войти" });
    sessionExpired = true;
    await browser.click(loginButton);

    expect(await screen.findByRole("heading", { level: 1, name: "Вход" })).toBeInTheDocument();
    expect(client.getQueryData(authKeys.me)).toBeUndefined();
    expect(client.getQueryCache().findAll({ queryKey: sellerKeys.all })).toHaveLength(0);
  });

  it("points a seller without a shop to the shop settings and skips the product request", async () => {
    const fetchMock = installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: null } },
    });

    renderApp(["/admin/products"]);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Сначала создайте магазин" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Товары публикуются внутри магазина. Настройте магазин, а затем добавьте первую карточку.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Товары живут внутри магазина. Сначала настройте магазин — потом добавляйте товары.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Настроить магазин" })).toHaveAttribute(
      "href",
      "/admin/shop",
    );

    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/seller/products"))).toBe(
      false,
    );
  });

  it("shows a not-found state for a product outside the seller's list", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": { body: { products: [draftProduct] } },
    });

    renderApp(["/admin/products/999"]);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Редактирование товара" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 2, name: "Товар не найден" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К списку товаров" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
  });

  it("keeps the page copy and created-product announcement", async () => {
    installFetchMock({
      "GET /auth/me": { body: { user: demoUser } },
      "GET /seller/shop": { body: { shop: publishedShop } },
      "GET /seller/products": { body: { products: [] } },
    });

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 } },
    });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter
          initialEntries={[
            { pathname: "/admin/products", state: { createdProduct: "Куртка 90-х" } },
          ]}
        >
          <AdminProductsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Товар «Куртка 90-х» создан как черновик.")).toBeInTheDocument();
    expect(screen.getByText("Кабинет продавца")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Товары" })).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Все товары магазина: черновики, опубликованные и скрытые. Создайте карточку и управляйте публикацией.",
      ),
    ).toBeInTheDocument();
  });
});

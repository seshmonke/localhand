import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";

const card = {
  id: 1,
  name: "Куртка 90-х",
  priceKopecks: 420_000,
  imageUrl: null,
  shop: { slug: "local-hand-demo", name: "Винтаж на районе" },
};

function renderApp(initialEntries: string[] = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("renders the marketplace goal and catalog from the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          products: [card],
          page: 1,
          pageSize: 12,
          total: 1,
          hasMore: false,
        }),
      }),
    );

    renderApp();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /секонд-хенд,[\s\u00A0]+винтаж[\s\u00A0]+и[\s\u00A0]+локальные[\s\u00A0]+бренды/iu,
      }),
    ).toBeInTheDocument();

    expect(await screen.findByText("Куртка 90-х")).toBeInTheDocument();
    expect(screen.getByText("Винтаж на районе")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Как это работает" })).toHaveAttribute("href", "/#how");
    expect(screen.getByRole("link", { name: "Продавцам" })).toHaveAttribute("href", "/#sellers");
    const headerCta = document.querySelector("[data-header-cta]");
    expect(headerCta).toHaveAttribute("href", "/login");
    expect(headerCta).toHaveTextContent("Открыть магазин");
    expect(screen.getByRole("link", { name: "Корзина" })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("button", { name: "Поиск" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Меню" })).toBeInTheDocument();
    expect(screen.getByText("Секонд-хенд · Винтаж · Локальные бренды")).toBeInTheDocument();
  });

  it("shows the session check while the buyer guard is loading", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    renderApp(["/orders"]);

    expect(screen.getByText("Проверяем сессию…")).toBeInTheDocument();
  });

  it("shows the buyer guard error with a retry action", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: "internal_error" }),
      }),
    );

    renderApp(["/orders"]);

    expect(
      await screen.findByRole("heading", { name: "Не удалось проверить сессию" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ошибка")).toBeInTheDocument();
    expect(
      screen.getByText("Попробуйте ещё раз. Если не получится — проверьте соединение."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });
});

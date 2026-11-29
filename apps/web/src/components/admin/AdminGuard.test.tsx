import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFetchMock } from "../../test/mock-api.js";
import { renderApp } from "../../test/render-app.js";

function phone(...parts: string[]): string {
  return parts.join("");
}

const demoUser = { id: 7, phone: phone("+7", "999", "000", "00", "07") };
const draftShop = {
  id: 1,
  slug: "demo-shop",
  name: "Демо-магазин",
  description: null,
  cdekCityCode: null,
  cdekCityName: null,
  cdekShipmentPoint: null,
  status: "draft" as const,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AdminGuard", () => {
  it("shows the guard error and retries the session check", async () => {
    let attempts = 0;
    installFetchMock({
      "GET /auth/me": () => {
        attempts += 1;
        return attempts === 1
          ? { status: 500, body: { error: "internal_error" } }
          : { body: { user: demoUser } };
      },
      "GET /seller/shop": { body: { shop: draftShop } },
      "GET /seller/payments/account": { body: { account: null } },
    });

    const browser = userEvent.setup();
    renderApp(["/admin/shop"]);

    expect(await screen.findByText("Ошибка")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Не удалось проверить сессию" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Попробуйте ещё раз. Если не получится — проверьте соединение."),
    ).toBeInTheDocument();

    await browser.click(screen.getByRole("button", { name: "Повторить" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Ваш магазин" }),
    ).toBeInTheDocument();
  });
});

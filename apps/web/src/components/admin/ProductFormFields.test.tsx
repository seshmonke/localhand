import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductFormFields } from "./ProductFormFields.js";
import { emptyProductForm, type ProductFieldErrors } from "./product-form.js";

afterEach(cleanup);

function renderFields(errors: ProductFieldErrors = {}) {
  render(<ProductFormFields values={emptyProductForm} errors={errors} onChange={vi.fn()} />);
}

describe("ProductFormFields copy", () => {
  it("renders field labels, hints and dimension labels", () => {
    renderFields();

    expect(screen.getByLabelText("Название")).toBeInTheDocument();
    expect(screen.getByLabelText("Описание")).toBeInTheDocument();
    expect(screen.getByLabelText("Цена, ₽")).toBeInTheDocument();
    expect(screen.getByLabelText("Ссылка на изображение")).toBeInTheDocument();

    expect(screen.getByText("Так товар увидят покупатели. До 120 символов.")).toBeInTheDocument();
    expect(screen.getByText("Необязательно. До 2000 символов.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "В рублях, например 1234,50. Ноль разрешён: товар будет бесплатным, доставка оплачивается отдельно.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Необязательно. Сейчас можно указать только прямую ссылку на изображение."),
    ).toBeInTheDocument();

    expect(screen.getByText("Габариты для доставки")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Можно заполнить позже. Без веса и габаритов покупатель не сможет оформить доставку СДЭК.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Вес, г")).toBeInTheDocument();
    expect(screen.getByLabelText("Длина, см")).toBeInTheDocument();
    expect(screen.getByLabelText("Ширина, см")).toBeInTheDocument();
    expect(screen.getByLabelText("Высота, см")).toBeInTheDocument();
  });

  it("shows a field error next to its label", () => {
    renderFields({ weightG: "Вес — целое число от 1 до 100000 г." });

    expect(screen.getByLabelText("Вес, г")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Вес — целое число от 1 до 100000 г.")).toBeInTheDocument();
  });
});

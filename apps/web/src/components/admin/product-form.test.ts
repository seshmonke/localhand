import { describe, expect, it } from "vitest";
import {
  emptyProductForm,
  parsePriceInput,
  validateProductForm,
  type ProductFormValues,
} from "./product-form.js";

const validForm: ProductFormValues = {
  ...emptyProductForm,
  name: "Термос",
  price: "1500",
};

describe("validateProductForm copy", () => {
  it("reports required name and price", () => {
    const result = validateProductForm(emptyProductForm);

    expect(result.errors.name).toBe("Введите название товара.");
    expect(result.errors.price).toBe("Введите цену.");
    expect(result.value).toBeNull();
  });

  it("reports length limits for name, description and image", () => {
    const result = validateProductForm({
      ...validForm,
      name: "н".repeat(121),
      description: "о".repeat(2001),
      imageUrl: `https://example.com/${"i".repeat(2000)}`,
    });

    expect(result.errors.name).toBe("Название — до 120 символов.");
    expect(result.errors.description).toBe("Описание — до 2000 символов.");
    expect(result.errors.imageUrl).toBe("Ссылка на изображение — до 2000 символов.");
  });

  it("reports every price error with the same copy as the form", () => {
    expect(parsePriceInput("")).toEqual({ ok: false, error: "Введите цену." });
    expect(parsePriceInput("12,345")).toEqual({
      ok: false,
      error: "Цена — число в рублях, до двух знаков после запятой, без минуса.",
    });
    expect(parsePriceInput("9".repeat(400))).toEqual({
      ok: false,
      error: "Цена — число в рублях.",
    });
    expect(parsePriceInput("21474836.48")).toEqual({
      ok: false,
      error: "Слишком большая цена.",
    });
    expect(parsePriceInput("1234,50")).toEqual({ ok: true, priceKopecks: 123_450 });
  });

  it("reports per-dimension integer ranges", () => {
    const result = validateProductForm({
      ...validForm,
      weightG: "0",
      lengthCm: "2,5",
      widthCm: "301",
      heightCm: "1.5",
    });

    expect(result.errors.weightG).toBe("Вес — целое число от 1 до 100000 г.");
    expect(result.errors.lengthCm).toBe("Длина — целое число от 1 до 300 см.");
    expect(result.errors.widthCm).toBe("Ширина — целое число от 1 до 300 см.");
    expect(result.errors.heightCm).toBe("Высота — целое число от 1 до 300 см.");
  });
});

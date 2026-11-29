import { describe, expect, it } from "vitest";
import { ApiError } from "../../lib/api.js";
import { productErrorMessage, productStatusErrorMessage } from "./product-errors.js";

describe("productErrorMessage", () => {
  it("maps API codes to the same messages", () => {
    expect(productErrorMessage(new ApiError(400, "invalid_request"))).toBe(
      "Проверьте поля: название, цену, описание и ссылку на изображение.",
    );
    expect(productErrorMessage(new ApiError(409, "shop_required"))).toBe(
      "Сначала создайте магазин: товары хранятся внутри магазина.",
    );
    expect(productErrorMessage(new ApiError(409, "shop_not_published"))).toBe(
      "Магазин ещё не опубликован. Опубликуйте магазин, чтобы публиковать товары.",
    );
    expect(productErrorMessage(new ApiError(401, "unauthorized"))).toBe(
      "Сессия истекла. Войдите снова.",
    );
    expect(productErrorMessage(new ApiError(404, "not_found"))).toBe(
      "Товар не найден. Возможно, он был удалён.",
    );
  });

  it("falls back by status and for network errors", () => {
    expect(productErrorMessage(new ApiError(400, "bad"))).toBe(
      "Проверьте поля: название, цену, описание и ссылку на изображение.",
    );
    expect(productErrorMessage(new ApiError(404, "missing"))).toBe(
      "Товар не найден. Возможно, он был удалён.",
    );
    expect(productErrorMessage(new ApiError(409, "conflict"))).toBe(
      "Сейчас товар нельзя изменить. Обновите страницу и попробуйте снова.",
    );
    expect(productErrorMessage(new ApiError(401, "expired"))).toBe(
      "Сессия истекла. Войдите снова.",
    );
    expect(productErrorMessage(new ApiError(503, "unavailable"))).toBe(
      "Сервис временно недоступен. Попробуйте ещё раз.",
    );
    expect(productErrorMessage(new Error("offline"))).toBe(
      "Не удалось сохранить товар. Проверьте соединение и попробуйте снова.",
    );
  });
});

describe("productStatusErrorMessage", () => {
  it("adds the shop link only for shop_not_published", () => {
    expect(productStatusErrorMessage(new ApiError(409, "shop_not_published"))).toEqual({
      message: "Магазин не опубликован. Опубликуйте магазин, чтобы публиковать товары.",
      shopLink: true,
    });
    expect(productStatusErrorMessage(new ApiError(409, "conflict"))).toEqual({
      message: "Сейчас товар нельзя изменить. Обновите страницу и попробуйте снова.",
      shopLink: false,
    });
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductStatusBadge, productStatusMeta } from "./ProductStatusBadge.js";

afterEach(cleanup);

describe("ProductStatusBadge copy", () => {
  it("renders the label for every product status", () => {
    render(
      <>
        <ProductStatusBadge status="draft" />
        <ProductStatusBadge status="published" />
        <ProductStatusBadge status="hidden" />
      </>,
    );

    expect(screen.getByText("Черновик")).toBeInTheDocument();
    expect(screen.getByText("Опубликован")).toBeInTheDocument();
    expect(screen.getByText("Скрыт")).toBeInTheDocument();
  });

  it("keeps the status description shown in the product form sidebar", () => {
    expect(productStatusMeta.draft.description).toBe(
      "Черновик виден только вам. Опубликуйте товар, чтобы он появился на витрине.",
    );
    expect(productStatusMeta.published.description).toBe(
      "Покупатели увидят товар на витрине, когда магазин опубликован.",
    );
    expect(productStatusMeta.hidden.description).toBe(
      "Товар скрыт с витрины, но остаётся в кабинете.",
    );
  });
});

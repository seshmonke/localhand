import { describe, expect, it } from "vitest";

import * as contracts from "../index.js";

type ObjectSchema = { shape: Record<string, unknown> };

const RESPONSE_OR_ERROR_SCHEMA = /(?:Response|Error)Schema$/;

const isObjectSchema = (value: unknown): value is ObjectSchema =>
  typeof value === "object" && value !== null && "shape" in value;

/**
 * Top-level response/error surfaces shared by web and API.
 *
 * Literal on purpose: contract drift must be an explicit edit here, never
 * derived from the schemas themselves. `ApiErrorSchema`, `ProductDetailSchema`
 * and `ShopPageSchema` are response payloads despite their names.
 */
const CONTRACT_SURFACE: Record<string, readonly string[]> = {
  AcknowledgeOrderResponseSchema: ["acknowledgment"],
  ApiErrorSchema: ["error"],
  CatalogResponseSchema: ["hasMore", "page", "pageSize", "products", "total"],
  CheckoutResponseSchema: ["orders"],
  CreatePaymentResponseSchema: ["payment"],
  DeliveryCityListResponseSchema: ["cities"],
  DeliveryPointListResponseSchema: ["points"],
  DeliveryQuoteResponseSchema: ["expiresAt", "quoteToken", "shops"],
  DeliveryResponseSchema: ["delivery"],
  DeliveryTariffListResponseSchema: ["paid", "tariffs"],
  HealthResponseSchema: ["service", "smsProvider", "status", "version"],
  ManualEvidenceUploadResponseSchema: ["expiresAt", "storageKey", "uploadUrl"],
  MeResponseSchema: ["user"],
  OrderLifecycleErrorSchema: ["error"],
  OrderListResponseSchema: ["nextCursor", "orders", "total"],
  OrderManualEvidenceResponseSchema: ["evidence"],
  OrderPaymentResponseSchema: ["payment"],
  OrderResponseSchema: ["order"],
  OrderStatusEventsResponseSchema: ["events"],
  PaymentConnectResponseSchema: ["consentUrl"],
  PaymentErrorSchema: ["error"],
  ProductDetailSchema: ["description", "id", "imageUrl", "name", "priceKopecks", "shop"],
  ProductListResponseSchema: ["products"],
  RequestCodeResponseSchema: ["devCode", "ok"],
  SellerDeliveryResponseSchema: ["delivery", "events"],
  SellerPaymentAccountResponseSchema: ["account"],
  SellerProductListResponseSchema: ["products"],
  SellerProductResponseSchema: ["product"],
  SellerShopResponseSchema: ["shop"],
  ShopPageSchema: ["description", "name", "products", "slug"],
  VerifyCodeResponseSchema: ["user"],
};

function getSchema(name: string): ObjectSchema {
  const schema = (contracts as Record<string, unknown>)[name];
  if (!isObjectSchema(schema)) {
    throw new Error(
      `${name} must be exported from packages/shared/src/index.js as an object schema`,
    );
  }
  return schema;
}

describe("shared contract surface", () => {
  it.each(Object.entries(CONTRACT_SURFACE))(
    "%s declares exactly the public top-level fields",
    (name, fields) => {
      expect(Object.keys(getSchema(name).shape).sort()).toEqual(fields);
    },
  );

  it("covers every exported response/error schema", () => {
    const exported = Object.entries(contracts)
      .filter(([name, value]) => RESPONSE_OR_ERROR_SCHEMA.test(name) && isObjectSchema(value))
      .map(([name]) => name)
      .sort();
    const uncovered = exported.filter((name) => !(name in CONTRACT_SURFACE));

    expect(
      uncovered,
      `add exported response/error schemas to CONTRACT_SURFACE: ${uncovered}`,
    ).toEqual([]);
  });
});

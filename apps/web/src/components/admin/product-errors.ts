import { t } from "@localhand/i18n";
import { ApiError } from "../../lib/api.js";

function isCode(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}

export function productErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "invalid_request":
        return t("admin.product.error.invalidRequest");
      case "shop_required":
        return t("admin.product.error.shopRequired");
      case "shop_not_published":
        return t("admin.product.error.shopNotPublished");
      case "unauthorized":
        return t("common.sessionExpired.inline");
      case "not_found":
        return t("admin.product.error.notFound");
      default:
        break;
    }

    if (error.status === 400) {
      return t("admin.product.error.invalidRequest");
    }
    if (error.status === 404) {
      return t("admin.product.error.notFound");
    }
    if (error.status === 409) {
      return t("admin.product.error.conflict");
    }
    if (error.status === 401) {
      return t("common.sessionExpired.inline");
    }
    if (error.status >= 500) {
      return t("admin.product.error.server");
    }
  }

  return t("admin.product.error.saveNetwork");
}

export function productStatusErrorMessage(error: unknown): {
  message: string;
  shopLink: boolean;
} {
  if (isCode(error, "shop_not_published")) {
    return {
      message: t("admin.product.error.statusShopNotPublished"),
      shopLink: true,
    };
  }

  return { message: productErrorMessage(error), shopLink: false };
}

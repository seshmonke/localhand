import { Button, buttonVariants } from "@localhand/ui";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { Announcer } from "../components/FormField.js";
import { ProductCards } from "../components/admin/ProductCards.js";
import { ProductTable } from "../components/admin/ProductTable.js";
import { SessionExpiredState } from "../components/admin/SessionExpiredState.js";
import { ScreenState } from "../components/ScreenState.js";
import { PageHeader, PageShell, Stack } from "../components/layout/index.js";
import { ApiError } from "../lib/api.js";
import { useSellerProductsQuery, useSellerShopQuery } from "../lib/queries.js";

type ProductsLocationState = {
  createdProduct?: string;
};

export function AdminProductsPage() {
  const { t } = useTranslation();
  const shopQuery = useSellerShopQuery();
  const shop = shopQuery.data?.shop ?? null;
  const productsQuery = useSellerProductsQuery(shop !== null);
  const location = useLocation();
  const state = location.state as ProductsLocationState | null;
  const createdProduct = typeof state?.createdProduct === "string" ? state.createdProduct : null;
  const products = productsQuery.data?.products ?? [];

  return (
    <PageShell size="admin">
      <Stack gap={6}>
        <PageHeader
          size="admin"
          eyebrow={t("admin.product.list.eyebrow")}
          title={t("admin.product.list.title")}
          description={
            shop
              ? t("admin.product.list.description.shop")
              : t("admin.product.list.description.noShop")
          }
          actions={
            shop ? (
              <Link
                to="/admin/products/new"
                className={buttonVariants({ size: "md", className: "w-full sm:w-auto" })}
              >
                {t("admin.product.list.new")}
              </Link>
            ) : undefined
          }
        />

        <Announcer
          message={
            createdProduct ? t("admin.product.list.announce.created", { name: createdProduct }) : ""
          }
        />

        <div>
          {shopQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.product.list.loading.title")}
              description={t("admin.product.list.loading.shop.description")}
            />
          ) : null}

          {shopQuery.isError ? (
            <ProductsLoadError
              error={shopQuery.error}
              onRetry={() => void shopQuery.refetch()}
              next="/admin/products"
            />
          ) : null}

          {shopQuery.isSuccess && !shop ? (
            <ScreenState
              kind="empty"
              title={t("admin.product.list.shopRequired.title")}
              description={t("admin.product.list.shopRequired.description")}
              action={
                <Link to="/admin/shop" className={buttonVariants({ variant: "outline" })}>
                  {t("admin.product.list.shopRequired.action")}
                </Link>
              }
            />
          ) : null}

          {shop ? (
            <>
              {productsQuery.isPending ? (
                <ScreenState
                  kind="loading"
                  title={t("admin.product.list.loading.title")}
                  description={t("admin.product.list.loading.products.description")}
                />
              ) : null}

              {productsQuery.isError ? (
                <ProductsLoadError
                  error={productsQuery.error}
                  onRetry={() => void productsQuery.refetch()}
                  next="/admin/products"
                />
              ) : null}

              {productsQuery.isSuccess && products.length === 0 ? (
                <ScreenState
                  kind="empty"
                  title={t("admin.product.list.empty.title")}
                  description={t("admin.product.list.empty.description")}
                  action={
                    <Link to="/admin/products/new" className={buttonVariants()}>
                      {t("admin.product.list.new")}
                    </Link>
                  }
                />
              ) : null}

              {productsQuery.isSuccess && products.length > 0 ? (
                <>
                  <ProductTable products={products} />
                  <ProductCards products={products} />
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </Stack>
    </PageShell>
  );
}

function ProductsLoadError({
  error,
  onRetry,
  next,
}: {
  error: unknown;
  onRetry: () => void;
  next: string;
}) {
  const { t } = useTranslation();

  if (error instanceof ApiError && error.status === 401) {
    return <SessionExpiredState next={next} />;
  }

  return (
    <ScreenState
      kind="error"
      title={t("admin.product.list.error.title")}
      description={t("common.connectionError")}
      action={<Button onClick={onRetry}>{t("common.retry")}</Button>}
    />
  );
}

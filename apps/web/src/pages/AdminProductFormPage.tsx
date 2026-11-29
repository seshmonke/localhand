import {
  type ProductStatus,
  type SellerProduct,
  type SellerProductListResponse,
  type SellerShop,
  type UpdateProduct,
} from "@localhand/shared";
import { Button, buttonVariants } from "@localhand/ui";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { Announcer, FormError } from "../components/FormField.js";
import { ProductFormFields } from "../components/admin/ProductFormFields.js";
import { ProductStatusBadge, productStatusMeta } from "../components/admin/ProductStatusBadge.js";
import { SessionExpiredState } from "../components/admin/SessionExpiredState.js";
import {
  productErrorMessage,
  productStatusErrorMessage,
} from "../components/admin/product-errors.js";
import {
  diffProduct,
  emptyProductForm,
  isProductFormDirty,
  productToForm,
  toCreateProduct,
  validateProductForm,
  type ProductFieldErrors,
  type ProductFormValues,
} from "../components/admin/product-form.js";
import { ScreenState } from "../components/ScreenState.js";
import {
  Card,
  Grid,
  GridColumn,
  PageHeader,
  PageShell,
  Sidebar,
  Stack,
} from "../components/layout/index.js";
import { ApiError, createProduct, updateProduct } from "../lib/api.js";
import { sellerKeys, useSellerProductsQuery, useSellerShopQuery } from "../lib/queries.js";

const FIELD_IDS: Array<[keyof ProductFieldErrors, string]> = [
  ["name", "product-name"],
  ["description", "product-description"],
  ["price", "product-price"],
  ["weightG", "product-weight-g"],
  ["lengthCm", "product-length-cm"],
  ["widthCm", "product-width-cm"],
  ["heightCm", "product-height-cm"],
  ["imageUrl", "product-image-url"],
];

function focusFirstError(errors: ProductFieldErrors) {
  const entry = FIELD_IDS.find(([field]) => errors[field]);
  if (entry) {
    document.getElementById(entry[1])?.focus();
  }
}

function replaceProductInList(queryClient: QueryClient, product: SellerProduct) {
  queryClient.setQueryData<SellerProductListResponse>(sellerKeys.products, (current) =>
    current
      ? {
          products: current.products.map((item) => (item.id === product.id ? product : item)),
        }
      : current,
  );
}

function ShopRequiredState() {
  const { t } = useTranslation();
  return (
    <ScreenState
      kind="empty"
      title={t("admin.product.form.shopRequired.title")}
      description={t("admin.product.form.shopRequired.description")}
      action={
        <Link to="/admin/shop" className={buttonVariants({ variant: "outline" })}>
          {t("admin.product.form.shopRequired.action")}
        </Link>
      }
    />
  );
}

function ProductsLoadError({
  error,
  onRetry,
  next = "/admin/products",
}: {
  error: unknown;
  onRetry: () => void;
  next?: string;
}) {
  const { t } = useTranslation();

  if (error instanceof ApiError && error.status === 401) {
    return <SessionExpiredState next={next} />;
  }

  return (
    <ScreenState
      kind="error"
      title={t("admin.product.form.loadError.title")}
      description={t("common.connectionError")}
      action={<Button onClick={onRetry}>{t("common.retry")}</Button>}
    />
  );
}

function BackToProducts() {
  const { t } = useTranslation();
  return (
    <Link
      to="/admin/products"
      className="inline-flex min-h-11 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] underline decoration-[3px] underline-offset-4 hover:text-accent-red-text"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t("admin.product.form.backToProducts")}
    </Link>
  );
}

export function AdminProductNewPage() {
  const { t } = useTranslation();
  const shopQuery = useSellerShopQuery();
  const shop = shopQuery.data?.shop ?? null;

  return (
    <PageShell size="admin">
      <Stack gap={6}>
        <Stack gap={4}>
          <BackToProducts />
          <PageHeader
            size="admin"
            eyebrow={t("admin.product.form.eyebrow")}
            title={t("admin.product.form.new.title")}
            description={t("admin.product.form.new.description")}
          />
        </Stack>

        <div>
          {shopQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.product.form.loading.shop.title")}
              description={t("admin.product.form.loading.shop.description")}
            />
          ) : null}

          {shopQuery.isError ? (
            <ProductsLoadError error={shopQuery.error} onRetry={() => void shopQuery.refetch()} />
          ) : null}

          {shopQuery.isSuccess && !shop ? <ShopRequiredState /> : null}

          {shop ? <NewProductForm shopStatus={shop.status} /> : null}
        </div>
      </Stack>
    </PageShell>
  );
}

function NewProductForm({ shopStatus }: { shopStatus: SellerShop["status"] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<ProductFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formError) {
      formErrorRef.current?.focus();
    }
  }, [formError]);

  const createMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: sellerKeys.products });
      navigate("/admin/products", {
        replace: true,
        state: { createdProduct: data.product.name },
      });
    },
    onError: (error) => {
      setFormError(productErrorMessage(error));
    },
  });

  function handleChange(field: keyof ProductFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateProductForm(values);
    setErrors(result.errors);
    setFormError(null);

    if (!result.value) {
      focusFirstError(result.errors);
      return;
    }

    createMutation.mutate(toCreateProduct(result.value));
  }

  return (
    <Grid>
      <GridColumn span={8}>
        <Card as="form" noValidate onSubmit={handleSubmit} aria-labelledby="product-form-title">
          <h2 id="product-form-title" className="font-display text-2xl uppercase">
            {t("admin.product.form.data.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {t("admin.product.form.new.hint")}
          </p>

          <div className="mt-6">
            <ProductFormFields values={values} errors={errors} onChange={handleChange} />
          </div>

          <div ref={formErrorRef} tabIndex={-1} className="mt-6 focus-visible:outline-none">
            <FormError message={formError} />
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-4">
            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending
                ? t("admin.product.form.creating")
                : t("admin.product.form.create")}
            </Button>
            <Link
              to="/admin/products"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "w-full sm:w-auto",
              })}
            >
              {t("admin.product.form.cancel")}
            </Link>
          </div>
        </Card>
      </GridColumn>

      <Sidebar>
        <Card tone="inverse">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent-orange">
            {t("admin.product.form.next.title")}
          </p>
          <ol className="mt-4 flex flex-col gap-4 text-sm leading-relaxed text-inverse-text/85">
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                01
              </span>
              {t("admin.product.form.next.step1")}
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                02
              </span>
              {t("admin.product.form.next.step2")}
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                03
              </span>
              {shopStatus === "published"
                ? t("admin.product.form.next.step3.published")
                : t("admin.product.form.next.step3.shopDraft")}
            </li>
          </ol>
          {shopStatus !== "published" ? (
            <Link
              to="/admin/shop"
              className="mt-6 inline-flex min-h-11 items-center border-t-[3px] border-inverse-text/30 pt-4 font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4"
            >
              {t("admin.product.form.shopSettings")}
            </Link>
          ) : null}
        </Card>
      </Sidebar>
    </Grid>
  );
}

export function AdminProductEditPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const productId = Number(id);
  const validId = Number.isInteger(productId) && productId > 0;
  const shopQuery = useSellerShopQuery();
  const shop = shopQuery.data?.shop ?? null;
  const productsQuery = useSellerProductsQuery(shop !== null && validId);
  const product = productsQuery.data?.products.find((item) => item.id === productId) ?? null;
  const loginNext = validId ? `/admin/products/${productId}` : "/admin/products";

  return (
    <PageShell size="admin">
      <Stack gap={6}>
        <Stack gap={4}>
          <BackToProducts />
          <PageHeader
            size="admin"
            eyebrow={t("admin.product.form.eyebrow")}
            title={t("admin.product.form.edit.title")}
            description={
              <>
                {product ? <p className="break-words font-semibold">{product.name}</p> : null}
                <p className={product ? "mt-2" : undefined}>
                  {t("admin.product.form.edit.description")}
                </p>
              </>
            }
          />
        </Stack>

        <div>
          {!validId ? (
            <ProductNotFoundState />
          ) : shopQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.product.form.loading.product.title")}
              description={t("admin.product.form.loading.product.description")}
            />
          ) : shopQuery.isError ? (
            <ProductsLoadError
              error={shopQuery.error}
              onRetry={() => void shopQuery.refetch()}
              next={loginNext}
            />
          ) : !shop ? (
            <ShopRequiredState />
          ) : productsQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.product.form.loading.product.title")}
              description={t("admin.product.form.loading.product.description")}
            />
          ) : productsQuery.isError ? (
            <ProductsLoadError
              error={productsQuery.error}
              onRetry={() => void productsQuery.refetch()}
              next={loginNext}
            />
          ) : !product ? (
            <ProductNotFoundState />
          ) : (
            <EditProductForm product={product} shop={shop} />
          )}
        </div>
      </Stack>
    </PageShell>
  );
}

function ProductNotFoundState() {
  const { t } = useTranslation();
  return (
    <ScreenState
      kind="empty"
      title={t("admin.product.form.notFound.title")}
      description={t("admin.product.form.notFound.description")}
      action={
        <Link to="/admin/products" className={buttonVariants()}>
          {t("admin.product.form.notFound.action")}
        </Link>
      }
    />
  );
}

function EditProductForm({ product, shop }: { product: SellerProduct; shop: SellerShop }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ProductFormValues>(() => productToForm(product));
  const [errors, setErrors] = useState<ProductFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<{
    message: string;
    shopLink: boolean;
  } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const formErrorRef = useRef<HTMLDivElement>(null);
  const statusErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formError) {
      formErrorRef.current?.focus();
    }
  }, [formError]);

  useEffect(() => {
    if (statusError) {
      statusErrorRef.current?.focus();
    }
  }, [statusError]);

  const isDirty = isProductFormDirty(product, values);

  const saveMutation = useMutation({
    mutationFn: (changes: UpdateProduct) => updateProduct(product.id, changes),
    onSuccess: (data) => {
      replaceProductInList(queryClient, data.product);
      void queryClient.invalidateQueries({ queryKey: sellerKeys.products });
      setValues(productToForm(data.product));
      setErrors({});
      setFormError(null);
      setAnnouncement(t("admin.product.form.announce.saved"));
    },
    onError: (error) => {
      setFormError(productErrorMessage(error));
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: ProductStatus) => updateProduct(product.id, { status }),
    onSuccess: (data, status) => {
      replaceProductInList(queryClient, data.product);
      void queryClient.invalidateQueries({ queryKey: sellerKeys.products });
      setStatusError(null);
      setAnnouncement(
        status === "published"
          ? t("admin.product.form.announce.published")
          : status === "hidden"
            ? t("admin.product.form.announce.hidden")
            : t("admin.product.form.announce.draft"),
      );
    },
    onError: (error) => {
      setStatusError(productStatusErrorMessage(error));
    },
  });

  function handleChange(field: keyof ProductFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    if (formError) {
      setFormError(null);
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateProductForm(values);
    setErrors(result.errors);
    setFormError(null);

    if (!result.value) {
      focusFirstError(result.errors);
      return;
    }

    const changes = diffProduct(product, result.value);
    if (Object.keys(changes).length === 0) {
      setAnnouncement(t("admin.product.form.announce.noChanges"));
      return;
    }

    saveMutation.mutate(changes);
  }

  const busy = saveMutation.isPending || statusMutation.isPending;
  const publishPending = statusMutation.isPending && statusMutation.variables === "published";
  const hidePending = statusMutation.isPending && statusMutation.variables === "hidden";
  const draftPending = statusMutation.isPending && statusMutation.variables === "draft";
  const shopPublished = shop.status === "published";

  return (
    <Stack gap={6}>
      <Announcer message={announcement} />

      <Grid>
        <GridColumn span={8}>
          <Card as="form" noValidate onSubmit={handleSave} aria-labelledby="product-form-title">
            <h2 id="product-form-title" className="font-display text-2xl uppercase">
              {t("admin.product.form.data.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              {t("admin.product.form.edit.hint")}
            </p>

            <div className="mt-6">
              <ProductFormFields values={values} errors={errors} onChange={handleChange} />
            </div>

            <div ref={formErrorRef} tabIndex={-1} className="mt-6 focus-visible:outline-none">
              <FormError message={formError} />
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-4">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto"
                disabled={!isDirty || busy}
              >
                {saveMutation.isPending
                  ? t("admin.product.form.saving")
                  : t("admin.product.form.save")}
              </Button>
              <Link
                to="/admin/products"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                {t("admin.product.form.backToList")}
              </Link>
            </div>

            {!isDirty ? (
              <p className="mt-4 font-mono text-[10px] uppercase tracking-wide text-ink/60">
                {t("admin.product.form.noChangesHint")}
              </p>
            ) : null}
          </Card>
        </GridColumn>

        <Sidebar>
          <Stack gap={4}>
            <Card as="section" aria-labelledby="product-status-title">
              <h2
                id="product-status-title"
                className="font-mono text-[10px] uppercase tracking-[0.2em]"
              >
                {t("admin.product.form.status.title")}
              </h2>
              <div className="mt-4">
                <ProductStatusBadge status={product.status} />
              </div>
              <p className="mt-4 text-sm leading-relaxed">
                {productStatusMeta[product.status].description}
              </p>

              {!shopPublished ? (
                <p className="mt-4 border-l-[3px] border-accent-orange pl-2 text-sm leading-relaxed">
                  {t("admin.product.form.status.shopDraftNotice")}{" "}
                  <Link
                    to="/admin/shop"
                    className="inline-flex min-h-11 items-center font-semibold underline decoration-[3px] underline-offset-4 hover:text-accent-red-text"
                  >
                    {t("admin.product.form.shopSettings")}
                  </Link>
                </p>
              ) : null}

              <div ref={statusErrorRef} tabIndex={-1} className="mt-4 focus-visible:outline-none">
                {statusError ? <FormError message={statusError.message} /> : null}
                {statusError?.shopLink ? (
                  <Link
                    to="/admin/shop"
                    className="mt-2 inline-flex min-h-11 items-center font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4 hover:text-accent-red-text"
                  >
                    {t("admin.product.form.openShopSettings")}
                  </Link>
                ) : null}
              </div>

              {isDirty ? (
                <output className="mt-4 block border-l-[3px] border-accent-orange pl-2 text-sm font-semibold leading-relaxed">
                  {t("admin.product.form.status.saveFirst")}
                </output>
              ) : null}

              <div className="mt-6 flex flex-col gap-4">
                <Button
                  type="button"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusError(null);
                    statusMutation.mutate("published");
                  }}
                  disabled={product.status === "published" || !shopPublished || isDirty || busy}
                >
                  {publishPending
                    ? t("admin.product.form.status.publishPending")
                    : t("admin.product.form.status.publish")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusError(null);
                    statusMutation.mutate("hidden");
                  }}
                  disabled={product.status === "hidden" || isDirty || busy}
                >
                  {hidePending
                    ? t("admin.product.form.status.hidePending")
                    : t("admin.product.form.status.hide")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusError(null);
                    statusMutation.mutate("draft");
                  }}
                  disabled={product.status === "draft" || isDirty || busy}
                >
                  {draftPending
                    ? t("admin.product.form.status.draftPending")
                    : t("admin.product.form.status.draft")}
                </Button>
              </div>
            </Card>

            <Card as="section" aria-labelledby="product-public-title">
              <h2
                id="product-public-title"
                className="font-mono text-[10px] uppercase tracking-[0.2em]"
              >
                {t("admin.product.form.public.title")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed">
                {product.status === "published" && shopPublished
                  ? t("admin.product.form.public.visible")
                  : t("admin.product.form.public.hidden")}
              </p>
            </Card>
          </Stack>
        </Sidebar>
      </Grid>
    </Stack>
  );
}

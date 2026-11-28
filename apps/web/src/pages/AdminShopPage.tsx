import { isValidShopSlug, type SellerShop, type UpdateShop } from "@localhand/shared";
import { Button, cn } from "@localhand/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  Announcer,
  fieldControlClass,
  fieldDescribedBy,
  FormError,
  FormField,
} from "../components/FormField.js";
import { ScreenState } from "../components/ScreenState.js";
import { SellerPaymentsCard } from "../components/admin/SellerPaymentsCard.js";
import { SessionExpiredState } from "../components/admin/SessionExpiredState.js";
import {
  Card,
  Grid,
  GridColumn,
  PageHeader,
  PageShell,
  Sidebar,
  Stack,
} from "../components/layout/index.js";
import {
  ApiError,
  createShop,
  fetchDeliveryCities,
  fetchDeliveryPoints,
  updateShop,
} from "../lib/api.js";
import { sellerKeys, useSellerShopQuery } from "../lib/queries.js";

type Translate = ReturnType<typeof useTranslation>["t"];

type FieldErrors = {
  name?: string;
  slug?: string;
  description?: string;
};

type ShopFormProps = {
  onAnnounce: (message: string) => void;
};

const STATUS_DOTS = {
  draft: "bg-accent-orange",
  published: "bg-accent-green",
  blocked: "bg-accent-red",
} as const;

function statusLabel(status: SellerShop["status"], t: Translate): string {
  return status === "draft"
    ? t("admin.shop.status.draft")
    : status === "published"
      ? t("admin.shop.status.published")
      : t("admin.shop.status.blocked");
}

function statusDescription(status: SellerShop["status"], t: Translate): string {
  return status === "draft"
    ? t("admin.shop.status.draft.description")
    : status === "published"
      ? t("admin.shop.status.published.description")
      : t("admin.shop.status.blocked.description");
}

function ShopStatusBadge({ status }: { status: SellerShop["status"] }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex min-h-9 items-center gap-2 border-[3px] border-ink bg-paper px-3 font-mono text-[10px] uppercase tracking-[0.18em]">
      <span aria-hidden="true" className={cn("size-2.5", STATUS_DOTS[status])} />
      {statusLabel(status, t)}
    </span>
  );
}

function shopErrorMessage(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) return t("admin.shop.error.saveNetwork");
  if (error.code === "slug_taken") return t("admin.shop.error.slugTaken");
  if (error.code === "shop_exists") return t("admin.shop.error.shopExists");
  if (error.code === "shop_blocked") return t("admin.shop.error.shopBlocked");
  if (error.code === "invalid_request") return t("admin.shop.error.invalidRequest");
  if (error.code === "unauthorized") return t("common.sessionExpired.inline");
  if (error.code === "not_found") return t("admin.shop.error.notFound");
  if (error.code === "rate_limited") return t("admin.shop.error.rateLimited");
  return t("admin.shop.error.save");
}

function deliverySaveErrorMessage(code: string, t: Translate): string | null {
  if (code === "invalid_request") return t("admin.shop.delivery.error.invalidRequest");
  if (code === "rate_limited") return t("admin.shop.delivery.error.rateLimited");
  if (code === "delivery_unavailable") return t("admin.shop.delivery.error.unavailable");
  return null;
}

function deliveryLookupErrorMessage(
  error: unknown,
  subject: "cities" | "points",
  t: Translate,
): string {
  if (error instanceof ApiError) {
    if (error.status === 429 || error.code === "rate_limited") {
      return t("admin.shop.delivery.error.rateLimited");
    }
    if (error.status === 502 || error.code === "delivery_unavailable") {
      return t("admin.shop.delivery.error.unavailable");
    }
  }

  return subject === "cities"
    ? t("admin.shop.delivery.lookupError.cities")
    : t("admin.shop.delivery.lookupError.points");
}

export function AdminShopPage() {
  const { t } = useTranslation();
  const shopQuery = useSellerShopQuery();
  const [announcement, setAnnouncement] = useState("");
  const shop = shopQuery.data?.shop ?? null;

  return (
    <PageShell size="admin">
      <Stack gap={6}>
        <PageHeader
          size="admin"
          eyebrow={t("admin.shop.eyebrow")}
          title={t("admin.shop.title")}
          description={
            shop ? t("admin.shop.description.settings") : t("admin.shop.description.onboarding")
          }
          actions={shop ? <ShopStatusBadge status={shop.status} /> : undefined}
        />

        <Announcer message={announcement} />

        <div>
          {shopQuery.isPending ? (
            <ScreenState
              kind="loading"
              title={t("admin.shop.loading.title")}
              description={t("admin.shop.loading.description")}
            />
          ) : null}

          {shopQuery.isError ? (
            <ShopLoadError error={shopQuery.error} onRetry={() => void shopQuery.refetch()} />
          ) : null}

          {shopQuery.isSuccess ? (
            shop ? (
              <ShopSettings key={shop.id} shop={shop} onAnnounce={setAnnouncement} />
            ) : (
              <ShopOnboarding onAnnounce={setAnnouncement} />
            )
          ) : null}
        </div>
      </Stack>
    </PageShell>
  );
}

function ShopLoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  if (error instanceof ApiError && error.status === 401) {
    return <SessionExpiredState next="/admin/shop" />;
  }

  return (
    <ScreenState
      kind="error"
      title={t("admin.shop.loadError.title")}
      description={t("common.connectionError")}
      action={<Button onClick={onRetry}>{t("common.retry")}</Button>}
    />
  );
}

function ShopOnboarding({ onAnnounce }: ShopFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: createShop,
    onSuccess: (data) => {
      queryClient.setQueryData(sellerKeys.shop, data);
      onAnnounce(t("admin.shop.announce.created"));
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "slug_taken") {
        setErrors((current) => ({ ...current, slug: shopErrorMessage(error, t) }));
        return;
      }
      setFormError(shopErrorMessage(error, t));
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const nextErrors: FieldErrors = {};

    if (trimmedName.length === 0) {
      nextErrors.name = t("admin.shop.validation.nameRequired");
    } else if (trimmedName.length > 80) {
      nextErrors.name = t("admin.shop.validation.nameMax");
    }

    if (!isValidShopSlug(trimmedSlug)) {
      nextErrors.slug = t("admin.shop.slugRules");
    }

    if (description.length > 2000) {
      nextErrors.description = t("admin.shop.validation.descriptionMax");
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    createMutation.mutate({
      name: trimmedName,
      slug: trimmedSlug,
      ...(description.trim().length > 0 ? { description: description.trim() } : {}),
    });
  }

  const nameHint = t("admin.shop.field.nameHint");
  const slugHint = t("admin.shop.field.slugHint", {
    slug: "your-shop",
    rules: t("admin.shop.slugRules"),
  });
  const descriptionHint = t("admin.shop.field.descriptionHint");

  return (
    <Grid>
      <GridColumn span={8}>
        <Card as="form" noValidate onSubmit={handleSubmit} aria-labelledby="onboarding-title">
          <h2 id="onboarding-title" className="font-display text-2xl uppercase">
            {t("admin.shop.onboarding.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {t("admin.shop.onboarding.description")}
          </p>

          <Stack gap={6} className="mt-6">
            <FormField
              id="shop-name"
              label={t("admin.shop.field.name")}
              hint={nameHint}
              error={errors.name}
            >
              <input
                id="shop-name"
                name="name"
                type="text"
                autoComplete="organization"
                maxLength={80}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) {
                    setErrors((current) => ({ ...current, name: undefined }));
                  }
                }}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={fieldDescribedBy("shop-name", nameHint, errors.name)}
                className={fieldControlClass}
              />
            </FormField>

            <FormField
              id="shop-slug"
              label={t("admin.shop.field.slug")}
              hint={slugHint}
              error={errors.slug}
            >
              <input
                id="shop-slug"
                name="slug"
                type="text"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                maxLength={40}
                value={slug}
                onChange={(event) => {
                  setSlug(event.target.value.toLowerCase());
                  if (errors.slug) {
                    setErrors((current) => ({ ...current, slug: undefined }));
                  }
                }}
                aria-invalid={errors.slug ? true : undefined}
                aria-describedby={fieldDescribedBy("shop-slug", slugHint, errors.slug)}
                className={cn(fieldControlClass, "font-mono")}
              />
            </FormField>

            <FormField
              id="shop-description"
              label={t("admin.shop.field.description")}
              hint={descriptionHint}
              error={errors.description}
            >
              <textarea
                id="shop-description"
                name="description"
                rows={4}
                maxLength={2000}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  if (errors.description) {
                    setErrors((current) => ({ ...current, description: undefined }));
                  }
                }}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={fieldDescribedBy(
                  "shop-description",
                  descriptionHint,
                  errors.description,
                )}
                className={cn(fieldControlClass, "min-h-32 resize-y")}
              />
            </FormField>

            <FormError message={formError} />

            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending
                ? t("admin.shop.onboarding.submitting")
                : t("admin.shop.onboarding.submit")}
            </Button>
          </Stack>
        </Card>
      </GridColumn>

      <Sidebar>
        <Card tone="inverse">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent-orange">
            {t("admin.shop.onboarding.how.title")}
          </p>
          <ol className="mt-4 flex flex-col gap-4 text-sm leading-relaxed text-inverse-text/85">
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                01
              </span>
              {t("admin.shop.onboarding.how.name")}
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                02
              </span>
              {t("admin.shop.onboarding.how.description")}
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-mono text-accent-green">
                03
              </span>
              {t("admin.shop.onboarding.how.publish")}
            </li>
          </ol>
          <p className="mt-6 border-t-[3px] border-inverse-text/30 pt-4 font-mono text-[10px] uppercase leading-relaxed tracking-wide text-inverse-text/60">
            {t("admin.shop.onboarding.how.slug")}
          </p>
        </Card>
      </Sidebar>
    </Grid>
  );
}

function ShopSettings({ shop, onAnnounce }: ShopFormProps & { shop: SellerShop }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [name, setName] = useState(shop.name);
  const [slug, setSlug] = useState(shop.slug);
  const [description, setDescription] = useState(shop.description ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (input: UpdateShop) => updateShop(input),
    onSuccess: (data) => {
      queryClient.setQueryData(sellerKeys.shop, data);
      if (data.shop) {
        setName(data.shop.name);
        setSlug(data.shop.slug);
        setDescription(data.shop.description ?? "");
      }
      onAnnounce(t("admin.shop.announce.saved"));
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "slug_taken") {
        setErrors((current) => ({ ...current, slug: shopErrorMessage(error, t) }));
        return;
      }
      setFormError(shopErrorMessage(error, t));
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: "draft" | "published") => updateShop({ status }),
    onSuccess: (data, status) => {
      queryClient.setQueryData(sellerKeys.shop, data);
      setStatusError(null);
      onAnnounce(
        status === "published"
          ? t("admin.shop.announce.published")
          : t("admin.shop.announce.unpublished"),
      );
    },
    onError: (error) => {
      setStatusError(shopErrorMessage(error, t));
    },
  });

  const [cityQuery, setCityQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState<{ code: number; name: string } | null>(
    shop.cdekCityCode !== null && shop.cdekCityName !== null
      ? { code: shop.cdekCityCode, name: shop.cdekCityName }
      : null,
  );
  const [pointCode, setPointCode] = useState(shop.cdekShipmentPoint ?? "");
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [pointInvalid, setPointInvalid] = useState(false);

  const normalizedCityQuery = cityQuery.trim();
  const [debouncedCityQuery, setDebouncedCityQuery] = useState("");

  useEffect(() => {
    const enabled = normalizedCityQuery.length >= 2;
    const timer = setTimeout(
      () => setDebouncedCityQuery(enabled ? normalizedCityQuery : ""),
      enabled ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [normalizedCityQuery]);

  const citiesQuery = useQuery({
    queryKey: ["admin-delivery", "cities", debouncedCityQuery],
    queryFn: () => fetchDeliveryCities(debouncedCityQuery),
    enabled: debouncedCityQuery.length >= 2,
    retry: false,
  });
  const pointsQuery = useQuery({
    queryKey: ["admin-delivery", "points", selectedCity?.code ?? null],
    queryFn: () => {
      if (selectedCity === null) {
        throw new Error("delivery origin city is required");
      }
      return fetchDeliveryPoints(selectedCity.code);
    },
    enabled: selectedCity !== null,
    retry: false,
  });

  const cityResults = citiesQuery.data?.cities ?? [];
  const points = pointsQuery.data?.points ?? [];
  const selectedCityMissing =
    selectedCity !== null && !cityResults.some((city) => city.code === selectedCity.code);
  const savedPointFallback =
    selectedCity !== null &&
    selectedCity.code === shop.cdekCityCode &&
    pointCode.length > 0 &&
    (pointsQuery.isPending || pointsQuery.isError);
  const savedPointUnavailable =
    selectedCity !== null &&
    selectedCity.code === shop.cdekCityCode &&
    pointCode.length > 0 &&
    pointsQuery.isSuccess &&
    !points.some((point) => point.code === pointCode);
  const effectivePointCode = savedPointUnavailable ? "" : pointCode;
  const nextPoint =
    selectedCity === null || effectivePointCode.length === 0 ? null : effectivePointCode;
  const deliveryDirty =
    (selectedCity?.code ?? null) !== shop.cdekCityCode ||
    (selectedCity?.name ?? null) !== shop.cdekCityName ||
    nextPoint !== shop.cdekShipmentPoint;
  const cityStatus =
    normalizedCityQuery.length < 2
      ? t("admin.shop.delivery.cityStatus.hint")
      : citiesQuery.isPending
        ? t("admin.shop.delivery.cityStatus.searching")
        : citiesQuery.isError
          ? ""
          : cityResults.length === 0
            ? t("admin.shop.delivery.cityStatus.empty")
            : t("admin.shop.delivery.cityStatus.found", { count: cityResults.length });
  const pointsStatus = pointsQuery.isPending
    ? t("admin.shop.delivery.pointsLoading")
    : pointsQuery.isError
      ? ""
      : points.length === 0
        ? t("admin.shop.delivery.pointStatus.empty")
        : t("admin.shop.delivery.pointStatus.found", { count: points.length });

  const deliveryMutation = useMutation({
    mutationFn: (input: UpdateShop) => updateShop(input),
    onSuccess: (data) => {
      queryClient.setQueryData(sellerKeys.shop, data);
      if (data.shop) {
        setSelectedCity(
          data.shop.cdekCityCode !== null && data.shop.cdekCityName !== null
            ? { code: data.shop.cdekCityCode, name: data.shop.cdekCityName }
            : null,
        );
        setPointCode(data.shop.cdekShipmentPoint ?? "");
      }
      setDeliveryError(null);
      onAnnounce(t("admin.shop.announce.deliverySaved"));
    },
    onError: (error) => {
      setDeliveryError(
        (error instanceof ApiError && deliverySaveErrorMessage(error.code, t)) ||
          t("admin.shop.delivery.error.saveNetwork"),
      );
    },
  });

  function handleSaveDelivery() {
    setDeliveryError(null);
    setPointInvalid(false);

    if (selectedCity !== null && effectivePointCode.length === 0) {
      setDeliveryError(t("admin.shop.delivery.pointRequired"));
      setPointInvalid(true);
      document.getElementById("shop-delivery-point")?.focus();
      return;
    }

    deliveryMutation.mutate(
      selectedCity !== null
        ? {
            cdekCityCode: selectedCity.code,
            cdekCityName: selectedCity.name,
            cdekShipmentPoint: effectivePointCode,
          }
        : { cdekCityCode: null, cdekCityName: null, cdekShipmentPoint: null },
    );
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const nextErrors: FieldErrors = {};

    if (trimmedName.length === 0) {
      nextErrors.name = t("admin.shop.validation.nameRequired");
    } else if (trimmedName.length > 80) {
      nextErrors.name = t("admin.shop.validation.nameMax");
    }

    if (!isValidShopSlug(trimmedSlug)) {
      nextErrors.slug = t("admin.shop.slugRules");
    }

    if (description.length > 2000) {
      nextErrors.description = t("admin.shop.validation.descriptionMax");
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    saveMutation.mutate({
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim().length > 0 ? description.trim() : null,
    });
  }

  const statusCopy = statusDescription(shop.status, t);
  const nameHint = t("admin.shop.field.nameHint");
  const slugHint = t("admin.shop.field.slugHint", {
    slug: shop.slug,
    rules: t("admin.shop.slugRules"),
  });
  const descriptionHint = t("admin.shop.field.descriptionHint");
  const citySearchHint = t("admin.shop.delivery.citySearchHint");
  const cityHint = t("admin.shop.delivery.cityHint");
  const busy = saveMutation.isPending || statusMutation.isPending;
  const blocked = shop.status === "blocked";
  const isDirty =
    name.trim() !== shop.name ||
    slug.trim() !== shop.slug ||
    (description.trim().length > 0 ? description.trim() : null) !== (shop.description ?? null);
  const statusLocked = busy || isDirty || blocked;
  const publishPending = statusMutation.isPending && statusMutation.variables === "published";
  const unpublishPending = statusMutation.isPending && statusMutation.variables === "draft";

  return (
    <Grid>
      <GridColumn span={8}>
        <Card as="form" noValidate onSubmit={handleSave} aria-labelledby="shop-settings-title">
          <h2 id="shop-settings-title" className="font-display text-2xl uppercase">
            {t("admin.shop.settings.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {t("admin.shop.settings.slugWarning")}
          </p>

          {blocked ? (
            <p
              id="shop-blocked-note"
              className="mt-4 border-l-[3px] border-accent-orange pl-2 text-sm font-semibold leading-relaxed"
            >
              {t("admin.shop.settings.blocked")}
            </p>
          ) : null}

          <fieldset
            disabled={blocked}
            aria-describedby={blocked ? "shop-blocked-note" : undefined}
            className="mt-6"
          >
            <legend className="sr-only">{t("admin.shop.settings.title")}</legend>

            <Stack gap={6}>
              <FormField
                id="shop-name"
                label={t("admin.shop.field.name")}
                hint={nameHint}
                error={errors.name}
              >
                <input
                  id="shop-name"
                  name="name"
                  type="text"
                  autoComplete="organization"
                  maxLength={80}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name) {
                      setErrors((current) => ({ ...current, name: undefined }));
                    }
                  }}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={fieldDescribedBy("shop-name", nameHint, errors.name)}
                  className={fieldControlClass}
                />
              </FormField>

              <FormField
                id="shop-slug"
                label={t("admin.shop.field.slug")}
                hint={slugHint}
                error={errors.slug}
              >
                <input
                  id="shop-slug"
                  name="slug"
                  type="text"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={40}
                  value={slug}
                  onChange={(event) => {
                    setSlug(event.target.value.toLowerCase());
                    if (errors.slug) {
                      setErrors((current) => ({ ...current, slug: undefined }));
                    }
                  }}
                  aria-invalid={errors.slug ? true : undefined}
                  aria-describedby={fieldDescribedBy("shop-slug", slugHint, errors.slug)}
                  className={cn(fieldControlClass, "font-mono")}
                />
              </FormField>

              <FormField
                id="shop-description"
                label={t("admin.shop.field.description")}
                hint={descriptionHint}
                error={errors.description}
              >
                <textarea
                  id="shop-description"
                  name="description"
                  rows={5}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    if (errors.description) {
                      setErrors((current) => ({ ...current, description: undefined }));
                    }
                  }}
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={fieldDescribedBy(
                    "shop-description",
                    descriptionHint,
                    errors.description,
                  )}
                  className={cn(fieldControlClass, "min-h-36 resize-y")}
                />
              </FormField>

              <FormError message={formError} />

              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto"
                disabled={busy || blocked}
              >
                {saveMutation.isPending
                  ? t("admin.shop.settings.saving")
                  : t("admin.shop.settings.save")}
              </Button>
            </Stack>
          </fieldset>
        </Card>

        <Card as="section" className="mt-6" aria-labelledby="shop-delivery-title">
          <h2 id="shop-delivery-title" className="font-display text-2xl uppercase">
            {t("admin.shop.delivery.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {t("admin.shop.delivery.intro")}
          </p>

          {selectedCity ? (
            <p className="mt-4 border-l-[3px] border-accent-green pl-2 text-sm font-semibold">
              {t("admin.shop.delivery.citySelected", { city: selectedCity.name })}
            </p>
          ) : (
            <p className="mt-4 border-l-[3px] border-accent-orange pl-2 text-sm font-semibold leading-relaxed">
              {t("admin.shop.delivery.cityMissing")}
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <FormField
              id="shop-delivery-city-search"
              label={t("admin.shop.delivery.citySearch")}
              hint={citySearchHint}
            >
              <input
                id="shop-delivery-city-search"
                name="cityQuery"
                type="search"
                autoComplete="off"
                value={cityQuery}
                onChange={(event) => setCityQuery(event.target.value)}
                aria-describedby={fieldDescribedBy("shop-delivery-city-search", citySearchHint)}
                className={fieldControlClass}
                disabled={blocked}
              />
            </FormField>

            <FormField
              id="shop-delivery-city"
              label={t("admin.shop.delivery.cityLabel")}
              hint={cityHint}
            >
              <select
                id="shop-delivery-city"
                name="cdekCityCode"
                value={selectedCity === null ? "" : String(selectedCity.code)}
                onChange={(event) => {
                  const code = Number(event.target.value);
                  const city = cityResults.find((item) => item.code === code);
                  if (!city) {
                    return;
                  }
                  if (city.code !== selectedCity?.code) {
                    setPointCode("");
                  }
                  setSelectedCity(city);
                  setDeliveryError(null);
                  setPointInvalid(false);
                }}
                aria-describedby={fieldDescribedBy("shop-delivery-city", cityHint)}
                className={fieldControlClass}
                disabled={blocked || (selectedCity === null && cityResults.length === 0)}
              >
                {selectedCity === null ? (
                  <option value="">
                    {citiesQuery.isFetching
                      ? t("admin.shop.delivery.cityStatus.searching")
                      : t("admin.shop.delivery.cityPlaceholder")}
                  </option>
                ) : null}
                {selectedCityMissing && selectedCity ? (
                  <option value={selectedCity.code}>{selectedCity.name}</option>
                ) : null}
                {cityResults.map((city) => (
                  <option key={city.code} value={city.code}>
                    {city.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <p aria-live="polite" className="mt-3 text-sm leading-relaxed text-ink/70">
            {cityStatus}
          </p>

          {citiesQuery.isError ? (
            <div role="alert" className="mt-3 border-[3px] border-ink p-3">
              <p className="text-sm font-semibold">
                {deliveryLookupErrorMessage(citiesQuery.error, "cities", t)}
              </p>
              <button
                type="button"
                onClick={() => void citiesQuery.refetch()}
                className="mt-2 inline-flex min-h-11 items-center font-mono text-[10px] uppercase underline decoration-[3px] underline-offset-4"
              >
                {t("admin.shop.delivery.retryCities")}
              </button>
            </div>
          ) : null}

          {selectedCity ? (
            <div className="mt-6">
              <FormField
                id="shop-delivery-point"
                label={t("admin.shop.delivery.pointLabel")}
                hint={t("admin.shop.delivery.pointHint")}
              >
                <select
                  id="shop-delivery-point"
                  name="cdekShipmentPoint"
                  value={effectivePointCode}
                  onChange={(event) => {
                    setPointCode(event.target.value);
                    setPointInvalid(false);
                    setDeliveryError(null);
                  }}
                  aria-invalid={pointInvalid ? true : undefined}
                  aria-describedby="shop-delivery-point-hint shop-delivery-error"
                  className={fieldControlClass}
                  disabled={blocked || pointsQuery.isPending || pointsQuery.isError}
                >
                  <option value="">
                    {pointsQuery.isFetching
                      ? t("admin.shop.delivery.pointsLoading")
                      : t("admin.shop.delivery.pointPlaceholder")}
                  </option>
                  {savedPointFallback ? (
                    <option value={pointCode}>
                      {t("admin.shop.delivery.savedPoint", { code: pointCode })}
                    </option>
                  ) : null}
                  {points.map((point) => (
                    <option key={point.code} value={point.code}>
                      {point.name} — {point.address}
                    </option>
                  ))}
                </select>
              </FormField>

              {savedPointUnavailable ? (
                <p
                  role="alert"
                  className="mt-3 border-l-[3px] border-accent-orange pl-2 text-sm font-semibold leading-relaxed"
                >
                  {t("admin.shop.delivery.savedPointUnavailable", { code: pointCode })}
                </p>
              ) : null}

              <p aria-live="polite" className="mt-3 text-sm leading-relaxed text-ink/70">
                {pointsStatus}
              </p>

              {pointsQuery.isError ? (
                <div role="alert" className="mt-3 border-[3px] border-ink p-3">
                  <p className="text-sm font-semibold">
                    {deliveryLookupErrorMessage(pointsQuery.error, "points", t)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void pointsQuery.refetch()}
                    className="mt-2 inline-flex min-h-11 items-center font-mono text-[10px] uppercase underline decoration-[3px] underline-offset-4"
                  >
                    {t("admin.shop.delivery.retryPoints")}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-4 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={handleSaveDelivery}
              disabled={!deliveryDirty || deliveryMutation.isPending || blocked}
            >
              {deliveryMutation.isPending
                ? t("admin.shop.delivery.saving")
                : t("admin.shop.delivery.save")}
            </Button>
            {selectedCity ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setSelectedCity(null);
                  setPointCode("");
                  setPointInvalid(false);
                  setDeliveryError(null);
                }}
                disabled={deliveryMutation.isPending || blocked}
              >
                {t("admin.shop.delivery.removeCity")}
              </Button>
            ) : null}
          </div>

          <div id="shop-delivery-error" className="mt-4">
            <FormError message={deliveryError} />
          </div>
        </Card>
      </GridColumn>

      <Sidebar>
        <Stack gap={4}>
          <Card as="section" aria-labelledby="shop-status-title">
            <h2 id="shop-status-title" className="font-mono text-[10px] uppercase tracking-[0.2em]">
              {t("admin.shop.status.title")}
            </h2>
            <div className="mt-4">
              <ShopStatusBadge status={shop.status} />
            </div>
            <p className="mt-4 text-sm leading-relaxed">{statusCopy}</p>

            <FormError message={statusError} />

            {isDirty && !blocked ? (
              <output className="mt-4 block text-sm font-semibold">
                {t("admin.shop.status.saveFirst")}
              </output>
            ) : null}

            <div className="mt-6 flex flex-col gap-4">
              {shop.status === "draft" ? (
                <Button
                  type="button"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusError(null);
                    statusMutation.mutate("published");
                  }}
                  disabled={statusLocked}
                >
                  {publishPending
                    ? t("admin.shop.status.publishing")
                    : t("admin.shop.status.publish")}
                </Button>
              ) : null}

              {shop.status === "published" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusError(null);
                    statusMutation.mutate("draft");
                  }}
                  disabled={statusLocked}
                >
                  {unpublishPending
                    ? t("admin.shop.status.unpublishing")
                    : t("admin.shop.status.unpublish")}
                </Button>
              ) : null}
            </div>
          </Card>

          <SellerPaymentsCard />

          <Card as="section" aria-labelledby="shop-public-title">
            <h2 id="shop-public-title" className="font-mono text-[10px] uppercase tracking-[0.2em]">
              {t("admin.shop.public.title")}
            </h2>
            <p className="mt-4 break-all font-mono text-xs">/shops/{shop.slug}</p>
            {shop.status === "published" ? (
              <Link
                to={`/shops/${shop.slug}`}
                className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-[10px] uppercase underline decoration-[3px] underline-offset-4 hover:text-accent-red-text"
              >
                {t("admin.shop.public.open")}
                <ExternalLink aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-ink/70">
                {t("admin.shop.public.hint")}
              </p>
            )}
          </Card>
        </Stack>
      </Sidebar>
    </Grid>
  );
}

import {
  DELIVERY_CARRIER_MAX_LENGTH,
  DELIVERY_TRACK_NUMBER_MAX_LENGTH,
  DeliveryManualTrackSchema,
  MANUAL_EVIDENCE_CONTENT_TYPES,
  MANUAL_EVIDENCE_FILE_MAX_BYTES,
  formatRubles,
  kopecks,
  type DeliverySnapshot,
  type ManualEvidenceUploadRequest,
  type OrderStatus,
  type OrderStatusEvent,
  type SellerDeliveryResponse,
} from "@localhand/shared";
import { Button } from "@localhand/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ApiError,
  createSellerShipment,
  deliverSellerOrder,
  putManualEvidenceFile,
  requestManualEvidenceUpload,
  saveSellerManualTrack,
  shipSellerOrder,
} from "../../lib/api.js";
import { isManualEvidenceFilesEnabled, isSellerDeliverActionsEnabled } from "../../lib/features.js";
import {
  sellerKeys,
  useSellerDeliveryTariffsQuery,
  useSellerOrderDeliveryQuery,
  useSellerOrderEventsQuery,
} from "../../lib/queries.js";
import { SELLER_ACK_POLICY } from "../../lib/terms.js";
import { fieldControlClass, fieldDescribedBy, FormError, FormField } from "../FormField.js";
import { Card } from "../layout/index.js";
import { deliveryStatusLabel } from "../orders/DeliverySummaryCard.js";
import { orderStatusLabel } from "../orders/order-status.js";
import { SessionExpiredState } from "./SessionExpiredState.js";

type Translate = ReturnType<typeof useTranslation>["t"];

function conflictMessage(code: string, t: Translate): string | null {
  switch (code) {
    case "delivery_tariff_mismatch":
      return t("admin.delivery.conflict.tariffMismatch");
    case "delivery_not_paid":
      return t("admin.delivery.notPaid");
    case "delivery_snapshot_missing":
      return t("admin.delivery.conflict.snapshotMissing");
    case "delivery_dimensions_missing":
      return t("admin.delivery.conflict.dimensionsMissing");
    case "delivery_already_created":
    case "delivery_already_exists":
      return t("admin.delivery.conflict.alreadyCreated");
    default:
      return null;
  }
}

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short",
});
const formatDate = (value: string) => dateFormatter.format(new Date(value));
const toHex = (digest: ArrayBuffer): string =>
  [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
const sha256Hex = async (value: string): Promise<string> =>
  toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
const sha256FileHex = async (file: File): Promise<string> =>
  toHex(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
const periodLabel = (min: number | null, max: number | null, t: Translate) => {
  const single = max ?? min;
  if (single === null) return null;
  return min !== null && max !== null && min !== max
    ? t("delivery.period.range", { min, max })
    : t("delivery.period.days", { count: single });
};
const dtClass = "font-mono text-[10px] uppercase tracking-wide text-ink/60";
const itemClass =
  "flex flex-wrap items-baseline justify-between gap-2 border-t-[3px] border-ink/20 pt-2";

function errorMessage(error: unknown, fallback: string, t: Translate): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("admin.delivery.error.notFound");
  if (error.status === 502) return t("admin.delivery.error.providerUnavailable");
  return conflictMessage(error.code, t) ?? fallback;
}

function shipErrorMessage(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) return t("admin.ship.error");
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("admin.delivery.error.notFound");
  if (error.status === 429) return t("admin.ship.error.rateLimited");
  switch (error.code) {
    case "track_mismatch":
      return t("admin.ship.error.trackMismatch");
    case "shipment_required":
      return t("admin.ship.error.shipmentRequired");
    case "order_not_paid":
      return t("admin.ship.error.notPaid");
    case "delivery_not_in_transit":
      return t("admin.ship.error.notInTransit");
    case "invalid_order_transition":
      return t("order.lifecycle.conflict");
    default:
      return t("admin.ship.error");
  }
}

function deliverErrorMessage(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) return t("admin.deliver.error");
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("admin.delivery.error.notFound");
  if (error.status === 429) return t("order.lifecycle.rateLimitedAction");
  switch (error.code) {
    case "delivery_not_delivered":
      return t("admin.deliver.error.notDelivered");
    case "order_not_shipped":
      return t("admin.deliver.error.orderNotShipped");
    case "shipment_required":
      return t("admin.deliver.error.shipmentRequired");
    case "acknowledgment_required":
      return t("admin.deliver.error.acknowledgmentRequired");
    case "manual_evidence_required":
      return t("admin.deliver.error.manualEvidenceRequired");
    case "manual_evidence_invalid":
      return t("admin.deliver.error.manualEvidenceInvalid");
    case "manual_evidence_files_disabled":
      return t("admin.deliver.manual.error.filesDisabled");
    case "evidence_upload_failed":
      return t("admin.deliver.manual.error.upload");
    case "manual_delivery_disabled":
      return t("admin.deliver.error.manualDisabled");
    case "invalid_order_transition":
      return t("order.lifecycle.conflict");
    default:
      return t("admin.deliver.error");
  }
}

function actorLabel(actorRole: OrderStatusEvent["actorRole"], t: Translate): string {
  return actorRole === "seller"
    ? t("order.lifecycle.actor.seller")
    : t("order.lifecycle.actor.buyer");
}

function SellerOrderHistory({ orderId }: { orderId: number }) {
  const { t } = useTranslation();
  const headingId = `seller-order-history-${orderId}`;
  const eventsQuery = useSellerOrderEventsQuery(orderId);
  const unauthorized = eventsQuery.error instanceof ApiError && eventsQuery.error.status === 401;
  const rateLimited = eventsQuery.error instanceof ApiError && eventsQuery.error.status === 429;

  return (
    <section className="mt-6 border-t-[3px] border-ink pt-4" aria-labelledby={headingId}>
      <h3 id={headingId} className="font-mono text-[10px] uppercase tracking-[0.18em]">
        {t("order.lifecycle.title")}
      </h3>
      {unauthorized ? <SessionExpiredState next={`/admin/orders/${orderId}`} /> : null}
      {eventsQuery.isPending ? (
        <output aria-live="polite" className="mt-3 block text-sm">
          {t("order.lifecycle.loading")}
        </output>
      ) : null}
      {eventsQuery.isError && !unauthorized ? (
        <div className="mt-3 text-sm leading-relaxed" aria-live="polite">
          <p>{rateLimited ? t("order.lifecycle.rateLimited") : t("order.lifecycle.error")}</p>
          <button
            type="button"
            className="mt-2 underline decoration-[3px] underline-offset-4"
            onClick={() => void eventsQuery.refetch()}
          >
            {t("common.retry")}
          </button>
        </div>
      ) : null}
      {eventsQuery.isSuccess ? (
        eventsQuery.data.events.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed" aria-live="polite">
            {t("order.lifecycle.empty")}
          </p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2 text-sm" aria-live="polite">
            {eventsQuery.data.events.map((event, index) => (
              <li
                key={`${event.toStatus}-${index}`}
                className="border-t-[3px] border-ink/15 pt-2 first:border-t-0 first:pt-0"
              >
                <p className="font-semibold">
                  {t("order.lifecycle.event", {
                    from: orderStatusLabel(event.fromStatus),
                    to: orderStatusLabel(event.toStatus),
                  })}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-ink/60">
                  {actorLabel(event.actorRole, t)} ·{" "}
                  <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
                </p>
              </li>
            ))}
          </ol>
        )
      ) : null}
    </section>
  );
}

type ManualFieldErrors = {
  carrier?: string;
  trackNumber?: string;
};

type EvidenceKind = "track" | ManualEvidenceUploadRequest["type"];
type ManualDeliverMutationInput =
  | { kind: "track"; evidenceRef: string }
  | { kind: "file"; evidenceType: Exclude<EvidenceKind, "track">; file: File };

function validateEvidenceFile(file: File, t: Translate): string | null {
  if (!(MANUAL_EVIDENCE_CONTENT_TYPES as readonly string[]).includes(file.type)) {
    return t("admin.deliver.manual.file.type");
  }
  if (file.size === 0) {
    return t("admin.deliver.manual.file.empty");
  }
  if (file.size > MANUAL_EVIDENCE_FILE_MAX_BYTES) {
    return t("admin.deliver.manual.file.size");
  }
  return null;
}

function validateManualTrack(
  input: {
    carrier: string;
    trackNumber: string;
  },
  t: Translate,
):
  | { data: { carrier: string; trackNumber: string }; errors?: undefined }
  | { data?: undefined; errors: ManualFieldErrors } {
  const result = DeliveryManualTrackSchema.safeParse(input);
  if (result.success) {
    return { data: result.data };
  }

  const errors: ManualFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if ((field !== "carrier" && field !== "trackNumber") || errors[field] !== undefined) {
      continue;
    }
    errors[field] =
      issue.message === "invalid_track_number"
        ? t("admin.delivery.manual.trackInvalid")
        : field === "carrier"
          ? t("admin.delivery.manual.carrierRequired")
          : t("admin.delivery.manual.trackRequired");
  }
  return { errors };
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className={dtClass}>{label}</dt>
      <dd className="mt-1 break-words leading-relaxed">{children}</dd>
    </div>
  );
}

export function AdminDeliveryCard({
  orderId,
  orderStatus,
  delivery,
}: {
  orderId: number;
  orderStatus: OrderStatus;
  delivery: DeliverySnapshot | null;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const headingId = useId();
  const manualHeadingId = useId();
  const carrierFieldId = useId();
  const trackFieldId = useId();
  const shipHeadingId = useId();
  const shipTrackFieldId = useId();
  const shipHintId = useId();
  const deliverHeadingId = useId();
  const deliverHintId = useId();
  const deliverEvidenceFieldId = useId();
  const deliverFileFieldId = useId();
  const evidenceTypeLabelId = useId();
  const deliverAckHintId = useId();
  const carrierInputRef = useRef<HTMLInputElement>(null);
  const trackInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ackInputRef = useRef<HTMLInputElement>(null);
  const deliverNoticeRef = useRef<HTMLOutputElement>(null);
  const sellerDeliverEnabled = isSellerDeliverActionsEnabled();
  const filesEnabled = isManualEvidenceFilesEnabled();
  const paid = orderStatus === "paid";
  const deliveryQuery = useSellerOrderDeliveryQuery(
    orderId,
    delivery !== null && (paid || (sellerDeliverEnabled && orderStatus === "shipped")),
  );
  const [tariffsRequested, setTariffsRequested] = useState(false);
  const tariffsQuery = useSellerDeliveryTariffsQuery(orderId, tariffsRequested);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [carrier, setCarrier] = useState("");
  const [trackNumber, setTrackNumber] = useState("");
  const [manualFieldErrors, setManualFieldErrors] = useState<ManualFieldErrors>({});
  const [manualBlocked, setManualBlocked] = useState(false);
  const [shipTrackDraft, setShipTrackDraft] = useState<string | null>(null);
  const [shipError, setShipError] = useState<string | null>(null);
  const [shipNotice, setShipNotice] = useState<string | null>(null);
  const [deliverError, setDeliverError] = useState<string | null>(null);
  const [deliverNotice, setDeliverNotice] = useState<string | null>(null);
  const [deliverSucceeded, setDeliverSucceeded] = useState(false);
  const [deliverAcknowledged, setDeliverAcknowledged] = useState(false);
  const [evidenceKind, setEvidenceKind] = useState<EvidenceKind>("track");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (deliverNotice !== null) {
      deliverNoticeRef.current?.focus();
    }
  }, [deliverNotice]);

  const liveDelivery = paid || (sellerDeliverEnabled && orderStatus === "shipped");
  const current = liveDelivery ? (deliveryQuery.data?.delivery ?? delivery) : delivery;
  const events = [...(deliveryQuery.data?.events ?? [])].sort(
    (left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt),
  );
  const queryError = deliveryQuery.isError ? deliveryQuery.error : null;
  const sessionExpired =
    (queryError instanceof ApiError && queryError.status === 401) ||
    actionError === t("common.sessionExpired.inline") ||
    shipError === t("common.sessionExpired.inline") ||
    deliverError === t("common.sessionExpired.inline") ||
    (tariffsQuery.error instanceof ApiError && tariffsQuery.error.status === 401);
  const notFound = queryError instanceof ApiError && queryError.status === 404;
  const quota = tariffsQuery.data;
  const paidName = quota?.tariffs.find(
    (tariff) => tariff.tariffCode === quota.paid.tariffCode,
  )?.tariffName;
  const manualCurrent = current?.provider === "manual";
  const manualVisible =
    manualCurrent && current.status !== "canceled" && current.status !== "failed";
  const manualReady = manualVisible && current.trackNumber !== null;
  const cdekVisible =
    current?.provider === "cdek" &&
    (current.status === "created" ||
      current.status === "in_transit" ||
      current.status === "delivered");
  const cdekReady =
    current?.provider === "cdek" &&
    (current.status === "in_transit" || current.status === "delivered");
  const shipTrackValue = shipTrackDraft ?? current?.trackNumber ?? "";
  const canShip =
    paid &&
    current !== null &&
    !sessionExpired &&
    (manualReady ? shipTrackValue.trim().length > 0 : cdekReady);
  const showShip =
    paid && current !== null && !sessionExpired && !notFound && (manualVisible || cdekVisible);
  const shipHint = manualCurrent ? t("admin.ship.withoutTrack") : t("admin.ship.cdekNotInTransit");

  const createMutation = useMutation({
    mutationFn: (tariffCode: string) => createSellerShipment(orderId, tariffCode),
    onSuccess: (data) => {
      setActionError(null);
      queryClient.setQueryData<SellerDeliveryResponse>(
        sellerKeys.delivery(orderId),
        (previous) => ({ delivery: data.delivery, events: previous?.events ?? [] }),
      );
      const track = data.delivery.trackNumber;
      setNotice(
        track === null
          ? t("admin.delivery.notice.created")
          : t("admin.delivery.notice.createdWithTrack", { track }),
      );
      void deliveryQuery.refetch();
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.code === "delivery_already_created" || error.code === "delivery_already_exists")
      ) {
        setActionError(null);
        setNotice(t("admin.delivery.notice.alreadyExistsRefreshing"));
        void deliveryQuery.refetch();
        return;
      }
      setNotice(null);
      setActionError(errorMessage(error, t("admin.delivery.error.create"), t));
    },
  });

  const manualMutation = useMutation({
    mutationFn: (input: { carrier: string; trackNumber: string }) =>
      saveSellerManualTrack(orderId, input),
    onSuccess: (data) => {
      setNotice(t("admin.delivery.manual.saved"));
      setActionError(null);
      setManualFieldErrors({});
      queryClient.setQueryData<SellerDeliveryResponse>(
        sellerKeys.delivery(orderId),
        (previous) => ({ delivery: data.delivery, events: previous?.events ?? [] }),
      );
      void deliveryQuery.refetch();
    },
    onError: (error) => {
      setNotice(null);
      if (
        error instanceof ApiError &&
        (error.code === "delivery_already_exists" || error.code === "delivery_already_created")
      ) {
        setManualBlocked(true);
        setActionError(t("admin.delivery.manual.error.alreadyExists"));
        if (delivery !== null) {
          void deliveryQuery.refetch();
        }
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setManualBlocked(true);
        setActionError(t("admin.delivery.error.notFound"));
        return;
      }
      setActionError(errorMessage(error, t("admin.delivery.error.manual"), t));
    },
  });

  const shipMutation = useMutation({
    mutationFn: (trackNumberForShip: string | undefined) =>
      shipSellerOrder(orderId, trackNumberForShip),
    onSuccess: (data) => {
      setShipError(null);
      setShipNotice(t("admin.ship.success"));
      queryClient.setQueryData(sellerKeys.order(orderId), data);
      const shippedDelivery = data.order.delivery;
      if (shippedDelivery !== null) {
        queryClient.setQueryData<SellerDeliveryResponse>(
          sellerKeys.delivery(orderId),
          (previous) => ({
            delivery: shippedDelivery,
            events: previous?.events ?? [],
          }),
        );
      }
      void queryClient.invalidateQueries({ queryKey: sellerKeys.orders });
      void queryClient.invalidateQueries({ queryKey: sellerKeys.events(orderId) });
      void queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(orderId) });
    },
    onError: (error) => {
      setShipNotice(null);
      setShipError(shipErrorMessage(error, t));
      if (error instanceof ApiError && (error.status === 409 || error.status === 429)) {
        void queryClient.invalidateQueries({ queryKey: sellerKeys.order(orderId) });
        void queryClient.invalidateQueries({ queryKey: sellerKeys.events(orderId) });
        void queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(orderId) });
      }
    },
  });

  const deliverMutation = useMutation({
    mutationFn: async (input: ManualDeliverMutationInput | null) => {
      if (input === null) {
        return deliverSellerOrder(orderId);
      }
      if (input.kind === "file") {
        setUploading(true);
        try {
          const evidenceSha256 = await sha256FileHex(input.file);
          const upload = await requestManualEvidenceUpload(orderId, {
            type: input.evidenceType,
            contentType: input.file.type as ManualEvidenceUploadRequest["contentType"],
            sizeBytes: input.file.size,
          }).catch((error: unknown) => {
            if (!(error instanceof ApiError)) throw error;
            const code =
              error.code === "manual_evidence_files_disabled"
                ? error.code
                : "evidence_upload_failed";
            throw new ApiError(error.status, code);
          });
          await putManualEvidenceFile(upload.uploadUrl, input.file);
          setUploading(false);
          return await deliverSellerOrder(orderId, {
            evidenceType: input.evidenceType,
            evidenceRef: upload.storageKey,
            evidenceSha256,
            sellerAcknowledged: true,
            termsVersion: SELLER_ACK_POLICY.version,
            termsHash: SELLER_ACK_POLICY.hash,
          });
        } finally {
          setUploading(false);
        }
      }
      return deliverSellerOrder(orderId, {
        evidenceType: "track",
        evidenceRef: input.evidenceRef,
        evidenceSha256: await sha256Hex(input.evidenceRef),
        sellerAcknowledged: true,
        termsVersion: SELLER_ACK_POLICY.version,
        termsHash: SELLER_ACK_POLICY.hash,
      });
    },
    onSuccess: async (data) => {
      setDeliverError(null);
      setDeliverSucceeded(true);
      setDeliverNotice(t("admin.deliver.success"));
      queryClient.setQueryData(sellerKeys.order(orderId), data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: sellerKeys.order(orderId) }),
        queryClient.invalidateQueries({ queryKey: sellerKeys.events(orderId) }),
        queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(orderId) }),
      ]);
    },
    onError: (error) => {
      setDeliverNotice(null);
      setDeliverError(deliverErrorMessage(error, t));
      if (error instanceof ApiError && (error.status === 409 || error.status === 429)) {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: sellerKeys.order(orderId) }),
          queryClient.invalidateQueries({ queryKey: sellerKeys.events(orderId) }),
          queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(orderId) }),
        ]);
      }
    },
  });

  const deliverCdek =
    sellerDeliverEnabled &&
    orderStatus === "shipped" &&
    !sessionExpired &&
    !notFound &&
    !deliverSucceeded &&
    current?.provider === "cdek" &&
    (current.status === "created" ||
      current.status === "in_transit" ||
      current.status === "delivered");
  const deliverManual =
    sellerDeliverEnabled &&
    orderStatus === "shipped" &&
    !sessionExpired &&
    !notFound &&
    !deliverSucceeded &&
    current?.provider === "manual" &&
    current.status === "seller_reported" &&
    current.trackNumber !== null;
  const deliverVisible = deliverCdek || deliverManual;
  const deliverReady = deliverCdek && current?.status === "delivered";
  const fileEvidenceType = evidenceKind === "track" ? null : evidenceKind;
  const evidenceKindOptions = [
    { value: "track" as const, label: t("admin.deliver.manual.type.track") },
    { value: "receipt" as const, label: t("admin.deliver.manual.type.receipt") },
    { value: "photo" as const, label: t("admin.deliver.manual.type.photo") },
  ];
  const deliverManualReady =
    deliverManual && deliverAcknowledged && (fileEvidenceType === null || evidenceFile !== null);
  const deliverAckHint = deliverManualReady
    ? t("admin.deliver.manual.ready")
    : deliverAcknowledged && fileEvidenceType !== null && evidenceFile === null
      ? t("admin.deliver.manual.file.required")
      : t("admin.deliver.manual.ackHint");
  const deliverPendingLabel = uploading
    ? t("admin.deliver.manual.file.uploading")
    : t("admin.deliver.pending");

  const track =
    current !== null && current.trackNumber !== null
      ? `${current.carrier ?? t("delivery.carrierFallback")} · ${current.trackNumber}`
      : null;
  const showQuoted = paid && current?.status === "quoted" && !sessionExpired && !notFound;
  const showEvents = paid && current !== null && current.status !== "quoted";
  const canRefresh = current?.status === "created" || current?.status === "in_transit";
  const period = current === null ? null : periodLabel(current.periodMin, current.periodMax, t);
  const requestTariffs = () =>
    tariffsRequested ? void tariffsQuery.refetch() : setTariffsRequested(true);
  const chooseEvidenceKind = (kind: EvidenceKind) => {
    if (deliverMutation.isPending || kind === evidenceKind) return;
    setEvidenceKind(kind);
    setEvidenceFile(null);
    setFileError(null);
    setDeliverError(null);
    setDeliverNotice(null);
  };
  const chooseEvidenceFile = (file: File | null) => {
    if (deliverMutation.isPending) return;
    if (file === null) {
      setEvidenceFile(null);
      setFileError(null);
      return;
    }
    const error = validateEvidenceFile(file, t);
    setEvidenceFile(error === null ? file : null);
    setFileError(error);
  };
  const manualAvailable =
    paid &&
    !sessionExpired &&
    !notFound &&
    !manualBlocked &&
    (current === null ||
      (current.providerOrderId === null &&
        current.status !== "manual" &&
        current.trackNumber === null));

  return (
    <Card as="section" aria-labelledby={headingId}>
      <h2 id={headingId} className="font-mono text-[10px] uppercase tracking-[0.2em]">
        {t("delivery.title")}
      </h2>

      {current === null && paid ? (
        <>
          <p className="mt-4 text-sm leading-relaxed">{t("delivery.missing")}</p>
          <p className="mt-2 text-xs leading-relaxed text-ink/60">
            {t("admin.delivery.manualUnavailableHint")}
          </p>
        </>
      ) : null}

      {current === null ? null : (
        <>
          <div className="mt-4" aria-live="polite">
            <span className="inline-flex min-h-9 shrink-0 items-center gap-2 border-[3px] border-ink bg-paper px-3 font-mono text-[10px] uppercase tracking-[0.18em]">
              <span aria-hidden="true" className="size-2.5 bg-ink/40" />
              {deliveryStatusLabel(current.status)}
            </span>
          </div>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <Row label={t("delivery.city")}>{current.cityName}</Row>
            <Row label={t("delivery.point.seller")}>{current.pointAddress}</Row>
            <Row label={t("delivery.recipient")}>{current.recipientName}</Row>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className={dtClass}>{t("delivery.price")}</dt>
              <dd className="font-mono text-sm font-semibold tabular-nums">
                {formatRubles(kopecks(current.priceKopecks))}
              </dd>
            </div>
            {current.tariffName === null ? null : (
              <Row label={t("delivery.tariff")}>{current.tariffName}</Row>
            )}
            {period === null ? null : <Row label={t("delivery.period")}>{period}</Row>}
            {track === null ? null : <Row label={t("delivery.track")}>{track}</Row>}
          </dl>
        </>
      )}

      {showShip ? (
        <section className="mt-6 border-t-[3px] border-ink pt-4" aria-labelledby={shipHeadingId}>
          <h3 id={shipHeadingId} className="font-mono text-[10px] uppercase tracking-[0.18em]">
            {t("admin.ship.title")}
          </h3>
          {manualCurrent ? (
            <FormField
              id={shipTrackFieldId}
              label={t("admin.ship.track")}
              hint={t("admin.ship.trackHint")}
            >
              <input
                id={shipTrackFieldId}
                name="shipTrackNumber"
                type="text"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                maxLength={DELIVERY_TRACK_NUMBER_MAX_LENGTH}
                key={`ship-${orderId}-${current?.trackNumber ?? ""}`}
                defaultValue={current?.trackNumber ?? ""}
                onChange={(event) => {
                  setShipTrackDraft(event.target.value);
                  setShipError(null);
                }}
                aria-describedby={fieldDescribedBy(shipTrackFieldId, t("admin.ship.trackHint"))}
                className={fieldControlClass}
              />
            </FormField>
          ) : null}
          {canShip ? null : (
            <p id={shipHintId} className="text-sm leading-relaxed text-ink/70">
              {shipHint}
            </p>
          )}
          <Button
            type="button"
            className="mt-3 w-full"
            onClick={() => {
              if (!canShip || shipMutation.isPending) return;
              setShipError(null);
              setShipNotice(null);
              shipMutation.mutate(manualCurrent ? shipTrackValue.trim() : undefined);
            }}
            disabled={shipMutation.isPending}
            aria-disabled={!canShip || shipMutation.isPending}
            aria-describedby={!canShip ? shipHintId : undefined}
          >
            {shipMutation.isPending ? t("admin.ship.pending") : t("admin.ship.action")}
          </Button>
          {shipError === null || sessionExpired ? null : <FormError message={shipError} />}
        </section>
      ) : null}

      {shipNotice === null ? null : (
        <output aria-live="polite" className="mt-4 block text-sm font-semibold">
          {shipNotice}
        </output>
      )}

      {deliverVisible ? (
        <section className="mt-6 border-t-[3px] border-ink pt-4" aria-labelledby={deliverHeadingId}>
          <h3 id={deliverHeadingId} className="font-mono text-[10px] uppercase tracking-[0.18em]">
            {t("admin.deliver.title")}
          </h3>
          {deliverManual ? (
            <>
              <fieldset className="mt-3">
                <legend className="font-mono text-[11px] uppercase tracking-[0.18em]">
                  {t("admin.deliver.manual.evidenceTitle")}
                </legend>
                {filesEnabled ? (
                  <div className="mt-3">
                    <p
                      id={evidenceTypeLabelId}
                      className="font-mono text-[11px] uppercase tracking-[0.18em]"
                    >
                      {t("admin.deliver.manual.typeTitle")}
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby={evidenceTypeLabelId}
                      className="mt-2 flex flex-wrap gap-x-5 gap-y-2"
                    >
                      {evidenceKindOptions.map(({ value, label }) => (
                        <label
                          key={value}
                          className="flex min-h-11 items-center gap-2 text-sm leading-relaxed"
                        >
                          <input
                            type="radio"
                            name={`deliverEvidenceKind-${orderId}`}
                            value={value}
                            checked={evidenceKind === value}
                            disabled={deliverMutation.isPending}
                            onChange={() => chooseEvidenceKind(value)}
                            className="size-5 shrink-0 accent-accent-red"
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ) : null}
                {fileEvidenceType === null ? (
                  <div className="mt-3">
                    <FormField
                      id={deliverEvidenceFieldId}
                      label={t("admin.delivery.manual.track")}
                      hint={t("admin.deliver.manual.evidenceHint")}
                    >
                      <input
                        id={deliverEvidenceFieldId}
                        name="deliverTrackNumber"
                        type="text"
                        readOnly
                        value={current?.trackNumber ?? ""}
                        aria-describedby={fieldDescribedBy(
                          deliverEvidenceFieldId,
                          t("admin.deliver.manual.evidenceHint"),
                        )}
                        className={fieldControlClass}
                      />
                    </FormField>
                  </div>
                ) : (
                  <div className="mt-3" aria-live="polite">
                    <FormField
                      id={deliverFileFieldId}
                      label={t("admin.deliver.manual.file.label")}
                      hint={t("admin.deliver.manual.file.hint")}
                      error={fileError}
                    >
                      <input
                        ref={fileInputRef}
                        key={evidenceKind}
                        id={deliverFileFieldId}
                        name="deliverEvidenceFile"
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        disabled={deliverMutation.isPending}
                        onChange={(event) => chooseEvidenceFile(event.target.files?.[0] ?? null)}
                        aria-invalid={fileError ? true : undefined}
                        aria-describedby={fieldDescribedBy(
                          deliverFileFieldId,
                          t("admin.deliver.manual.file.hint"),
                          fileError,
                        )}
                        className={fieldControlClass}
                      />
                    </FormField>
                  </div>
                )}
              </fieldset>
              <fieldset className="mt-4">
                <legend className="font-mono text-[11px] uppercase tracking-[0.18em]">
                  {t("admin.deliver.manual.ackTitle")}
                </legend>
                <label className="mt-3 flex items-start gap-3 text-sm leading-relaxed">
                  <input
                    ref={ackInputRef}
                    type="checkbox"
                    checked={deliverAcknowledged}
                    disabled={deliverMutation.isPending}
                    onChange={(event) => {
                      if (deliverMutation.isPending) return;
                      setDeliverAcknowledged(event.target.checked);
                    }}
                    aria-required="true"
                    aria-describedby={deliverAckHintId}
                    className="mt-1 size-5 shrink-0 accent-accent-red"
                  />
                  <span>{t("admin.deliver.manual.ackLabel")}</span>
                </label>
                <p
                  id={deliverAckHintId}
                  aria-live="polite"
                  className="mt-3 text-sm leading-relaxed text-ink/70"
                >
                  {deliverAckHint}
                </p>
              </fieldset>
            </>
          ) : deliverReady ? null : (
            <p id={deliverHintId} className="mt-3 text-sm leading-relaxed text-ink/70">
              {t("admin.deliver.waiting")}
            </p>
          )}
          <Button
            type="button"
            className="mt-3 w-full"
            onClick={() => {
              if (deliverMutation.isPending) return;
              if (deliverManual) {
                const acknowledged = ackInputRef.current?.checked ?? deliverAcknowledged;
                if (!acknowledged) {
                  if (deliverAcknowledged) setDeliverAcknowledged(false);
                  return;
                }
                if (fileEvidenceType !== null) {
                  if (!evidenceFile) {
                    setFileError(t("admin.deliver.manual.file.required"));
                    fileInputRef.current?.focus();
                    return;
                  }
                  setDeliverError(null);
                  setDeliverNotice(null);
                  deliverMutation.mutate({
                    kind: "file",
                    evidenceType: fileEvidenceType,
                    file: evidenceFile,
                  });
                  return;
                }
                const evidenceRef = current?.trackNumber;
                if (!evidenceRef) return;
                setDeliverError(null);
                setDeliverNotice(null);
                deliverMutation.mutate({ kind: "track", evidenceRef });
                return;
              }
              if (!deliverReady) return;
              setDeliverError(null);
              setDeliverNotice(null);
              deliverMutation.mutate(null);
            }}
            disabled={deliverMutation.isPending || (deliverManual && !deliverManualReady)}
            aria-disabled={
              deliverMutation.isPending || (deliverManual ? !deliverManualReady : !deliverReady)
            }
            aria-busy={deliverMutation.isPending}
            aria-describedby={
              deliverManual ? deliverAckHintId : deliverReady ? undefined : deliverHintId
            }
          >
            {deliverMutation.isPending ? deliverPendingLabel : t("admin.deliver.action")}
          </Button>
          <output aria-live="polite" className="sr-only">
            {deliverMutation.isPending ? deliverPendingLabel : ""}
          </output>
          {deliverError === null || sessionExpired ? null : (
            <div className="mt-3">
              <FormError message={deliverError} />
            </div>
          )}
        </section>
      ) : null}

      {deliverNotice === null ? null : (
        <output
          ref={deliverNoticeRef}
          tabIndex={-1}
          aria-live="polite"
          className="mt-4 block text-sm font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink"
        >
          {deliverNotice}
        </output>
      )}

      {orderStatus === "shipped" && !sessionExpired ? (
        <SellerOrderHistory orderId={orderId} />
      ) : null}

      {orderStatus === "new" || orderStatus === "payment_pending" ? (
        <p className="mt-4 text-sm leading-relaxed">{t("admin.delivery.notPaid")}</p>
      ) : null}

      {sessionExpired ? <SessionExpiredState next={`/admin/orders/${orderId}`} /> : null}
      {queryError !== null && !sessionExpired ? (
        <div className="mt-4 flex flex-col gap-3">
          <FormError message={errorMessage(queryError, t("admin.delivery.error.load"), t)} />
          {!(queryError instanceof ApiError && queryError.status === 404) ? (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => void deliveryQuery.refetch()}
              disabled={deliveryQuery.isFetching}
            >
              {deliveryQuery.isFetching ? t("admin.delivery.retrying") : t("common.retry")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {showQuoted ? (
        <div className="mt-4 flex flex-col gap-3">
          <Button
            variant="outline"
            className="w-full"
            onClick={requestTariffs}
            disabled={tariffsQuery.isFetching}
          >
            {tariffsQuery.isFetching
              ? t("admin.delivery.tariffs.calculating")
              : quota === undefined
                ? t("admin.delivery.tariffs.calculate")
                : t("admin.delivery.tariffs.refresh")}
          </Button>
          {tariffsQuery.isError && !sessionExpired ? (
            <FormError
              message={errorMessage(tariffsQuery.error, t("admin.delivery.error.tariffs"), t)}
            />
          ) : null}
          {quota === undefined ? null : (
            <>
              <p className="text-sm leading-relaxed">
                {t("admin.delivery.tariffs.paid")}{" "}
                {paidName ?? t("admin.delivery.tariffs.fallback")} ·{" "}
                {formatRubles(kopecks(delivery?.priceKopecks ?? quota.paid.priceKopecks))}
              </p>
              <ul
                aria-label={t("admin.delivery.tariffs.list")}
                className="flex flex-col gap-2 text-sm"
              >
                {quota.tariffs.map((tariff) => (
                  <li key={tariff.tariffCode} className={itemClass}>
                    <span className="font-semibold">{tariff.tariffName}</span>
                    <span className="font-mono text-xs">
                      {periodLabel(tariff.periodMin, tariff.periodMax, t)} ·{" "}
                      {formatRubles(kopecks(tariff.priceKopecks))}
                    </span>
                  </li>
                ))}
              </ul>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate(quota.paid.tariffCode)}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending
                  ? t("admin.delivery.create.pending")
                  : t("admin.delivery.create.action")}
              </Button>
            </>
          )}
        </div>
      ) : null}

      {manualAvailable ? (
        <form
          className="mt-6 flex flex-col gap-3 border-t-[3px] border-ink pt-4"
          aria-labelledby={manualHeadingId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (manualMutation.isPending) {
              return;
            }
            const result = validateManualTrack({ carrier, trackNumber }, t);
            if (result.data === undefined) {
              setManualFieldErrors(result.errors);
              setActionError(null);
              setNotice(null);
              (result.errors.carrier ? carrierInputRef : trackInputRef).current?.focus();
              return;
            }
            setManualFieldErrors({});
            setActionError(null);
            manualMutation.mutate(result.data);
          }}
        >
          <h3 id={manualHeadingId} className="font-mono text-[10px] uppercase tracking-[0.18em]">
            {t("admin.delivery.manual.title")}
          </h3>
          <p className="text-sm leading-relaxed text-ink/70">
            {t("admin.delivery.manual.description")}
          </p>
          {manualFieldErrors.carrier !== undefined ||
          manualFieldErrors.trackNumber !== undefined ? (
            <p role="alert" className="text-sm font-semibold">
              {t("admin.delivery.manual.fieldsError")}
            </p>
          ) : null}
          <FormField
            id={carrierFieldId}
            label={t("admin.delivery.manual.carrier")}
            error={manualFieldErrors.carrier}
          >
            <input
              ref={carrierInputRef}
              id={carrierFieldId}
              name="carrier"
              type="text"
              autoComplete="organization"
              maxLength={DELIVERY_CARRIER_MAX_LENGTH}
              value={carrier}
              onChange={(event) => {
                setCarrier(event.target.value);
                if (manualFieldErrors.carrier) {
                  setManualFieldErrors((currentErrors) => ({
                    ...currentErrors,
                    carrier: undefined,
                  }));
                }
              }}
              aria-invalid={manualFieldErrors.carrier ? true : undefined}
              aria-describedby={fieldDescribedBy(
                carrierFieldId,
                undefined,
                manualFieldErrors.carrier,
              )}
              className={fieldControlClass}
            />
          </FormField>
          <FormField
            id={trackFieldId}
            label={t("admin.delivery.manual.track")}
            hint={t("admin.delivery.manual.trackHint")}
            error={manualFieldErrors.trackNumber}
          >
            <input
              ref={trackInputRef}
              id={trackFieldId}
              name="trackNumber"
              type="text"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              maxLength={DELIVERY_TRACK_NUMBER_MAX_LENGTH}
              value={trackNumber}
              onChange={(event) => {
                setTrackNumber(event.target.value);
                if (manualFieldErrors.trackNumber) {
                  setManualFieldErrors((currentErrors) => ({
                    ...currentErrors,
                    trackNumber: undefined,
                  }));
                }
              }}
              aria-invalid={manualFieldErrors.trackNumber ? true : undefined}
              aria-describedby={fieldDescribedBy(
                trackFieldId,
                t("admin.delivery.manual.trackHint"),
                manualFieldErrors.trackNumber,
              )}
              className={fieldControlClass}
            />
          </FormField>
          <Button type="submit" className="w-full" disabled={manualMutation.isPending}>
            {manualMutation.isPending
              ? t("admin.delivery.manual.saving")
              : t("admin.delivery.manual.save")}
          </Button>
        </form>
      ) : null}

      {showEvents ? (
        <div className="mt-6 border-t-[3px] border-ink pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.18em]">
              {t("admin.delivery.history.title")}
            </h3>
            {canRefresh ? (
              <Button
                size="sm"
                variant="outline"
                className="h-11"
                onClick={() => void deliveryQuery.refetch()}
                disabled={deliveryQuery.isFetching}
              >
                {deliveryQuery.isFetching
                  ? t("admin.delivery.history.refreshing")
                  : t("admin.delivery.history.refresh")}
              </Button>
            ) : null}
          </div>
          {deliveryQuery.isPending ? (
            <output aria-live="polite" className="mt-3 block text-sm">
              {t("admin.delivery.history.loading")}
            </output>
          ) : events.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed">{t("admin.delivery.history.empty")}</p>
          ) : (
            <ol className="mt-3 flex flex-col gap-2 text-sm">
              {events.map((event) => (
                <li key={`${event.statusCode}-${event.occurredAt}`} className={itemClass}>
                  <span className="font-semibold">{event.statusName}</span>
                  <time dateTime={event.occurredAt} className="font-mono text-xs">
                    {formatDate(event.occurredAt)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}

      {notice === null ? null : (
        <output aria-live="polite" className="mt-4 block text-sm font-semibold">
          {notice}
        </output>
      )}
      {actionError === null || sessionExpired ? null : (
        <div className="mt-4">
          <FormError message={actionError} />
        </div>
      )}
    </Card>
  );
}

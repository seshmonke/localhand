import {
  MANUAL_EVIDENCE_CONTENT_TYPES,
  MANUAL_EVIDENCE_FILE_MAX_BYTES,
  type OrderSummary,
} from "@localhand/shared";
import { Button } from "@localhand/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ApiError,
  createSellerManualEvidenceUpload,
  deliverSellerOrder,
  uploadManualEvidenceFile,
  type SellerDeliverBody,
  type SellerEvidenceContentType,
  type SellerEvidenceFileType,
} from "../../lib/api.js";
import { isManualEvidenceFilesEnabled, isSellerDeliverActionsEnabled } from "../../lib/features.js";
import { sellerKeys } from "../../lib/queries.js";
import { SELLER_TERMS_HASH, SELLER_TERMS_VERSION } from "../../lib/terms.js";
import { Card } from "../layout/index.js";
import { fieldControlClass, fieldDescribedBy, FormError, FormField } from "../FormField.js";

type EvidenceType = "track" | "handover_code" | "receipt" | "photo";
type Translate = ReturnType<typeof useTranslation>["t"];

const FILE_TYPES: SellerEvidenceFileType[] = ["receipt", "photo"];
const ACCEPTED_CONTENT_TYPES = new Set<string>(MANUAL_EVIDENCE_CONTENT_TYPES);

function isFileType(type: EvidenceType): type is SellerEvidenceFileType {
  return type === "receipt" || type === "photo";
}

function typeLabel(type: EvidenceType, t: Translate): string {
  switch (type) {
    case "track":
      return t("admin.deliver.type.track");
    case "handover_code":
      return t("admin.deliver.type.handover_code");
    case "receipt":
      return t("admin.deliver.type.receipt");
    case "photo":
      return t("admin.deliver.type.photo");
  }
}

function refLabel(type: EvidenceType, t: Translate): string {
  return type === "handover_code"
    ? t("admin.deliver.ref.handover_code")
    : t("admin.deliver.ref.track");
}

function deliverErrorMessage(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) return t("admin.deliver.error");
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("admin.delivery.error.notFound");
  if (error.status === 429) return t("admin.deliver.error.rateLimited");
  switch (error.code) {
    case "manual_evidence_required":
      return t("admin.deliver.error.evidenceRequired");
    case "acknowledgment_required":
      return t("admin.deliver.error.ackRequired");
    case "shipment_required":
      return t("admin.deliver.error.shipmentRequired");
    case "delivery_not_delivered":
      return t("admin.deliver.error.notDelivered");
    case "order_not_shipped":
      return t("admin.deliver.error.notShipped");
    case "manual_evidence_files_disabled":
      return t("admin.deliver.error.filesDisabled");
    case "manual_evidence_invalid":
    case "evidence_not_found":
      return t("admin.deliver.error.invalid");
    default:
      return t("admin.deliver.error");
  }
}

async function sha256Hex(value: string | ArrayBuffer): Promise<string> {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function AdminDeliverCard({ order }: { order: OrderSummary }) {
  if (!isSellerDeliverActionsEnabled()) return null;
  return <AdminDeliverCardInner order={order} />;
}

function AdminDeliverCardInner({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const headingId = useId();
  const hintId = useId();
  const refFieldId = useId();
  const fileFieldId = useId();
  const filesEnabled = isManualEvidenceFilesEnabled();
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("track");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const delivery = order.delivery;
  const manual = delivery?.provider === "manual";
  const cdek = delivery?.provider === "cdek";
  const manualReady =
    manual && delivery?.status === "seller_reported" && delivery.trackNumber !== null;
  const cdekReady = cdek && delivery?.status === "delivered";
  const visible = order.status === "shipped" && (manual || cdek);
  const fileSelected = isFileType(evidenceType);
  const evidenceReady = fileSelected ? file !== null : evidenceRef.trim().length > 0;
  const canSubmit = manual ? manualReady && acknowledged && evidenceReady : cdekReady;
  const hint = manual
    ? acknowledged
      ? t("admin.deliver.error.evidenceRequired")
      : t("admin.deliver.error.ackRequired")
    : t("admin.deliver.cdekWaiting");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!manual) return deliverSellerOrder(order.id);
      let evidenceRefForSubmit: string;
      let evidenceSha256: string;
      if (fileSelected) {
        if (!file) throw new ApiError(400, "file_required");
        evidenceSha256 = await sha256Hex(await file.arrayBuffer());
        const upload = await createSellerManualEvidenceUpload(order.id, {
          type: evidenceType,
          contentType: file.type as SellerEvidenceContentType,
          sizeBytes: file.size,
        });
        await uploadManualEvidenceFile(upload.uploadUrl, file);
        evidenceRefForSubmit = upload.storageKey;
      } else {
        evidenceRefForSubmit = evidenceRef.trim();
        evidenceSha256 = await sha256Hex(evidenceRefForSubmit);
      }
      const body: SellerDeliverBody = {
        evidenceType,
        evidenceRef: evidenceRefForSubmit,
        evidenceSha256,
        sellerAcknowledged: true,
        termsVersion: SELLER_TERMS_VERSION,
        termsHash: SELLER_TERMS_HASH,
      };
      return deliverSellerOrder(order.id, body);
    },
    onSuccess: (data) => {
      setError(null);
      setNotice(t("admin.deliver.success"));
      queryClient.setQueryData(sellerKeys.order(order.id), data);
      if (data.order.delivery !== null) {
        queryClient.setQueryData(sellerKeys.delivery(order.id), {
          delivery: data.order.delivery,
          events: [],
        });
      }
      void queryClient.invalidateQueries({ queryKey: sellerKeys.orders, exact: true });
      void queryClient.invalidateQueries({ queryKey: sellerKeys.events(order.id) });
      void queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(order.id) });
    },
    onError: (caught) => {
      setNotice(null);
      setError(deliverErrorMessage(caught, t));
      if (caught instanceof ApiError && (caught.status === 409 || caught.status === 429)) {
        void queryClient.invalidateQueries({ queryKey: sellerKeys.order(order.id) });
        void queryClient.invalidateQueries({ queryKey: sellerKeys.events(order.id) });
        void queryClient.invalidateQueries({ queryKey: sellerKeys.delivery(order.id) });
      }
    },
  });

  if (!visible) return null;

  const chooseFile = (selected: File | null) => {
    if (selected === null) {
      setFile(null);
      return;
    }
    if (!ACCEPTED_CONTENT_TYPES.has(selected.type)) {
      setError(t("admin.deliver.error.fileType"));
      setFile(null);
      return;
    }
    if (selected.size > MANUAL_EVIDENCE_FILE_MAX_BYTES) {
      setError(t("admin.deliver.error.fileSize"));
      setFile(null);
      return;
    }
    setError(null);
    setFile(selected);
  };

  return (
    <Card as="section" aria-labelledby={headingId}>
      <h2 id={headingId} className="font-mono text-[10px] uppercase tracking-[0.2em]">
        {t("admin.deliver.title")}
      </h2>
      <p className="mt-3 text-sm leading-relaxed">{t("admin.deliver.description")}</p>

      {manual ? (
        manualReady ? (
          <form
            className="mt-4 flex flex-col gap-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSubmit || mutation.isPending) return;
              setError(null);
              setNotice(null);
              mutation.mutate();
            }}
          >
            <fieldset className="flex flex-col gap-2">
              <legend className="font-mono text-[10px] uppercase tracking-[0.18em]">
                {t("admin.deliver.evidence")}
              </legend>
              {(
                ["track", "handover_code", ...(filesEnabled ? FILE_TYPES : [])] as EvidenceType[]
              ).map((type) => (
                <label key={type} className="flex items-center gap-3 text-sm">
                  <input
                    type="radio"
                    name="evidenceType"
                    value={type}
                    checked={evidenceType === type}
                    onChange={() => {
                      setEvidenceType(type);
                      setError(null);
                    }}
                    className="size-5 accent-accent-red"
                  />
                  <span>{typeLabel(type, t)}</span>
                </label>
              ))}
            </fieldset>

            {fileSelected ? (
              <FormField
                id={fileFieldId}
                label={t("admin.deliver.file")}
                hint={t("admin.deliver.fileHint")}
              >
                <input
                  id={fileFieldId}
                  name="evidenceFile"
                  type="file"
                  accept={MANUAL_EVIDENCE_CONTENT_TYPES.join(",")}
                  onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
                  aria-describedby={fieldDescribedBy(fileFieldId, t("admin.deliver.fileHint"))}
                  className={fieldControlClass}
                />
              </FormField>
            ) : (
              <FormField
                id={refFieldId}
                label={refLabel(evidenceType, t)}
                hint={t("admin.deliver.refHint")}
              >
                <input
                  id={refFieldId}
                  name="evidenceRef"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={evidenceRef}
                  onChange={(event) => {
                    setEvidenceRef(event.target.value);
                    setError(null);
                  }}
                  aria-describedby={fieldDescribedBy(refFieldId, t("admin.deliver.refHint"))}
                  className={fieldControlClass}
                />
              </FormField>
            )}

            <fieldset className="flex flex-col gap-2">
              <legend className="font-mono text-[10px] uppercase tracking-[0.18em]">
                {t("admin.deliver.termsNote")}
              </legend>
              <label className="flex items-start gap-3 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => {
                    setAcknowledged(event.target.checked);
                    setError(null);
                  }}
                  className="mt-1 size-5 shrink-0 accent-accent-red"
                />
                <span>{t("admin.deliver.ack")}</span>
              </label>
            </fieldset>

            {canSubmit ? null : (
              <p id={hintId} className="text-sm leading-relaxed text-ink/70">
                {hint}
              </p>
            )}
            <Button
              type="submit"
              className="w-full"
              disabled={!canSubmit || mutation.isPending}
              aria-disabled={!canSubmit || mutation.isPending}
              aria-describedby={!canSubmit ? hintId : undefined}
            >
              {mutation.isPending ? t("admin.deliver.pending") : t("admin.deliver.submit")}
            </Button>
            {notice === null ? null : (
              <output aria-live="polite" className="block text-sm font-semibold">
                {notice}
              </output>
            )}
            {error === null ? null : <FormError message={error} />}
          </form>
        ) : (
          <p className="mt-4 text-sm leading-relaxed">{t("admin.deliver.manualWaiting")}</p>
        )
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {cdekReady ? null : (
            <p id={hintId} className="text-sm leading-relaxed text-ink/70">
              {hint}
            </p>
          )}
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              if (!canSubmit || mutation.isPending) return;
              setError(null);
              setNotice(null);
              mutation.mutate();
            }}
            disabled={mutation.isPending}
            aria-disabled={!canSubmit || mutation.isPending}
            aria-describedby={!canSubmit ? hintId : undefined}
          >
            {mutation.isPending ? t("admin.deliver.pending") : t("admin.deliver.submit")}
          </Button>
          {notice === null ? null : (
            <output aria-live="polite" className="block text-sm font-semibold">
              {notice}
            </output>
          )}
          {error === null ? null : <FormError message={error} />}
        </div>
      )}
    </Card>
  );
}

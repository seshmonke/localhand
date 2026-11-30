import type { OrderSummary } from "@localhand/shared";
import { Button } from "@localhand/ui";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, acknowledgeOrder } from "../../lib/api.js";
import { isManualDeliveryAckEnabled } from "../../lib/features.js";
import { BUYER_TERMS_HASH, BUYER_TERMS_VERSION } from "../../lib/terms.js";
import { Card } from "../layout/index.js";
import { FormError } from "../FormField.js";

const REQUIRED_SCOPES = ["platform_role", "seller_terms", "pii_transfer"] as const;
type RequiredScope = (typeof REQUIRED_SCOPES)[number];

function ackError(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!(error instanceof ApiError)) return t("order.ack.error");
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("order.notFound.description");
  if (error.code === "manual_delivery_disabled") {
    return t("order.ack.manualDisabled");
  }
  if (error.status === 409) return t("order.lifecycle.conflict");
  if (error.status === 429) return t("order.ack.rateLimited");
  return t("order.ack.error");
}

export function ManualDeliveryAck({ order }: { order: OrderSummary }) {
  if (!isManualDeliveryAckEnabled()) return null;
  return <ManualDeliveryAckInner order={order} />;
}

function ManualDeliveryAckInner({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const [checked, setChecked] = useState<Record<RequiredScope, boolean>>({
    platform_role: false,
    seller_terms: false,
    pii_transfer: false,
  });
  const [returnPolicy, setReturnPolicy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allRequired = REQUIRED_SCOPES.every((scope) => checked[scope]);
  const manual = order.delivery?.provider === "manual";
  const visible = manual && (order.status === "paid" || order.status === "shipped");

  const mutation = useMutation({
    mutationFn: async () => {
      for (const scope of REQUIRED_SCOPES) {
        await acknowledgeOrder(order.id, {
          scope,
          termsVersion: BUYER_TERMS_VERSION,
          termsHash: BUYER_TERMS_HASH,
          acknowledged: true,
        });
      }
      if (returnPolicy) {
        await acknowledgeOrder(order.id, {
          scope: "return_policy",
          termsVersion: BUYER_TERMS_VERSION,
          termsHash: BUYER_TERMS_HASH,
          returnPolicyVersion: BUYER_TERMS_VERSION,
          acknowledged: true,
        });
      }
    },
    onSuccess: () => {
      setError(null);
      setSaved(true);
    },
    onError: (caught) => {
      setSaved(false);
      setError(ackError(caught, t));
    },
  });

  if (!visible) return null;
  const noteId = `order-ack-note-${order.id}`;
  const labels: Record<RequiredScope, string> = {
    platform_role: t("order.ack.platform_role"),
    seller_terms: t("order.ack.seller_terms"),
    pii_transfer: t("order.ack.pii_transfer"),
  };

  return (
    <Card as="section" aria-labelledby={`order-ack-title-${order.id}`}>
      <h2
        id={`order-ack-title-${order.id}`}
        className="font-mono text-[10px] uppercase tracking-[0.2em]"
      >
        {t("order.ack.title")}
      </h2>
      <p id={noteId} className="mt-3 text-sm leading-relaxed">
        {t("order.ack.description")}
      </p>
      {saved ? (
        <p className="mt-4 text-sm leading-relaxed" aria-live="polite">
          {t("order.ack.success")}
        </p>
      ) : (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (allRequired && !mutation.isPending) mutation.mutate();
          }}
        >
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">{t("order.ack.title")}</legend>
            {REQUIRED_SCOPES.map((scope) => (
              <label key={scope} className="flex items-start gap-3 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-accent-red"
                  checked={checked[scope]}
                  onChange={(event) =>
                    setChecked((current) => ({ ...current, [scope]: event.target.checked }))
                  }
                  aria-describedby={noteId}
                  aria-required="true"
                />
                <span>{labels[scope]}</span>
              </label>
            ))}
            <label className="flex items-start gap-3 text-sm leading-relaxed">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-accent-red"
                checked={returnPolicy}
                onChange={(event) => setReturnPolicy(event.target.checked)}
              />
              <span>{t("order.ack.return_policy")}</span>
            </label>
          </fieldset>
          <Button
            className="mt-4 w-full"
            type="submit"
            disabled={!allRequired || mutation.isPending}
          >
            {mutation.isPending ? t("order.ack.submitting") : t("order.ack.submit")}
          </Button>
          <FormError message={error} />
        </form>
      )}
    </Card>
  );
}

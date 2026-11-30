import type { OrderSummary } from "@localhand/shared";
import { Button } from "@localhand/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, confirmOrderDelivery } from "../../lib/api.js";
import { isBuyerConfirmDeliveredEnabled } from "../../lib/features.js";
import { orderKeys } from "../../lib/queries.js";
import { Card } from "../layout/index.js";
import { FormError } from "../FormField.js";

function confirmError(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!(error instanceof ApiError)) return t("order.lifecycle.actionError");
  if (error.status === 401) return t("common.sessionExpired.inline");
  if (error.status === 404) return t("order.notFound.description");
  if (error.status === 409) return t("order.lifecycle.conflict");
  if (error.status === 429) return t("order.lifecycle.rateLimitedAction");
  return t("order.lifecycle.actionError");
}

export function BuyerDeliveryActions({ order }: { order: OrderSummary }) {
  if (!isBuyerConfirmDeliveredEnabled()) return null;
  return <BuyerDeliveryActionsInner order={order} />;
}

function BuyerDeliveryActionsInner({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (confirming) confirmBoxRef.current?.querySelector("button")?.focus();
  }, [confirming]);
  const manual = order.delivery?.provider === "manual";
  const canConfirm =
    order.status === "shipped" &&
    order.delivery?.provider === "cdek" &&
    order.delivery.status === "delivered";

  const mutation = useMutation({
    mutationFn: () => confirmOrderDelivery(order.id),
    onSuccess: async () => {
      setError(null);
      setConfirming(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.detail(order.id) }),
        queryClient.invalidateQueries({ queryKey: orderKeys.events(order.id) }),
        queryClient.invalidateQueries({ queryKey: orderKeys.mine }),
      ]);
    },
    onError: async (caught) => {
      setError(confirmError(caught, t));
      setConfirming(false);
      if (caught instanceof ApiError && (caught.status === 409 || caught.status === 429)) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orderKeys.detail(order.id) }),
          queryClient.invalidateQueries({ queryKey: orderKeys.events(order.id) }),
        ]);
      }
    },
  });

  if (order.status !== "shipped") return null;

  return (
    <Card as="section" aria-labelledby={`order-actions-${order.id}`}>
      <h2
        id={`order-actions-${order.id}`}
        className="font-mono text-[10px] uppercase tracking-[0.2em]"
      >
        {t("order.lifecycle.actionsTitle")}
      </h2>
      {manual ? (
        <p className="mt-4 text-sm leading-relaxed">{t("order.lifecycle.manualConfirmHint")}</p>
      ) : canConfirm ? (
        confirming ? (
          <div ref={confirmBoxRef} className="mt-4" aria-live="polite">
            <p className="text-sm leading-relaxed">{t("order.lifecycle.confirmPrompt")}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
                {mutation.isPending
                  ? t("order.lifecycle.confirming")
                  : t("order.lifecycle.confirmYes")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirming(false)}
                disabled={mutation.isPending}
              >
                {t("order.lifecycle.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button className="mt-4 w-full" type="button" onClick={() => setConfirming(true)}>
            {t("order.lifecycle.confirm")}
          </Button>
        )
      ) : (
        <p className="mt-4 text-sm leading-relaxed" aria-live="polite">
          {t("order.lifecycle.waitingDelivered")}
        </p>
      )}
      <FormError message={error} />
      {error !== null && canConfirm && !confirming ? (
        <Button
          className="mt-3 w-full"
          type="button"
          variant="outline"
          onClick={() => setConfirming(true)}
        >
          {t("common.retry")}
        </Button>
      ) : null}
    </Card>
  );
}

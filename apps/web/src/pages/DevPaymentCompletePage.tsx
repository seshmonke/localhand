import { Button, buttonVariants } from "@localhand/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { Card, PageShell, Stack } from "../components/layout/index.js";
import { ApiError, completeDevPayment, sendPaymentWebhook } from "../lib/api.js";

/**
 * Dev-only fake payment page. It completes the fake provider payment, then
 * calls the real webhook route so the browser flow reaches the same `paid`
 * transition as a production webhook. The route is not registered in a
 * production build.
 */
export function DevPaymentCompletePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const paymentId = Number(id);
  const isValidId = Number.isInteger(paymentId) && paymentId > 0;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrderId, setCompletedOrderId] = useState<number | null>(null);
  const [webhookFailed, setWebhookFailed] = useState(false);

  async function complete() {
    setPending(true);
    setError(null);
    setWebhookFailed(false);
    try {
      const result = await completeDevPayment(paymentId);
      setCompletedOrderId(result.orderId);
      try {
        await sendPaymentWebhook(result.providerPaymentId);
      } catch {
        setWebhookFailed(true);
        setPending(false);
        return;
      }
      navigate(`/orders/${result.orderId}?payment=return`, { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 409 || caught.status === 404)) {
        setError(t("dev.complete.error.finished"));
      } else if (caught instanceof ApiError && caught.status === 401) {
        setError(t("dev.complete.error.session"));
      } else {
        setError(t("dev.complete.error.generic"));
      }
      setPending(false);
    }
  }

  return (
    <PageShell size="admin" className="items-center justify-center py-10 sm:py-16">
      <Stack gap={4} className="w-full max-w-xl">
        <Card as="section" aria-labelledby="dev-complete-title">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink/60">
            {t("dev.testMode")}
          </p>
          <h1
            id="dev-complete-title"
            className="mt-2 font-display text-3xl uppercase leading-tight"
          >
            {t("dev.complete.title")}
          </h1>
          <p className="mt-3 font-mono text-xs uppercase tracking-wide text-ink/60">
            {t("dev.complete.paymentNumber", { number: isValidId ? paymentId : "—" })}
          </p>
          <p className="mt-4 text-sm leading-relaxed">{t("dev.complete.description")}</p>

          {error ? (
            <div role="alert" className="mt-4 border-[3px] border-ink bg-accent-orange/15 p-3">
              <p className="text-sm font-semibold leading-relaxed">{error}</p>
              <Link
                to="/orders"
                className="mt-2 inline-flex min-h-11 items-center font-mono text-[10px] uppercase underline decoration-[3px] underline-offset-4"
              >
                {t("dev.complete.backToOrders")}
              </Link>
            </div>
          ) : null}

          {webhookFailed && completedOrderId !== null ? (
            <div role="alert" className="mt-4 border-[3px] border-ink bg-accent-orange/15 p-3">
              <p className="text-sm font-semibold leading-relaxed">
                {t("dev.complete.webhookFailed")}
              </p>
              <Link
                to={`/orders/${completedOrderId}?payment=return`}
                className="mt-2 inline-flex min-h-11 items-center font-mono text-[10px] uppercase underline decoration-[3px] underline-offset-4"
              >
                {t("dev.complete.backToOrder")}
              </Link>
            </div>
          ) : null}

          {!webhookFailed ? (
            <Button
              className="mt-6 w-full"
              onClick={() => void complete()}
              disabled={pending || !isValidId}
            >
              {pending ? t("dev.complete.pending") : t("dev.complete.submit")}
            </Button>
          ) : null}

          <Link
            to="/orders"
            className={buttonVariants({ variant: "outline", className: "mt-3 w-full" })}
          >
            {t("dev.complete.toOrders")}
          </Link>
        </Card>
      </Stack>
    </PageShell>
  );
}

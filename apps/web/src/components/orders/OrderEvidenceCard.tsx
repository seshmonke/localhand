import type { ManualEvidenceRead } from "@localhand/shared";
import { useTranslation } from "react-i18next";
import { ApiError } from "../../lib/api.js";
import { useOrderEvidenceQuery } from "../../lib/queries.js";
import { Card } from "../layout/index.js";

function typeLabel(item: ManualEvidenceRead, t: ReturnType<typeof useTranslation>["t"]): string {
  switch (item.type) {
    case "track":
      return t("order.evidence.type.track");
    case "receipt":
      return t("order.evidence.type.receipt");
    case "photo":
      return t("order.evidence.type.photo");
    case "handover_code":
      return t("order.evidence.type.handover_code");
    default:
      return item.type;
  }
}

function isHttps(value: string | null): value is string {
  return value !== null && value.startsWith("https://");
}

export function OrderEvidenceCard({ orderId, enabled }: { orderId: number; enabled: boolean }) {
  const { t } = useTranslation();
  const evidenceQuery = useOrderEvidenceQuery(orderId, enabled);
  const rateLimited = evidenceQuery.error instanceof ApiError && evidenceQuery.error.status === 429;
  const unauthorized =
    evidenceQuery.error instanceof ApiError && evidenceQuery.error.status === 401;

  return (
    <Card as="section" aria-labelledby={`order-evidence-title-${orderId}`}>
      <h2
        id={`order-evidence-title-${orderId}`}
        className="font-mono text-[10px] uppercase tracking-[0.2em]"
      >
        {t("order.evidence.title")}
      </h2>
      {evidenceQuery.isPending ? (
        <output aria-live="polite" className="mt-4 block text-sm">
          {t("order.evidence.loading")}
        </output>
      ) : null}
      {unauthorized ? (
        <p className="mt-4 text-sm leading-relaxed" aria-live="polite">
          {t("common.sessionExpired.inline")}
        </p>
      ) : null}
      {evidenceQuery.isError && !unauthorized ? (
        <div className="mt-4 text-sm leading-relaxed" aria-live="polite">
          <p>{rateLimited ? t("order.evidence.rateLimited") : t("order.evidence.error")}</p>
          <button
            type="button"
            className="mt-2 underline decoration-[3px] underline-offset-4"
            onClick={() => void evidenceQuery.refetch()}
          >
            {t("common.retry")}
          </button>
        </div>
      ) : null}
      {evidenceQuery.isSuccess ? (
        evidenceQuery.data.evidence.length === 0 ? (
          <p className="mt-4 text-sm leading-relaxed" aria-live="polite">
            {t("order.evidence.empty")}
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3 text-sm" aria-live="polite">
            {evidenceQuery.data.evidence.map((item, index) => (
              <li
                key={`${item.type}-${item.createdAt}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-2 border-t-[3px] border-ink/15 pt-3 first:border-t-0 first:pt-0"
              >
                <span className="font-semibold">{typeLabel(item, t)}</span>
                <time
                  dateTime={item.createdAt}
                  className="font-mono text-[10px] uppercase tracking-wide text-ink/60"
                >
                  {new Intl.DateTimeFormat("ru-RU", {
                    dateStyle: "long",
                    timeStyle: "short",
                  }).format(new Date(item.createdAt))}
                </time>
                {isHttps(item.previewUrl) ? (
                  <a
                    href={item.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${t("order.evidence.preview")}: ${typeLabel(item, t)}`}
                    className="underline decoration-[3px] underline-offset-4"
                  >
                    {t("order.evidence.preview")}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}
    </Card>
  );
}

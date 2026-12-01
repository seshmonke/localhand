import { Button } from "@localhand/ui";
import { useTranslation } from "react-i18next";

export function OrderListPagination({
  prevDisabled,
  nextDisabled,
  onPrev,
  onNext,
}: {
  prevDisabled: boolean;
  nextDisabled: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("orders.pagination.label")} className="flex flex-wrap gap-3">
      <Button type="button" variant="outline" onClick={onPrev} disabled={prevDisabled}>
        {t("orders.pagination.prev")}
      </Button>
      <Button type="button" variant="outline" onClick={onNext} disabled={nextDisabled}>
        {t("orders.pagination.next")}
      </Button>
    </nav>
  );
}

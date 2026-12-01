import { Button } from "@localhand/ui";
import { useTranslation } from "react-i18next";
import { ScreenState } from "../ScreenState.js";

export function OrderListResetState({
  variant,
  onReset,
}: {
  variant: "invalid" | "outOfRange";
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const copy =
    variant === "invalid"
      ? {
          title: t("orders.pagination.invalidCursor.title"),
          description: t("orders.pagination.invalidCursor.description"),
          action: t("orders.pagination.invalidCursor.action"),
        }
      : {
          title: t("orders.pagination.outOfRange.title"),
          description: t("orders.pagination.outOfRange.description"),
          action: t("orders.pagination.outOfRange.action"),
        };
  return (
    <ScreenState
      kind={variant === "invalid" ? "error" : "empty"}
      title={copy.title}
      description={copy.description}
      action={
        <Button type="button" onClick={onReset}>
          {copy.action}
        </Button>
      }
    />
  );
}

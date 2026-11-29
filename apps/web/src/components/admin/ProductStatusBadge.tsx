import { t } from "@localhand/i18n";
import type { ProductStatus } from "@localhand/shared";
import { cn } from "@localhand/ui";

// `AdminProductFormPage` reads `productStatusMeta[status].description` outside
// a component, so the values are translated once at module scope.
export const productStatusMeta = {
  draft: {
    label: t("admin.product.status.draft.label"),
    dot: "bg-accent-orange",
    description: t("admin.product.status.draft.description"),
  },
  published: {
    label: t("admin.product.status.published.label"),
    dot: "bg-accent-green",
    description: t("admin.product.status.published.description"),
  },
  hidden: {
    label: t("admin.product.status.hidden.label"),
    dot: "bg-accent-red",
    description: t("admin.product.status.hidden.description"),
  },
} as const;

export function ProductStatusBadge({
  status,
  className,
}: {
  status: ProductStatus;
  className?: string;
}) {
  const meta = productStatusMeta[status];

  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 border-[3px] border-ink bg-paper px-2 font-mono text-[10px] uppercase tracking-[0.12em]",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-2.5 shrink-0", meta.dot)} />
      {meta.label}
    </span>
  );
}

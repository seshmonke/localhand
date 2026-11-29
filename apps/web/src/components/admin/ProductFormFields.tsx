import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_IMAGE_URL_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
} from "@localhand/shared";
import { cn } from "@localhand/ui";
import { useTranslation } from "react-i18next";
import { fieldControlClass, fieldDescribedBy, FormField } from "../FormField.js";
import type { ProductFieldErrors, ProductFormValues } from "./product-form.js";

type ProductFormFieldsProps = {
  values: ProductFormValues;
  errors: ProductFieldErrors;
  onChange: (field: keyof ProductFormValues, value: string) => void;
};

export function ProductFormFields({ values, errors, onChange }: ProductFormFieldsProps) {
  const { t } = useTranslation();
  const nameHint = t("admin.product.field.nameHint", { max: PRODUCT_NAME_MAX_LENGTH });
  const descriptionHint = t("admin.product.field.descriptionHint", {
    max: PRODUCT_DESCRIPTION_MAX_LENGTH,
  });
  const priceHint = t("admin.product.field.priceHint");
  const imageHint = t("admin.product.field.imageHint");
  const dimensionFields = [
    { field: "weightG", id: "product-weight-g", label: t("admin.product.field.weight") },
    { field: "lengthCm", id: "product-length-cm", label: t("admin.product.field.length") },
    { field: "widthCm", id: "product-width-cm", label: t("admin.product.field.width") },
    { field: "heightCm", id: "product-height-cm", label: t("admin.product.field.height") },
  ] as const;

  return (
    <div className="space-y-6">
      <FormField
        id="product-name"
        label={t("admin.product.field.name")}
        hint={nameHint}
        error={errors.name}
      >
        <input
          id="product-name"
          name="name"
          type="text"
          required
          maxLength={PRODUCT_NAME_MAX_LENGTH}
          value={values.name}
          onChange={(event) => onChange("name", event.target.value)}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={fieldDescribedBy("product-name", nameHint, errors.name)}
          className={fieldControlClass}
        />
      </FormField>

      <FormField
        id="product-description"
        label={t("admin.product.field.description")}
        hint={descriptionHint}
        error={errors.description}
      >
        <textarea
          id="product-description"
          name="description"
          rows={5}
          maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => onChange("description", event.target.value)}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={fieldDescribedBy(
            "product-description",
            descriptionHint,
            errors.description,
          )}
          className={cn(fieldControlClass, "min-h-32 resize-y")}
        />
      </FormField>

      <FormField
        id="product-price"
        label={t("admin.product.field.price")}
        hint={priceHint}
        error={errors.price}
      >
        <input
          id="product-price"
          name="price"
          type="text"
          required
          inputMode="decimal"
          autoComplete="off"
          placeholder="1234,50"
          value={values.price}
          onChange={(event) => onChange("price", event.target.value)}
          aria-invalid={errors.price ? true : undefined}
          aria-describedby={fieldDescribedBy("product-price", priceHint, errors.price)}
          className={cn(fieldControlClass, "font-mono tabular-nums")}
        />
      </FormField>

      <fieldset className="border-[3px] border-ink/20 p-4">
        <legend className="px-2 font-mono text-[11px] uppercase tracking-[0.18em]">
          {t("admin.product.field.dimensions.title")}
        </legend>
        <p className="mt-1 text-sm leading-relaxed text-ink/70">
          {t("admin.product.field.dimensions.hint")}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {dimensionFields.map(({ field, id, label }) => (
            <FormField key={field} id={id} label={label} error={errors[field]}>
              <input
                id={id}
                name={field}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={values[field]}
                onChange={(event) => onChange(field, event.target.value)}
                aria-invalid={errors[field] ? true : undefined}
                aria-describedby={fieldDescribedBy(id, undefined, errors[field])}
                className={cn(fieldControlClass, "font-mono tabular-nums")}
              />
            </FormField>
          ))}
        </div>
      </fieldset>

      <FormField
        id="product-image-url"
        label={t("admin.product.field.imageUrl")}
        hint={imageHint}
        error={errors.imageUrl}
      >
        <input
          id="product-image-url"
          name="imageUrl"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={PRODUCT_IMAGE_URL_MAX_LENGTH}
          placeholder="https://example.com/photo.jpg"
          value={values.imageUrl}
          onChange={(event) => onChange("imageUrl", event.target.value)}
          aria-invalid={errors.imageUrl ? true : undefined}
          aria-describedby={fieldDescribedBy("product-image-url", imageHint, errors.imageUrl)}
          className={cn(fieldControlClass, "font-mono text-sm")}
        />
      </FormField>
    </div>
  );
}

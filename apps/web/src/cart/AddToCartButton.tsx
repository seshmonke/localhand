import { CART_MAX_ITEMS, type CartItem } from "@localhand/shared";
import { Button, type ButtonProps } from "@localhand/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCart } from "./CartContext.js";

type AddToCartButtonProps = {
  item: CartItem;
  size?: ButtonProps["size"];
  className?: string;
};

export function AddToCartButton({ item, size = "md", className }: AddToCartButtonProps) {
  const { t } = useTranslation();
  const { addItem, hasItem } = useCart();
  const [limitMessage, setLimitMessage] = useState("");
  const inCart = hasItem(item.productId);

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={inCart ? "outline" : "default"}
        className={className}
        aria-label={
          inCart
            ? t("cart.inCartAria", { name: item.name })
            : t("cart.addAria", { name: item.name })
        }
        onClick={() => {
          const status = addItem(item);
          setLimitMessage(status === "limit" ? t("cart.limit", { max: CART_MAX_ITEMS }) : "");
        }}
      >
        {inCart ? t("cart.inCart") : t("cart.add")}
      </Button>
      {limitMessage ? (
        <span className="mt-2 block text-xs font-semibold text-accent-red-text">
          {limitMessage}
        </span>
      ) : null}
    </>
  );
}

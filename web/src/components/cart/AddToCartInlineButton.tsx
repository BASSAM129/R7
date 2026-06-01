"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { useCart } from "./CartProvider";

export default function AddToCartInlineButton({
  productId,
  disabled,
}: {
  productId: string;
  disabled?: boolean;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addItem(productId);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1200);
      }}
    >
      {disabled ? "غير متاح" : added ? "تمت" : "إضافة"}
    </Button>
  );
}


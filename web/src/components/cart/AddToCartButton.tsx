"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { useCart } from "./CartProvider";

export default function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <Button
        disabled={disabled}
        className="w-full"
        type="button"
        onClick={() => {
          addItem(productId);
          setAdded(true);
        }}
      >
        {disabled ? "غير متاح" : added ? "تمت الإضافة للسلة" : "إضافة للسلة"}
      </Button>
      <div className="flex items-center justify-between gap-2 text-xs text-[color:var(--muted)]">
        <span>الدفع عبر Stripe</span>
        <Link className="font-semibold hover:text-[color:var(--foreground)]" href="/cart">
          فتح السلة
        </Link>
      </div>
    </div>
  );
}


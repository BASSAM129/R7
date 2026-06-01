"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useCart } from "./CartProvider";

export default function CartButton() {
  const { state } = useCart();
  const count = useMemo(() => state.items.reduce((sum, it) => sum + (it.quantity || 0), 0), [state.items]);

  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center justify-center rounded-[var(--radius)] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-sm font-semibold shadow-sm hover:bg-[color:var(--surface-2)]"
    >
      السلة
      <span className="ms-2 inline-flex min-w-7 items-center justify-center rounded-lg bg-[color:var(--surface-3)] px-2 py-0.5 text-xs font-semibold">
        {count}
      </span>
    </Link>
  );
}

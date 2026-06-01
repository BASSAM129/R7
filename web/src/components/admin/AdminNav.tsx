"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

type NavItem = { href: string; label: string };

const items: NavItem[] = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/orders", label: "الطلبات" },
  { href: "/admin/payments", label: "المالية" },
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/pages", label: "الصفحات" },
  { href: "/admin/coupons", label: "الكوبونات" },
  { href: "/admin/support", label: "الدعم" },
];

export default function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-2">
      {items.map((it) => {
        const active = pathname === it.href || pathname.startsWith(`${it.href}/`);
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onNavigate}
            className={cx(
              "rounded-2xl border px-4 py-3 text-sm font-semibold transition",
              active
                ? "border-white/10 bg-[linear-gradient(135deg,var(--accent),var(--accent-2),var(--accent-3))] text-black"
                : "border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] hover:bg-[color:var(--background)]",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

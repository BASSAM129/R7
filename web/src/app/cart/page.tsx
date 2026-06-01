"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { useCart } from "@/components/cart/CartProvider";
import Button from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type ProductRow = {
  id: string;
  title: string;
  price_sar: number;
  inventory_enabled: boolean;
  stock: number | null;
  category?: string | null;
};

export default function CartPage() {
  const { state, removeItem } = useCart();
  const ids = useMemo(() => state.items.map((it) => it.productId), [state.items]);
  const idsKey = useMemo(() => ids.join("|"), [ids]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (ids.length === 0) {
        setProducts([]);
        return;
      }
      setLoading(true);
      const supabase = createClient();
      const first = await supabase
        .from("products")
        .select("id,title,price_sar,inventory_enabled,stock,category")
        .in("id", ids);
      const data = isMissingColumnError(first.error)
        ? (
            await supabase
              .from("products")
              .select("id,title,price_sar,inventory_enabled,stock")
              .in("id", ids)
          ).data
        : first.data;
      if (!cancelled) {
        setProducts((data ?? []) as ProductRow[]);
        setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [idsKey, ids]);

  const subtotal = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return state.items.reduce((sum, it) => sum + Number(byId.get(it.productId)?.price_sar ?? 0), 0);
  }, [products, state.items]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">السلة</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">راجع المنتجات ثم انتقل لصفحة الدفع.</p>
        </div>
        <div className="text-sm font-semibold text-[color:var(--muted)]">{state.items.length} عنصر</div>
      </div>

      {state.items.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="text-sm font-semibold">السلة فاضية</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">ابدأ من صفحة المتجر وأضف المنتج المناسب.</div>
            <div className="mt-4">
              <Link href="/products">
                <Button variant="secondary">فتح المتجر</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {state.items.map((it) => {
              const p = products.find((x) => x.id === it.productId);
              const soldOut = p ? p.inventory_enabled && (p.stock ?? 0) <= 0 : false;
              return (
                <Card key={it.productId}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{p?.title ?? "منتج"}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {p?.category ? <Badge>{p.category}</Badge> : null}
                        {soldOut ? <Badge variant="warning">نفذت الكمية</Badge> : <Badge variant="success">متاح</Badge>}
                        {loading ? <Badge>تحميل…</Badge> : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-sm font-semibold">{Number(p?.price_sar ?? 0)} SAR</div>
                      <Button variant="secondary" size="sm" type="button" onClick={() => removeItem(it.productId)}>
                        حذف
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="mt-6">
            <CardContent className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-semibold">الإجمالي قبل الخصم</div>
                <div className="text-sm font-semibold">{subtotal.toFixed(2)} SAR</div>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Link href="/products" className="text-sm font-semibold text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
                  إضافة منتجات أخرى
                </Link>
                <Link href="/checkout">
                  <Button className="w-full sm:w-auto">الانتقال للدفع</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

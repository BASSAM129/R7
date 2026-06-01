"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";

export default function CheckoutPage() {
  const router = useRouter();
  const { state } = useCart();
  const [coupon, setCoupon] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disabled = useMemo(() => state.items.length === 0, [state.items.length]);

  async function pay() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: state.items.map((it) => ({ productId: it.productId, quantity: 1 })),
          couponCode: coupon.trim() || null,
        }),
      });

      if (res.status === 401) {
        router.push(`/login?next=/checkout`);
        return;
      }

      const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok) {
        setError(data?.error || "تعذر إنشاء جلسة الدفع.");
        setLoading(false);
        return;
      }

      if (!data?.url) {
        setError("تعذر إنشاء رابط الدفع.");
        setLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("تعذر الاتصال. حاول مرة أخرى.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">الدفع</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">ادخل كوبون (اختياري) ثم أكمل الدفع عبر Stripe.</p>
      </div>

      <Card className="mt-6">
        <CardContent className="p-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold">كود الخصم (اختياري)</label>
            <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="مثال: GOLF10" />
            <div className="text-xs text-[color:var(--muted)]">سيتم التحقق من الكود أثناء إنشاء جلسة الدفع.</div>
          </div>

          {error ? (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="mt-5">
            <Button disabled={disabled || loading} className="w-full" type="button" onClick={pay}>
              {disabled ? "السلة فاضية" : loading ? "جارٍ التحويل للدفع…" : "إتمام الدفع"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


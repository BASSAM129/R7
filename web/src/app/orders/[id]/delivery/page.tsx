import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ClearCartOnMount from "@/components/cart/ClearCartOnMount";

export const dynamic = "force-dynamic";

type Params = { id: string };

type DeliveryRow = {
  id: string;
  product_id: string;
  delivered_code: string | null;
  asset_bucket: string | null;
  asset_path: string | null;
  products: { title?: string | null } | { title?: string | null }[] | null;
};

export default async function OrderDeliveryPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/orders/${id}/delivery`);

  const { data: order } = await supabase
    .from("orders")
    .select("id,order_number,invoice_number,status,total_sar,created_at")
    .eq("id", id)
    .maybeSingle();

  if (!order) redirect("/orders");

  const { data: deliveriesRaw } = await supabase
    .from("order_deliveries")
    .select("id,product_id,delivered_code,asset_bucket,asset_path,products(title)")
    .eq("order_id", id);
  const deliveries = (deliveriesRaw ?? []) as unknown as DeliveryRow[];

  const canDownload = order.status === "completed";

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <ClearCartOnMount />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">تسليم الطلب</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            رقم الطلب: {order.order_number ?? `R7-${order.id.slice(0, 8).toUpperCase()}`} — الحالة:{" "}
            <span className="font-semibold text-[color:var(--foreground)]">{order.status}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/orders/${order.id}/invoice`}>
            <Button variant="secondary" size="sm">
              الفاتورة
            </Button>
          </Link>
          <Link href="/orders">
            <Button variant="secondary" size="sm">
              طلباتي
            </Button>
          </Link>
        </div>
      </div>

      {!canDownload ? (
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="text-sm font-semibold">بانتظار تأكيد الدفع</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">
              إذا تم الدفع للتو، قد يحتاج الأمر دقائق حتى يصلنا إشعار Stripe.
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-6 space-y-3">
        {(deliveries ?? []).length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-sm font-semibold">لا توجد عناصر تسليم</div>
              <div className="mt-2 text-sm text-[color:var(--muted)]">
                إذا هذا الطلب مكتمل ومع ذلك لا تظهر عناصر تسليم، تواصل مع الدعم.
              </div>
            </CardContent>
          </Card>
        ) : (
          (deliveries ?? []).map((d) => (
            <Card key={d.id}>
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">
                      {Array.isArray(d.products) ? d.products[0]?.title ?? "منتج" : d.products?.title ?? "منتج"}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {d.asset_path ? <Badge variant="success">تحميل متاح</Badge> : <Badge>بدون ملف</Badge>}
                      {d.delivered_code ? <Badge variant="success">كود متاح</Badge> : <Badge>بدون كود</Badge>}
                    </div>
                  </div>
                </div>

                {d.delivered_code ? (
                  <div className="mt-4 rounded-2xl border bg-[color:var(--background)] p-4">
                    <div className="text-xs font-semibold text-[color:var(--muted)]">الكود</div>
                    <div className="mt-2 font-mono text-sm">{d.delivered_code}</div>
                  </div>
                ) : null}

                {d.asset_bucket && d.asset_path && canDownload ? (
                  <div className="mt-4">
                    <a
                      href={`/api/download?delivery_id=${encodeURIComponent(d.id)}`}
                      className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[color:var(--accent)] via-[color:var(--accent-2)] to-[color:var(--accent-3)] px-4 py-3 text-sm font-semibold text-black hover:opacity-95"
                    >
                      تنزيل الملف
                    </a>
                    <div className="mt-2 text-xs text-[color:var(--muted)]">
                      رابط التحميل موقّع ويعمل لمدة محدودة.
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

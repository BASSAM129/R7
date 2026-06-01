import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

type Params = { id: string };

export default async function AdminOrderDetailsPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id,created_at,status,total_sar,subtotal_sar,discount_sar,order_number,invoice_number,user_id,payment_provider,payment_reference,coupon_id,order_items(quantity,unit_price_sar,products(title))",
    )
    .eq("id", id)
    .maybeSingle();

  if (!order) redirect("/admin/orders");

  const { data: events } = await supabase
    .from("order_events")
    .select("id,event_type,message,payload,created_at,actor_user_id")
    .eq("order_id", id)
    .order("created_at", { ascending: false })
    .limit(200);

  const { data: deliveries } = await supabase
    .from("order_deliveries")
    .select("id,product_id,delivered_code,asset_bucket,asset_path,created_at,products(title)")
    .eq("order_id", id)
    .order("created_at", { ascending: false });

  type OrderItemRow = {
    quantity: number;
    unit_price_sar: number;
    products: { title?: string | null } | { title?: string | null }[] | null;
  };

  type DeliveryRow = {
    id: string;
    product_id: string;
    delivered_code: string | null;
    asset_bucket: string | null;
    asset_path: string | null;
    created_at: string;
    products: { title?: string | null } | { title?: string | null }[] | null;
  };

  type EventRow = {
    id: string;
    event_type: string;
    message: string | null;
    created_at: string;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">تفاصيل الطلب</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">{order.order_number ?? `R7-${order.id.slice(0, 8).toUpperCase()}`}</div>
            </div>
            <Link className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]" href="/admin/orders">
              رجوع
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-2xl border bg-[color:var(--background)] p-4">
              <div className="text-xs text-[color:var(--muted)]">الحالة</div>
              <div className="mt-1">
                <Badge variant={order.status === "completed" ? "success" : order.status === "pending" ? "warning" : "default"}>
                  {order.status}
                </Badge>
              </div>
            </div>
            <div className="rounded-2xl border bg-[color:var(--background)] p-4">
              <div className="text-xs text-[color:var(--muted)]">الإجمالي</div>
              <div className="mt-1 font-semibold">{order.total_sar} SAR</div>
              {Number(order.discount_sar ?? 0) > 0 ? (
                <div className="mt-1 text-xs text-[color:var(--muted)]">
                  قبل الخصم: {order.subtotal_sar} • خصم: {order.discount_sar}
                </div>
              ) : null}
            </div>
            <div className="rounded-2xl border bg-[color:var(--background)] p-4">
              <div className="text-xs text-[color:var(--muted)]">المستخدم</div>
              <div className="mt-1 font-mono text-xs">{order.user_id}</div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border bg-[color:var(--background)] p-4 text-xs text-[color:var(--muted)]">
            Stripe: {order.payment_reference ?? "—"} • Provider: {order.payment_provider ?? "—"} • Invoice: {order.invoice_number ?? "—"}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-semibold">العناصر</div>
          <div className="mt-4 space-y-2">
            {(order.order_items ?? []).map((it: OrderItemRow, idx: number) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[color:var(--background)] p-4 text-sm">
                <div className="font-semibold">
                  {Array.isArray(it.products) ? it.products[0]?.title ?? "منتج" : it.products?.title ?? "منتج"}
                </div>
                <div className="text-[color:var(--muted)]">
                  {it.quantity} × {it.unit_price_sar} SAR
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-semibold">التسليم</div>
          <div className="mt-4 space-y-2">
            {(deliveries ?? []).length === 0 ? (
              <div className="text-sm text-[color:var(--muted)]">لا توجد عناصر تسليم.</div>
            ) : (
              (deliveries ?? []).map((d: DeliveryRow) => (
                <div key={d.id} className="rounded-2xl border bg-[color:var(--background)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-semibold">
                      {Array.isArray(d.products) ? d.products[0]?.title ?? d.product_id : d.products?.title ?? d.product_id}
                    </div>
                    <div className="text-xs text-[color:var(--muted)]">{new Date(d.created_at).toLocaleString("ar-SA")}</div>
                  </div>
                  <div className="mt-2 text-xs text-[color:var(--muted)]">
                    ملف: {d.asset_bucket && d.asset_path ? `${d.asset_bucket}/${d.asset_path}` : "—"} • كود: {d.delivered_code ? "موجود" : "—"}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-semibold">لوقات الطلب</div>
          <div className="mt-4 space-y-2">
            {(events ?? []).length === 0 ? (
              <div className="text-sm text-[color:var(--muted)]">لا توجد لوقات.</div>
            ) : (
              (events ?? []).map((e: EventRow) => (
                <div key={e.id} className="rounded-2xl border bg-[color:var(--background)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-semibold">{e.event_type}</div>
                    <div className="text-xs text-[color:var(--muted)]">{new Date(e.created_at).toLocaleString("ar-SA")}</div>
                  </div>
                  {e.message ? <div className="mt-2 text-sm text-[color:var(--muted)]">{e.message}</div> : null}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

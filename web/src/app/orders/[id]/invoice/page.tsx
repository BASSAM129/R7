import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

type Params = { id: string };

export default async function InvoicePage({ params }: { params: Promise<Params> }) {
  type ProductTitleRow = { title?: string | null };
  const getProductTitle = (products: ProductTitleRow | ProductTitleRow[] | null) => {
    if (!products) return null;
    if (Array.isArray(products)) return products[0]?.title ?? null;
    return products.title ?? null;
  };

  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/orders/${encodeURIComponent(id)}/invoice`);

  const { data: orderNew, error: orderNewErr } = await supabase
    .from("orders")
    .select(
      "id,order_number,invoice_number,status,total_sar,created_at,order_items(quantity,unit_price_sar,products(title))",
    )
    .eq("id", id)
    .single();

  const { data: orderOld } = orderNewErr
    ? await supabase
        .from("orders")
        .select(
          "id,order_number,invoice_number,status,total_sar,created_at,order_items(quantity,unit_price_sar,products(title))",
        )
        .eq("id", id)
        .single()
    : { data: null };

  const order = orderNewErr ? orderOld : orderNew;

  if (!order) redirect("/orders");

  const statusLabel = order.status === "completed" ? "مكتمل" : order.status === "pending" ? "قيد المعالجة" : order.status;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/orders"
          className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
        >
          رجوع للطلبات
        </Link>
        <div className="flex items-center gap-2">
          {order.status === "completed" ? (
            <Link
              href={`/orders/${order.id}/delivery`}
              className="rounded-xl border bg-[color:var(--surface)] px-4 py-2 text-xs font-semibold hover:bg-black/30"
            >
              فتح التسليم
            </Link>
          ) : null}
          <div className="text-xs text-[color:var(--muted)]">استخدم طباعة المتصفح</div>
        </div>
      </div>

      <Card className="mt-4">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">فاتورة</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                {order.invoice_number ?? `INV-${order.id.slice(0, 8).toUpperCase()}`}
              </div>
            </div>
            <Badge variant={order.status === "completed" ? "success" : "default"}>
              {statusLabel}
            </Badge>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl border bg-[color:var(--background)] p-4">
              <div className="text-xs text-[color:var(--muted)]">رقم الطلب</div>
              <div className="mt-1 font-semibold">
                {order.order_number ?? `R7-${order.id.slice(0, 8).toUpperCase()}`}
              </div>
            </div>
            <div className="rounded-2xl border bg-[color:var(--background)] p-4">
              <div className="text-xs text-[color:var(--muted)]">تاريخ الإنشاء</div>
              <div className="mt-1 font-semibold">
                {new Date(order.created_at).toLocaleString("ar-SA")}
              </div>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border">
            <div className="bg-[color:var(--background)] px-4 py-3 text-xs font-semibold text-[color:var(--muted)]">
              تفاصيل العناصر
            </div>
            <div className="divide-y">
              {(order.order_items ?? []).map((it, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{getProductTitle(it.products) ?? "منتج"}</div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      {it.quantity} × {it.unit_price_sar} SAR
                    </div>
                  </div>
                  <div className="shrink-0 font-semibold">
                    {(Number(it.unit_price_sar) * Number(it.quantity)).toFixed(2)} SAR
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl border bg-[color:var(--background)] p-4">
            <div className="text-sm font-semibold">الإجمالي</div>
            <div className="text-sm font-extrabold">{order.total_sar} SAR</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

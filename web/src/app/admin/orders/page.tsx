import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Link from "next/link";

export default async function AdminOrdersPage() {
  type ProductTitleRow = { title?: string | null };
  const getProductTitle = (products: ProductTitleRow | ProductTitleRow[] | null) => {
    if (!products) return null;
    if (Array.isArray(products)) return products[0]?.title ?? null;
    return products.title ?? null;
  };

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id,created_at,status,total_sar,subtotal_sar,discount_sar,user_id,order_number,invoice_number,order_items(quantity,unit_price_sar,products(title))",
    )
    .order("created_at", { ascending: false });

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">الطلبات</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">عرض كل الطلبات</div>
          </div>
          <Badge variant="success">{(orders ?? []).length} طلب</Badge>
        </div>

        <div className="mt-6 space-y-4">
          {(orders ?? []).map((o) => (
            <div key={o.id} className="rounded-2xl border bg-[color:var(--surface)] p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Link href={`/admin/orders/${o.id}`} className="text-sm font-semibold hover:underline">
                    {o.order_number ?? `R7-${o.id.slice(0, 8).toUpperCase()}`}
                  </Link>
                  <Badge variant={o.status === "completed" ? "success" : o.status === "pending" ? "warning" : "default"}>
                    {o.status}
                  </Badge>
                </div>
                <div className="text-xs text-[color:var(--muted)]">
                  {new Date(o.created_at).toLocaleString("ar-SA")}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-[color:var(--muted)] sm:grid-cols-3">
                <div>الإجمالي: {o.total_sar} SAR</div>
                <div>المستخدم: {o.user_id.slice(0, 8)}</div>
                <div>الحالة: {o.status}</div>
              </div>
              <div className="mt-4 space-y-2">
                {(o.order_items ?? []).map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <div className="font-medium">{getProductTitle(it.products) ?? "منتج"}</div>
                    <div className="text-[color:var(--muted)]">
                      {it.quantity} × {it.unit_price_sar} SAR
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {(orders ?? []).length === 0 ? (
          <div className="mt-6 rounded-2xl border bg-[color:var(--background)] p-5 text-sm text-[color:var(--muted)]">
            ما فيه طلبات حالياً.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

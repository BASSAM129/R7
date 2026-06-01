import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  type ProductTitleRow = { title?: string | null };
  type OrderItemRow = {
    quantity: number;
    unit_price_sar: number;
    products: ProductTitleRow | ProductTitleRow[] | null;
  };
  type OrderRow = {
    id: string;
    order_number: string | null;
    invoice_number: string | null;
    created_at: string;
    status: string;
    total_sar: number;
    order_items: OrderItemRow[];
  };

  const getProductTitle = (products: ProductTitleRow | ProductTitleRow[] | null) => {
    if (!products) return "منتج";
    if (Array.isArray(products)) return products[0]?.title ?? "منتج";
    return products.title ?? "منتج";
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/orders");

  const { data: ordersNew, error: ordersNewErr } = await supabase
    .from("orders")
    .select(
      "id,order_number,invoice_number,created_at,status,total_sar,order_items(quantity,unit_price_sar,products(title))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const { data: ordersOld } = ordersNewErr
    ? await supabase
        .from("orders")
        .select(
          "id,order_number,invoice_number,created_at,status,total_sar,order_items(quantity,unit_price_sar,products(title))",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
    : { data: null };

  const orders = ((ordersNewErr ? ordersOld : ordersNew) ?? []) as unknown as OrderRow[];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">طلباتي</h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            تابع طلباتك وتفاصيلها وتاريخ إنشائها
          </p>
        </div>
        <Badge variant="success">نشط</Badge>
      </div>

      <div className="mt-6 space-y-4">
        {(orders ?? []).map((o) => (
          <Card key={o.id}>
            <CardContent className="p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="text-sm font-semibold">
                    {o.order_number ?? `R7-${o.id.slice(0, 8).toUpperCase()}`}
                  </div>
                  <Badge variant={o.status === "completed" ? "success" : "default"}>
                    {o.status === "completed"
                      ? "مكتمل"
                      : o.status === "pending"
                        ? "قيد المعالجة"
                        : o.status}
                  </Badge>
                </div>
                <div className="text-xs text-[color:var(--muted)]">
                  {new Date(o.created_at).toLocaleString("ar-SA")}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {(o.order_items ?? []).map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <div className="font-medium">
                      {getProductTitle(it.products)}
                    </div>
                    <div className="text-[color:var(--muted)]">
                      {it.quantity} × {it.unit_price_sar} SAR
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm font-semibold">
                <div>الإجمالي</div>
                <div>{o.total_sar} SAR</div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <Link
                  href={`/orders/${o.id}/invoice`}
                  className="text-sm font-semibold text-[color:var(--foreground)] hover:opacity-90"
                >
                  عرض الفاتورة
                </Link>
                <div className="text-xs text-[color:var(--muted)]">
                  {o.invoice_number ?? `INV-${o.id.slice(0, 8).toUpperCase()}`}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(orders ?? []).length === 0 ? (
        <div className="mt-10 rounded-2xl border bg-[color:var(--surface)] p-6 text-sm text-[color:var(--muted)]">
          ما عندك طلبات الآن. ابدأ بتصفح المنتجات وإنشاء أول طلب.
        </div>
      ) : null}
    </div>
  );
}

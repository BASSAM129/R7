import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export default async function AdminHome() {
  const supabase = await createClient();
  const [{ count: productsCount }, { count: ordersCount }, { count: pendingOrders }, { count: completedOrders }] =
    await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "completed"),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">الرئيسية</h2>
          <div className="mt-1 text-xs text-[color:var(--muted)]">نظرة عامة سريعة على المتجر</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex rounded-2xl border bg-[linear-gradient(135deg,var(--accent),var(--accent-2),var(--accent-3))] px-4 py-2 text-sm font-semibold text-black"
          >
            منتج جديد
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex rounded-2xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
          >
            عرض الطلبات
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">كل المنتجات</div>
              <Badge variant="success">{productsCount ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">إدارة العناوين والوصف والمخزون</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">كل الطلبات</div>
              <Badge variant="success">{ordersCount ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">متابعة الطلبات وتفاصيلها</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">بانتظار الدفع</div>
              <Badge variant="warning">{pendingOrders ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">طلبات لم تكتمل بعد</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">طلبات مكتملة</div>
              <Badge variant="success">{completedOrders ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">طلبات تم الدفع لها</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">المنتجات</div>
              <Badge variant="success">{productsCount ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">إضافة وتعديل وحذف المنتجات</div>
            <Link
              className="mt-5 inline-flex rounded-2xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
              href="/admin/products"
            >
              فتح المنتجات
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">الطلبات</div>
              <Badge variant="success">{ordersCount ?? 0}</Badge>
            </div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">عرض وتتبع الطلبات</div>
            <Link
              className="mt-5 inline-flex rounded-2xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
              href="/admin/orders"
            >
              فتح الطلبات
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

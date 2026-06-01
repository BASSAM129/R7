import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isMissingColumnError } from "@/lib/supabase/errors";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

type SearchParams = { ok?: string };

type ProductRow = {
  id: string;
  title: string;
  price_sar: number;
  is_active: boolean;
  inventory_enabled: boolean;
  stock: number | null;
  created_at: string;
  image_url?: string | null;
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { ok } = await searchParams;
  const supabase = await createClient();
  const first = await supabase
    .from("products")
    .select("id,title,price_sar,is_active,inventory_enabled,stock,created_at,image_url")
    .order("created_at", { ascending: false });
  const products = (isMissingColumnError(first.error)
    ? (
        await supabase
          .from("products")
          .select("id,title,price_sar,is_active,inventory_enabled,stock,created_at")
          .order("created_at", { ascending: false })
      ).data
    : first.data) as unknown as ProductRow[] | null;

  async function removeProduct(formData: FormData) {
    "use server";

    const id = String(formData.get("id") ?? "");
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) return;
    await supabase.from("products").delete().eq("id", id);
    revalidatePath("/admin/products");
  }

  return (
    <Card>
      <CardContent className="p-5">
        {ok ? (
          <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            {ok === "created"
              ? "تمت إضافة المنتج بنجاح."
              : ok === "updated"
                ? "تم حفظ التعديلات."
                : ok === "deleted"
                  ? "تم حذف المنتج."
                  : "تم تنفيذ العملية بنجاح."}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">المنتجات</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">
              إضافة، تعديل، حذف، وتفعيل المخزون لكل منتج
            </div>
          </div>
          <Link href="/admin/products/new">
            <Button type="button">إضافة منتج</Button>
          </Link>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[860px] text-right text-sm">
            <thead>
              <tr className="border-b bg-[color:var(--background)] text-xs text-[color:var(--muted)]">
                <th className="p-3">العنوان</th>
                <th className="p-3">السعر</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">المخزون</th>
                <th className="p-3">الصورة</th>
                <th className="p-3">أضيف في</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {(products ?? []).map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{p.title}</td>
                  <td className="p-3">{p.price_sar} SAR</td>
                  <td className="p-3">
                    {p.is_active ? (
                      <Badge variant="success">ظاهر</Badge>
                    ) : (
                      <Badge>مخفي</Badge>
                    )}
                  </td>
                  <td className="p-3">
                    {p.inventory_enabled ? (
                      <Badge>الكمية: {p.stock ?? 0}</Badge>
                    ) : (
                      <Badge>غير محدود</Badge>
                    )}
                  </td>
                  <td className="p-3 text-xs text-[color:var(--muted)]">
                    {p.image_url ? "موجودة" : "—"}
                  </td>
                  <td className="p-3 text-xs text-[color:var(--muted)]">
                    {new Date(p.created_at).toLocaleDateString("ar-SA")}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/products/${p.id}/edit`}>
                        <Button variant="secondary" size="sm" type="button">
                          تعديل
                        </Button>
                      </Link>
                      <form action={removeProduct}>
                        <input type="hidden" name="id" value={p.id} />
                        <Button variant="danger" size="sm" type="submit">
                          حذف
                        </Button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(products ?? []).length === 0 ? (
          <div className="mt-6 rounded-2xl border bg-[color:var(--background)] p-5 text-sm text-[color:var(--muted)]">
            ما فيه منتجات. اضغط “إضافة منتج” وابدأ.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

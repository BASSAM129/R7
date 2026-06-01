import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import SubmitButton from "@/components/ui/SubmitButton";

type SearchParams = { err?: string };

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { err } = await searchParams;

  async function createProduct(formData: FormData) {
    "use server";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect("/login?next=/admin/products/new");
    if (!isAdmin) redirect("/");

    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const price = Number(formData.get("price_sar") ?? 0);
    const imageUrl = String(formData.get("image_url") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const deliveryType = String(formData.get("delivery_type") ?? "").trim();
    const instructions = String(formData.get("instructions") ?? "").trim();
    const isActive = formData.get("is_active") === "on";
    const inventoryEnabled = formData.get("inventory_enabled") === "on";
    const stockRaw = String(formData.get("stock") ?? "").trim();
    const stock = stockRaw === "" ? null : Number(stockRaw);

    const { error } = await supabase.from("products").insert({
      title,
      description,
      price_sar: Number.isFinite(price) ? price : 0,
      image_url: imageUrl === "" ? null : imageUrl,
      category: category === "" ? null : category,
      delivery_type: deliveryType === "" ? "download_and_code" : deliveryType,
      instructions,
      is_active: isActive,
      inventory_enabled: inventoryEnabled,
      stock: inventoryEnabled ? (Number.isFinite(stock ?? 0) ? stock : 0) : null,
    });

    if (error) {
      const msg = String(error.message ?? "").toLowerCase();
      if (error.code === "PGRST204") redirect("/admin/products/new?err=schema");
      if (msg.includes("could not find") && msg.includes("column")) redirect("/admin/products/new?err=schema");
      if (msg.includes("column") && msg.includes("does not exist")) redirect("/admin/products/new?err=schema");
      if (msg.includes("row-level security") || msg.includes("row level security") || msg.includes("row violates")) {
        redirect("/admin/products/new?err=perm");
      }
      if (msg.includes("permission")) redirect("/admin/products/new?err=perm");
      redirect("/admin/products/new?err=1");
    }

    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    redirect("/admin/products?ok=created");
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">إضافة منتج</h2>
            <Badge variant="success">Admin</Badge>
          </div>
          <Link className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]" href="/admin/products">
            رجوع
          </Link>
        </div>

        {err ? (
          <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {err === "schema"
              ? "قاعدة البيانات غير محدثة. نفّذ ملفات SQL (migrations) داخل Supabase SQL Editor بالترتيب."
              : err === "perm"
                ? "لا تملك صلاحية إضافة المنتجات (تأكد أن حسابك Admin داخل جدول profiles)."
                : "تعذر حفظ المنتج. حاول مرة ثانية."}
          </div>
        ) : null}

        <form action={createProduct} className="mt-6 grid grid-cols-1 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">العنوان (Title)</label>
            <Input name="title" required placeholder="اسم المنتج" />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">الوصف</label>
            <Textarea name="description" rows={7} placeholder="اكتب تفاصيل المنتج" />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">رابط الصورة (اختياري)</label>
            <Input
              name="image_url"
              type="url"
              placeholder="https://..."
            />
            <div className="text-xs text-[color:var(--muted)]">تظهر في بطاقة المنتج وصفحة المنتج</div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">الفئة (اختياري)</label>
              <Input name="category" placeholder="مثال: FiveM / Roblox / GTA" />
              <div className="text-xs text-[color:var(--muted)]">تستخدم للفلترة داخل المتجر</div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">نوع التسليم</label>
              <select
                name="delivery_type"
                defaultValue="download_and_code"
                className="h-11 w-full rounded-2xl border bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
              >
                <option value="download_and_code">تحميل + كود</option>
                <option value="download">تحميل فقط</option>
                <option value="code">كود فقط</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">تعليمات (اختياري)</label>
            <Textarea name="instructions" rows={6} placeholder="طريقة التثبيت / المتطلبات / ملاحظات مهمة" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">السعر (SAR)</label>
              <Input
                name="price_sar"
                type="number"
                step="0.01"
                min="0"
                defaultValue={0}
              />
              <div className="text-xs text-[color:var(--muted)]">يظهر السعر في صفحة المنتج</div>
            </div>

            <div className="space-y-3 rounded-2xl border bg-[color:var(--background)] p-4">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">ظاهر في المتجر</span>
                <input name="is_active" type="checkbox" defaultChecked className="h-4 w-4" />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">تفعيل المخزون</span>
                <input name="inventory_enabled" type="checkbox" className="h-4 w-4" />
              </label>
              <div className="space-y-1">
                <label className="text-sm font-medium">الكمية (Stock)</label>
                <Input
                  name="stock"
                  type="number"
                  min="0"
                  placeholder="اتركه فاضي إذا غير محدود"
                />
              </div>
            </div>
          </div>

          <SubmitButton className="mt-2 w-full" type="submit" pendingText="جاري حفظ المنتج…">
            حفظ
          </SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}

import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingColumnError } from "@/lib/supabase/errors";
import SubmitButton from "@/components/ui/SubmitButton";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type Params = { id: string };

type SearchParams = { err?: string };

type ProductEditRow = {
  id: string;
  title: string;
  description: string;
  price_sar: number;
  is_active: boolean;
  inventory_enabled: boolean;
  stock: number | null;
  image_url?: string | null;
  category?: string | null;
  delivery_type?: string | null;
  instructions?: string | null;
};

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const { err } = await searchParams;
  const supabase = await createClient();

  const first = await supabase
    .from("products")
    .select("id,title,description,price_sar,is_active,inventory_enabled,stock,image_url,category,delivery_type,instructions")
    .eq("id", id)
    .maybeSingle();
  let product: ProductEditRow | null = (first.data as ProductEditRow | null) ?? null;
  const missingColumns = isMissingColumnError(first.error);
  if (missingColumns) {
    const fallback = await supabase
      .from("products")
      .select("id,title,description,price_sar,is_active,inventory_enabled,stock")
      .eq("id", id)
      .maybeSingle();
    product = fallback.data
      ? ({
          ...(fallback.data as Omit<ProductEditRow, "image_url" | "category" | "delivery_type" | "instructions">),
          image_url: null,
          category: null,
          delivery_type: "download_and_code",
          instructions: "",
        } satisfies ProductEditRow)
      : null;
  }

  if (!product) {
    redirect("/admin/products");
  }

  const [{ data: assets }, { count: codesTotal }, { count: codesUnused }] = await Promise.all([
    supabase.from("product_assets").select("id,bucket,path,filename,created_at").eq("product_id", id).order("created_at", { ascending: false }),
    supabase.from("product_codes").select("*", { count: "exact", head: true }).eq("product_id", id),
    supabase.from("product_codes").select("*", { count: "exact", head: true }).eq("product_id", id).eq("is_used", false),
  ]);

  async function updateProduct(formData: FormData) {
    "use server";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) redirect("/");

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

    const { error } = await supabase
      .from("products")
      .update({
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
      })
      .eq("id", id);

    if (error) {
      if (isMissingColumnError(error)) redirect(`/admin/products/${encodeURIComponent(id)}/edit?err=schema`);
      const msg = String(error.message ?? "").toLowerCase();
      if (msg.includes("row-level security") || msg.includes("row level security") || msg.includes("row violates")) {
        redirect(`/admin/products/${encodeURIComponent(id)}/edit?err=perm`);
      }
      redirect(`/admin/products/${encodeURIComponent(id)}/edit?err=1`);
    }

    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    redirect("/admin/products?ok=updated");
  }

  async function uploadAsset(formData: FormData) {
    "use server";

    const file = formData.get("file");
    if (!(file instanceof File)) redirect(`/admin/products/${id}/edit`);
    if (!file.name) redirect(`/admin/products/${id}/edit`);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) redirect("/");

    const admin = createAdminClient();
    if (!admin) redirect(`/admin/products/${id}/edit`);

    const bucket = "digital-products";
    const safeName = file.name.replaceAll("\\", "_").replaceAll("/", "_");
    const path = `${id}/${safeName}`;
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    const { error: upErr } = await admin.storage.from(bucket).upload(path, bytes, {
      contentType: file.type || "application/octet-stream",
      upsert: true,
    });
    if (upErr) redirect(`/admin/products/${id}/edit`);

    await supabase.from("product_assets").insert({
      product_id: id,
      bucket,
      path,
      filename: file.name,
    });

    redirect(`/admin/products/${id}/edit`);
  }

  async function addCodes(formData: FormData) {
    "use server";

    const raw = String(formData.get("codes") ?? "");
    const codes = raw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const uniq = Array.from(new Set(codes)).slice(0, 500);
    if (uniq.length === 0) redirect(`/admin/products/${id}/edit`);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) redirect("/");

    await supabase.from("product_codes").insert(uniq.map((code) => ({ product_id: id, code })));
    redirect(`/admin/products/${id}/edit`);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">تعديل المنتج</h2>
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
                  ? "لا تملك صلاحية تعديل المنتج."
                  : "تعذر حفظ التعديلات. حاول مرة ثانية."}
            </div>
          ) : null}

          <form action={updateProduct} className="mt-6 grid grid-cols-1 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">العنوان (Title)</label>
            <Input name="title" required defaultValue={product.title} />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">الوصف</label>
            <Textarea name="description" rows={7} defaultValue={product.description} />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">رابط الصورة (اختياري)</label>
            <Input
              name="image_url"
              type="url"
              defaultValue={product.image_url ?? ""}
              placeholder="https://..."
            />
            <div className="text-xs text-[color:var(--muted)]">تظهر في بطاقة المنتج وصفحة المنتج</div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">الفئة (اختياري)</label>
              <Input name="category" defaultValue={product.category ?? ""} placeholder="مثال: FiveM / Roblox / GTA" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">نوع التسليم</label>
              <select
                name="delivery_type"
                defaultValue={product.delivery_type ?? "download_and_code"}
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
            <Textarea name="instructions" rows={6} defaultValue={product.instructions ?? ""} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">السعر (SAR)</label>
              <Input
                name="price_sar"
                type="number"
                step="0.01"
                min="0"
                defaultValue={product.price_sar ?? 0}
              />
              <div className="text-xs text-[color:var(--muted)]">يظهر السعر في صفحة المنتج</div>
            </div>

            <div className="space-y-3 rounded-2xl border bg-[color:var(--background)] p-4">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">ظاهر في المتجر</span>
                <input
                  name="is_active"
                  type="checkbox"
                  defaultChecked={Boolean(product.is_active)}
                  className="h-4 w-4"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">تفعيل المخزون</span>
                <input
                  name="inventory_enabled"
                  type="checkbox"
                  defaultChecked={Boolean(product.inventory_enabled)}
                  className="h-4 w-4"
                />
              </label>
              <div className="space-y-1">
                <label className="text-sm font-medium">الكمية (Stock)</label>
                <Input
                  name="stock"
                  type="number"
                  min="0"
                  defaultValue={product.stock ?? ""}
                  placeholder="اتركه فاضي إذا غير محدود"
                />
              </div>
            </div>
          </div>

          <SubmitButton className="mt-2 w-full" type="submit" pendingText="جاري حفظ التعديلات…">
            حفظ
          </SubmitButton>
        </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold">الملف الرقمي</div>
            <div className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
              <span>ملفات: {assets?.length ?? 0}</span>
            </div>
          </div>

          <form action={uploadAsset} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              name="file"
              type="file"
              required
              className="w-full rounded-2xl border bg-[color:var(--surface)] px-4 py-3 text-sm"
            />
            <SubmitButton className="w-full sm:w-auto" type="submit" pendingText="جاري الرفع…">
              رفع وربط
            </SubmitButton>
          </form>

          {(assets ?? []).length > 0 ? (
            <div className="mt-4 space-y-2">
              {(assets ?? []).slice(0, 5).map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[color:var(--background)] p-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{a.filename ?? a.path}</div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      {a.bucket}/{a.path}
                    </div>
                  </div>
                </div>
              ))}
              {(assets ?? []).length > 5 ? (
                <div className="text-xs text-[color:var(--muted)]">تم إخفاء بقية الملفات.</div>
              ) : null}
            </div>
          ) : (
            <div className="mt-4 text-sm text-[color:var(--muted)]">لم يتم رفع ملف بعد.</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold">أكواد المنتج</div>
            <div className="flex items-center gap-2">
              <Badge>{codesUnused ?? 0} متبقي</Badge>
              <Badge>{codesTotal ?? 0} إجمالي</Badge>
            </div>
          </div>

          <form action={addCodes} className="mt-4 grid grid-cols-1 gap-3">
            <Textarea name="codes" rows={6} placeholder="كل كود في سطر" />
            <SubmitButton type="submit" pendingText="جاري الإضافة…">
              إضافة الأكواد
            </SubmitButton>
            <div className="text-xs text-[color:var(--muted)]">حد الإدخال 500 كود في الدفعة.</div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

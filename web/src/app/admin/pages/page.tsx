import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";

type PageRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  nav_label: string | null;
  nav_order: number;
  show_in_nav: boolean;
  is_published: boolean;
  created_at: string;
};

function slugifyArabic(input: string) {
  const s = input
    .trim()
    .toLowerCase()
    .replaceAll(/[\s_]+/g, "-")
    .replaceAll(/[^a-z0-9\u0600-\u06FF-]/g, "")
    .replaceAll(/-+/g, "-")
    .replaceAll(/^-|-$/g, "");
  return s || "page";
}

function isMissingTableError(error: unknown) {
  const e = error as { message?: string | null; code?: string | null } | null;
  const msg = String(e?.message ?? "").toLowerCase();
  const code = String(e?.code ?? "");
  return code === "42P01" || msg.includes("does not exist") || msg.includes("relation");
}

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; ok?: string }>;
}) {
  const sp = await searchParams;
  const err = String(sp.err ?? "").trim();
  const ok = String(sp.ok ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
  if (!user) redirect("/login?next=/admin/pages");
  if (!isAdmin) redirect("/");

  const { data: pagesRaw, error: pagesErr } = await supabase
    .from("content_pages")
    .select("id,title,slug,description,nav_label,nav_order,show_in_nav,is_published,created_at")
    .order("nav_order", { ascending: true })
    .order("created_at", { ascending: false });

  const pages = (pagesRaw ?? []) as unknown as PageRow[];

  async function createPage(formData: FormData) {
    "use server";

    const title = String(formData.get("title") ?? "").trim();
    const slugInput = String(formData.get("slug") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const navLabel = String(formData.get("nav_label") ?? "").trim();
    const navOrder = Number(formData.get("nav_order") ?? 100);
    const showInNav = formData.get("show_in_nav") === "on";
    const isPublished = formData.get("is_published") === "on";

    if (!title) redirect("/admin/pages?err=title");

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect("/login?next=/admin/pages");
    if (!isAdmin) redirect("/");

    const slug = slugifyArabic(slugInput || title);

    const { data: created, error } = await supabase
      .from("content_pages")
      .insert({
        title,
        slug,
        description,
        nav_label: navLabel || null,
        nav_order: Number.isFinite(navOrder) ? navOrder : 100,
        show_in_nav: showInNav,
        is_published: isPublished,
      })
      .select("id")
      .single();

    if (isMissingTableError(error)) redirect("/admin/pages?err=schema");
    if (error || !created?.id) redirect("/admin/pages?err=failed");
    redirect(`/admin/pages/${encodeURIComponent(String(created.id))}?ok=created`);
  }

  const errText =
    err === "schema"
      ? "نظام الصفحات يحتاج تهيئة قاعدة البيانات (نفّذ ملف migration 0009_content_pages.sql داخل Supabase)."
      : err === "title"
        ? "اكتب عنوان الصفحة."
        : err
          ? "تعذر تنفيذ العملية."
          : "";

  const okText = ok === "deleted" ? "تم حذف الصفحة." : ok === "updated" ? "تم حفظ الصفحة." : "";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">الصفحات</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">إنشاء/تعديل صفحات وأقسامها وربطها بالقائمة</div>
            </div>
            <Badge variant="success">{pages.length} صفحة</Badge>
          </div>

          {errText ? (
            <div className="mt-4 rounded-[var(--radius)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {errText}
            </div>
          ) : null}

          {okText ? (
            <div className="mt-4 rounded-[var(--radius)] border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              {okText}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-semibold">إنشاء صفحة</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">تظهر تلقائياً في القائمة إذا فعّلت “إظهار في القائمة”</div>

            <form action={createPage} className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">العنوان</label>
                <Input name="title" required placeholder="مثال: من نحن" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Slug (اختياري)</label>
                <Input name="slug" placeholder="about-us" />
                <div className="text-xs text-[color:var(--muted)]">إذا تركته فاضي يتم توليده من العنوان</div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">وصف الصفحة (SEO)</label>
                <Textarea name="description" rows={3} placeholder="وصف مختصر يظهر في محركات البحث" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm font-medium">اسم في القائمة (اختياري)</label>
                  <Input name="nav_label" placeholder="من نحن" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">ترتيب القائمة</label>
                  <Input name="nav_order" type="number" min="0" step="1" defaultValue={100} />
                </div>
              </div>
              <div className="space-y-2 rounded-[var(--radius)] border bg-[color:var(--surface-2)] p-4">
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">إظهار في القائمة</span>
                  <input name="show_in_nav" type="checkbox" defaultChecked className="h-4 w-4" />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">نشر (ظاهر للزوار)</span>
                  <input name="is_published" type="checkbox" className="h-4 w-4" />
                </label>
              </div>
              <Button type="submit">إنشاء</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-semibold">قائمة الصفحات</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">اضغط لتعديل الصفحة وإدارة أقسامها</div>

            <div className="mt-4 space-y-3">
              {pages.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/pages/${encodeURIComponent(p.id)}`}
                  className="block rounded-[var(--radius)] border bg-[color:var(--surface)] p-4 hover:bg-[color:var(--surface-2)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{p.title}</div>
                      <div className="mt-1 text-xs text-[color:var(--muted)]">/{p.slug}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {p.show_in_nav ? <Badge>في القائمة</Badge> : <Badge>مخفي</Badge>}
                        {p.is_published ? <Badge variant="success">منشور</Badge> : <Badge variant="warning">مسودة</Badge>}
                      </div>
                    </div>
                    <div className="text-xs text-[color:var(--muted)]">#{p.nav_order}</div>
                  </div>
                </Link>
              ))}
            </div>

            {pages.length === 0 ? (
              <div className="mt-4 rounded-[var(--radius)] border bg-[color:var(--surface-2)] px-4 py-3 text-sm text-[color:var(--muted)]">
                لا توجد صفحات بعد.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


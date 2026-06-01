import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";

type Params = { id: string };

type PageRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  nav_label: string | null;
  nav_order: number;
  show_in_nav: boolean;
  is_published: boolean;
};

type SectionRow = {
  id: string;
  page_id: string;
  type: "hero" | "rich_text" | "cards";
  title: string;
  order_index: number;
  is_enabled: boolean;
  content_json: unknown;
};

function isMissingTableError(error: unknown) {
  const e = error as { message?: string | null; code?: string | null } | null;
  const msg = String(e?.message ?? "").toLowerCase();
  const code = String(e?.code ?? "");
  return code === "42P01" || msg.includes("does not exist") || msg.includes("relation");
}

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

function asString(v: unknown) {
  return typeof v === "string" ? v : "";
}

function parseCardsLines(raw: string) {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((l) => {
    const [t, ...rest] = l.split("|");
    return { title: (t ?? "").trim(), description: rest.join("|").trim() };
  });
}

function stringifyCards(items: { title?: string; description?: string }[]) {
  return items
    .map((it) => `${String(it.title ?? "").trim()} | ${String(it.description ?? "").trim()}`.trim())
    .filter((l) => l !== "|")
    .join("\n");
}

export default async function AdminPageEditor({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ err?: string; ok?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const err = String(sp.err ?? "").trim();
  const ok = String(sp.ok ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
  if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
  if (!isAdmin) redirect("/");

  const [{ data: pageRaw, error: pageErr }, { data: sectionsRaw, error: sectionsErr }] = await Promise.all([
    supabase
      .from("content_pages")
      .select("id,title,slug,description,nav_label,nav_order,show_in_nav,is_published")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("content_sections")
      .select("id,page_id,type,title,order_index,is_enabled,content_json")
      .eq("page_id", id)
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (isMissingTableError(pageErr) || isMissingTableError(sectionsErr)) {
    redirect("/admin/pages?err=schema");
  }

  const page = pageRaw as unknown as PageRow | null;
  const sections = (sectionsRaw ?? []) as unknown as SectionRow[];
  if (!page) redirect("/admin/pages");

  async function updatePage(formData: FormData) {
    "use server";

    const title = String(formData.get("title") ?? "").trim();
    const slugInput = String(formData.get("slug") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const navLabel = String(formData.get("nav_label") ?? "").trim();
    const navOrder = Number(formData.get("nav_order") ?? 100);
    const showInNav = formData.get("show_in_nav") === "on";
    const isPublished = formData.get("is_published") === "on";

    if (!title) redirect(`/admin/pages/${encodeURIComponent(id)}?err=title`);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    const slug = slugifyArabic(slugInput || title);
    const { error } = await supabase
      .from("content_pages")
      .update({
        title,
        slug,
        description,
        nav_label: navLabel || null,
        nav_order: Number.isFinite(navOrder) ? navOrder : 100,
        show_in_nav: showInNav,
        is_published: isPublished,
      })
      .eq("id", id);

    if (error) redirect(`/admin/pages/${encodeURIComponent(id)}?err=failed`);
    redirect(`/admin/pages/${encodeURIComponent(id)}?ok=updated`);
  }

  async function deletePage() {
    "use server";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    await supabase.from("content_pages").delete().eq("id", id);
    redirect("/admin/pages?ok=deleted");
  }

  async function createSection(formData: FormData) {
    "use server";

    const type = String(formData.get("type") ?? "rich_text").trim();
    const title = String(formData.get("title") ?? "").trim();
    const orderIndex = Number(formData.get("order_index") ?? 0);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    const safeType = type === "hero" || type === "cards" ? type : "rich_text";
    const content_json =
      safeType === "hero"
        ? { headline: title || "عنوان", subhead: "", cta_label: "", cta_href: "" }
        : safeType === "cards"
          ? { items: [{ title: "عنوان", description: "وصف مختصر" }] }
          : { body: "" };

    const { error } = await supabase.from("content_sections").insert({
      page_id: id,
      type: safeType,
      title,
      order_index: Number.isFinite(orderIndex) ? orderIndex : 0,
      is_enabled: true,
      content_json,
    });

    if (error) redirect(`/admin/pages/${encodeURIComponent(id)}?err=failed`);
    redirect(`/admin/pages/${encodeURIComponent(id)}?ok=section_created`);
  }

  async function updateSection(formData: FormData) {
    "use server";

    const sectionId = String(formData.get("section_id") ?? "").trim();
    const type = String(formData.get("type") ?? "").trim();
    const title = String(formData.get("title") ?? "").trim();
    const orderIndex = Number(formData.get("order_index") ?? 0);
    const isEnabled = formData.get("is_enabled") === "on";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    const safeType = type === "hero" || type === "cards" ? type : "rich_text";
    let content_json: unknown = {};

    if (safeType === "hero") {
      content_json = {
        headline: String(formData.get("headline") ?? "").trim(),
        subhead: String(formData.get("subhead") ?? "").trim(),
        cta_label: String(formData.get("cta_label") ?? "").trim(),
        cta_href: String(formData.get("cta_href") ?? "").trim(),
      };
    } else if (safeType === "cards") {
      const itemsText = String(formData.get("cards_items") ?? "");
      content_json = { items: parseCardsLines(itemsText) };
    } else {
      content_json = { body: String(formData.get("body") ?? "") };
    }

    const { error } = await supabase
      .from("content_sections")
      .update({
        title,
        order_index: Number.isFinite(orderIndex) ? orderIndex : 0,
        is_enabled: isEnabled,
        content_json,
      })
      .eq("id", sectionId)
      .eq("page_id", id);

    if (error) redirect(`/admin/pages/${encodeURIComponent(id)}?err=failed`);
    redirect(`/admin/pages/${encodeURIComponent(id)}?ok=updated`);
  }

  async function deleteSection(formData: FormData) {
    "use server";

    const sectionId = String(formData.get("section_id") ?? "").trim();

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect(`/login?next=/admin/pages/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    await supabase.from("content_sections").delete().eq("id", sectionId).eq("page_id", id);
    redirect(`/admin/pages/${encodeURIComponent(id)}?ok=updated`);
  }

  const errText =
    err === "title" ? "اكتب عنوان الصفحة." : err ? "تعذر حفظ التغييرات." : "";

  const okText =
    ok === "updated"
      ? "تم الحفظ."
      : ok === "created"
        ? "تم إنشاء الصفحة."
        : ok === "section_created"
          ? "تمت إضافة قسم."
          : "";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="truncate text-sm font-semibold">{page.title}</div>
                {page.is_published ? <Badge variant="success">منشور</Badge> : <Badge variant="warning">مسودة</Badge>}
              </div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">/{page.slug}</div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/admin/pages">
                <Button variant="secondary" size="sm">رجوع</Button>
              </Link>
              <Link href={`/${encodeURIComponent(page.slug)}`}>
                <Button size="sm">فتح الصفحة</Button>
              </Link>
            </div>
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

      <Card>
        <CardContent className="p-5">
          <div className="text-sm font-semibold">إعدادات الصفحة</div>
          <form action={updatePage} className="mt-4 grid grid-cols-1 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">العنوان</label>
              <Input name="title" defaultValue={page.title} required />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Slug</label>
              <Input name="slug" defaultValue={page.slug} required />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">وصف الصفحة (SEO)</label>
              <Textarea name="description" rows={3} defaultValue={page.description} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium">اسم في القائمة (اختياري)</label>
                <Input name="nav_label" defaultValue={page.nav_label ?? ""} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">ترتيب القائمة</label>
                <Input name="nav_order" type="number" min="0" step="1" defaultValue={page.nav_order ?? 100} />
              </div>
            </div>
            <div className="space-y-2 rounded-[var(--radius)] border bg-[color:var(--surface-2)] p-4">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">إظهار في القائمة</span>
                <input name="show_in_nav" type="checkbox" defaultChecked={page.show_in_nav} className="h-4 w-4" />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">نشر (ظاهر للزوار)</span>
                <input name="is_published" type="checkbox" defaultChecked={page.is_published} className="h-4 w-4" />
              </label>
            </div>
            <Button type="submit">حفظ الإعدادات</Button>
          </form>

          <form action={deletePage} className="mt-4">
            <Button type="submit" variant="danger">حذف الصفحة</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">الأقسام</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">أضف أقساماً وتظهر مباشرة داخل الصفحة</div>
            </div>
            <Badge variant="success">{sections.length} قسم</Badge>
          </div>

          <form action={createSection} className="mt-4 grid grid-cols-1 gap-3 rounded-[var(--radius)] border bg-[color:var(--surface-2)] p-4 sm:grid-cols-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-sm font-medium">اسم القسم (اختياري)</label>
              <Input name="title" placeholder="مثال: لماذا R7؟" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">النوع</label>
              <select
                name="type"
                defaultValue="rich_text"
                className="h-11 w-full rounded-[var(--radius)] border border-[color:var(--border)] bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
              >
                <option value="hero">Hero</option>
                <option value="rich_text">نص</option>
                <option value="cards">بطاقات</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">الترتيب</label>
              <Input name="order_index" type="number" min="0" step="1" defaultValue={sections.length * 10} />
            </div>
            <div className="sm:col-span-4">
              <Button type="submit">إضافة قسم</Button>
            </div>
          </form>

          <div className="mt-4 space-y-4">
            {sections.map((s) => {
              const j = (s.content_json ?? {}) as Record<string, unknown>;
              const heroHeadline = s.type === "hero" ? asString(j.headline) : "";
              const heroSubhead = s.type === "hero" ? asString(j.subhead) : "";
              const heroCtaLabel = s.type === "hero" ? asString(j.cta_label) : "";
              const heroCtaHref = s.type === "hero" ? asString(j.cta_href) : "";

              const richBody = s.type === "rich_text" ? asString(j.body) : "";

              const cardsItems =
                s.type === "cards"
                  ? stringifyCards(
                      (Array.isArray(j.items) ? j.items : []).map((it) => ({
                        title: asString((it as { title?: unknown }).title),
                        description: asString((it as { description?: unknown }).description),
                      })),
                    )
                  : "";

              return (
                <Card key={s.id}>
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-semibold">{s.title || "بدون عنوان"}</div>
                          <Badge>{s.type}</Badge>
                          {s.is_enabled ? <Badge variant="success">مفعل</Badge> : <Badge variant="warning">موقوف</Badge>}
                        </div>
                      </div>
                      <form action={deleteSection}>
                        <input type="hidden" name="section_id" value={s.id} />
                        <Button type="submit" variant="danger" size="sm">
                          حذف
                        </Button>
                      </form>
                    </div>

                    <form action={updateSection} className="mt-4 space-y-3">
                      <input type="hidden" name="section_id" value={s.id} />
                      <input type="hidden" name="type" value={s.type} />

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-sm font-medium">عنوان القسم</label>
                          <Input name="title" defaultValue={s.title} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-medium">الترتيب</label>
                          <Input name="order_index" type="number" min="0" step="1" defaultValue={s.order_index} />
                        </div>
                      </div>

                      <div className="space-y-2 rounded-[var(--radius)] border bg-[color:var(--surface-2)] p-4">
                        <label className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium">تفعيل القسم</span>
                          <input name="is_enabled" type="checkbox" defaultChecked={s.is_enabled} className="h-4 w-4" />
                        </label>
                      </div>

                      {s.type === "hero" ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-sm font-medium">العنوان الرئيسي</label>
                            <Input name="headline" defaultValue={heroHeadline} />
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-sm font-medium">وصف مختصر</label>
                            <Textarea name="subhead" rows={3} defaultValue={heroSubhead} />
                          </div>
                          <div className="space-y-1">
                            <label className="text-sm font-medium">زر (عنوان)</label>
                            <Input name="cta_label" defaultValue={heroCtaLabel} />
                          </div>
                          <div className="space-y-1">
                            <label className="text-sm font-medium">زر (رابط)</label>
                            <Input name="cta_href" defaultValue={heroCtaHref} placeholder="/products" />
                          </div>
                        </div>
                      ) : null}

                      {s.type === "rich_text" ? (
                        <div className="space-y-1">
                          <label className="text-sm font-medium">النص</label>
                          <Textarea name="body" rows={7} defaultValue={richBody} placeholder="اكتب محتوى القسم…" />
                        </div>
                      ) : null}

                      {s.type === "cards" ? (
                        <div className="space-y-1">
                          <label className="text-sm font-medium">البطاقات</label>
                          <Textarea
                            name="cards_items"
                            rows={7}
                            defaultValue={cardsItems}
                            placeholder={"العنوان | الوصف\nالعنوان | الوصف"}
                          />
                          <div className="text-xs text-[color:var(--muted)]">كل سطر يمثل بطاقة: عنوان | وصف</div>
                        </div>
                      ) : null}

                      <Button type="submit">حفظ القسم</Button>
                    </form>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {sections.length === 0 ? (
            <div className="mt-4 rounded-[var(--radius)] border bg-[color:var(--surface-2)] px-4 py-3 text-sm text-[color:var(--muted)]">
              لا توجد أقسام بعد.
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}


import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContentPageBySlug, getContentSections } from "@/lib/content";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

export const dynamic = "force-dynamic";

type Params = { slug: string };

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function asArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

export default async function ContentPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const safeSlug = decodeURIComponent(String(slug ?? "")).trim();
  if (!safeSlug) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };

  const page = await getContentPageBySlug(safeSlug);
  if (!page) notFound();
  if (!page.is_published && !isAdmin) notFound();

  const sections = await getContentSections(page.id, Boolean(isAdmin));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{page.title}</h1>
          {page.description ? (
            <p className="mt-2 max-w-3xl text-sm leading-7 text-[color:var(--muted)]">
              {page.description}
            </p>
          ) : null}
        </div>
        {isAdmin && !page.is_published ? <Badge variant="warning">مسودة</Badge> : null}
      </div>

      <div className="mt-8 space-y-6">
        {sections.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-sm font-semibold">لا يوجد محتوى بعد</div>
              {isAdmin ? (
                <div className="mt-4">
                  <Link href="/admin/pages">
                    <Button variant="secondary">إدارة الصفحات</Button>
                  </Link>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {sections.map((s) => {
          if (s.type === "hero") {
            const j = (s.content_json ?? {}) as Record<string, unknown>;
            const headline = asString(j.headline) || s.title || page.title;
            const subhead = asString(j.subhead);
            const ctaLabel = asString(j.cta_label);
            const ctaHref = asString(j.cta_href);
            return (
              <Card key={s.id} className="overflow-hidden">
                <div className="r7-animated-line opacity-70" />
                <CardContent className="p-7 sm:p-10">
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/20 px-3 py-1 text-xs font-semibold text-white">
                      <span className="h-2 w-2 rounded-full bg-[color:var(--accent)]" />
                      قسم
                    </div>
                    <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-4xl">{headline}</h2>
                    {subhead ? (
                      <p className="mt-3 text-sm leading-7 text-[color:var(--muted)] sm:text-base">{subhead}</p>
                    ) : null}
                    {ctaLabel && ctaHref ? (
                      <div className="mt-6">
                        <Link href={ctaHref}>
                          <Button>{ctaLabel}</Button>
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          }

          if (s.type === "cards") {
            const j = (s.content_json ?? {}) as Record<string, unknown>;
            const items = asArray(j.items).map((it) => (it ?? {}) as Record<string, unknown>);
            return (
              <div key={s.id}>
                {s.title ? <h2 className="text-lg font-semibold tracking-tight">{s.title}</h2> : null}
                <div className={s.title ? "mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
                  {items.map((it, idx) => (
                    <Card key={`${s.id}-${idx}`}>
                      <CardContent className="p-6">
                        <div className="text-sm font-semibold">{asString(it.title) || "عنصر"}</div>
                        {asString(it.description) ? (
                          <div className="mt-2 text-sm leading-7 text-[color:var(--muted)]">{asString(it.description)}</div>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          }

          const j = (s.content_json ?? {}) as Record<string, unknown>;
          const body = asString(j.body);
          return (
            <Card key={s.id}>
              <CardContent className="p-6 sm:p-8">
                {s.title ? <h2 className="text-lg font-semibold tracking-tight">{s.title}</h2> : null}
                <div className={s.title ? "mt-3 whitespace-pre-wrap text-sm leading-7 text-[color:var(--muted)]" : "whitespace-pre-wrap text-sm leading-7 text-[color:var(--muted)]"}>
                  {body}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}


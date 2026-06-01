import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import AddToCartInlineButton from "@/components/cart/AddToCartInlineButton";

export const dynamic = "force-dynamic";

type ProductListRow = {
  id: string;
  title: string;
  description: string;
  price_sar: number;
  inventory_enabled: boolean;
  stock: number | null;
  image_url?: string | null;
  category?: string | null;
};

type SortKey = "newest" | "price_asc" | "price_desc" | "title_asc";

function normalizeSort(value: unknown): SortKey {
  const v = String(value ?? "").trim();
  if (v === "price_asc" || v === "price_desc" || v === "title_asc") return v;
  return "newest";
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const category = String(sp.category ?? "").trim();
  const sort = normalizeSort(sp.sort);

  const supabase = await createClient();
  let products: ProductListRow[] = [];
  let supportsCategory = true;
  let supportsImages = true;
  const sortOrder =
    sort === "price_asc"
      ? { column: "price_sar", ascending: true }
      : sort === "price_desc"
        ? { column: "price_sar", ascending: false }
        : sort === "title_asc"
          ? { column: "title", ascending: true }
          : { column: "created_at", ascending: false };

  const first = await supabase
    .from("products")
    .select("id,title,description,price_sar,inventory_enabled,stock,image_url,category")
    .order(sortOrder.column, { ascending: sortOrder.ascending });
  if (isMissingColumnError(first.error)) {
    supportsCategory = false;
    supportsImages = false;
    const fallback = await supabase
      .from("products")
      .select("id,title,description,price_sar,inventory_enabled,stock")
      .order(sortOrder.column === "created_at" ? "created_at" : sortOrder.column, {
        ascending: sortOrder.ascending,
      });
    products = (fallback.data ?? []) as ProductListRow[];
  } else {
    products = (first.data ?? []) as ProductListRow[];
  }

  const list = (products ?? []).filter((p) => {
    if (supportsCategory && category && category !== "all") {
      if (String(p.category ?? "") !== category) return false;
    }
    if (!q) return true;
    const hay = `${p.title ?? ""} ${p.description ?? ""} ${p.category ?? ""}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const categories = supportsCategory
    ? Array.from(new Set((products ?? []).map((p) => String(p.category ?? "")).filter(Boolean)))
    : [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">المتجر</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            منتجات رقمية جاهزة للتسليم بعد الدفع: رابط تحميل + كود (حسب المنتج).
          </p>
        </div>
        <div className="text-sm font-semibold text-[color:var(--muted)]">{list.length} منتج</div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <form className="sm:col-span-2">
          <input type="hidden" name="category" value={category} />
          <input type="hidden" name="sort" value={sort} />
          <label className="sr-only" htmlFor="q">
            بحث
          </label>
          <Input id="q" name="q" defaultValue={q} placeholder="بحث باسم المنتج أو الفئة…" />
        </form>
        {supportsCategory ? (
          <form>
            <input type="hidden" name="q" value={q} />
            <input type="hidden" name="sort" value={sort} />
            <label className="sr-only" htmlFor="category">
              الفئة
            </label>
            <select
              id="category"
              name="category"
              defaultValue={category || "all"}
              className="h-11 w-full rounded-2xl border bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
            >
              <option value="all">كل الفئات</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </form>
        ) : (
          <div className="rounded-2xl border bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--muted)]">
            الفلاتر والصور تحتاج تهيئة قاعدة البيانات.
          </div>
        )}
        <form>
          <input type="hidden" name="q" value={q} />
          <input type="hidden" name="category" value={category} />
          <label className="sr-only" htmlFor="sort">
            الفرز
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-11 w-full rounded-2xl border bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
          >
            <option value="newest">الأحدث</option>
            <option value="price_asc">الأقل سعر</option>
            <option value="price_desc">الأعلى سعر</option>
            <option value="title_asc">الاسم (أ-ي)</option>
          </select>
        </form>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p, idx) => {
          const soldOut = p.inventory_enabled && (p.stock ?? 0) <= 0;
          return (
            <Link key={p.id} href={`/products/${p.id}`} className="block">
              <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-2xl border bg-white/5">
                    {supportsImages && p.image_url ? (
                      <Image
                        src={p.image_url}
                        alt={p.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 33vw"
                        className="object-cover"
                        priority={idx === 0}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <div className="relative h-12 w-12 overflow-hidden rounded-2xl border bg-white/10">
                          <Image src="/brand/r7-mark.svg" alt="R7" fill />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold">{p.title}</h2>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {p.category ? <Badge>{p.category}</Badge> : null}
                        {soldOut ? <Badge variant="warning">نفذت الكمية</Badge> : <Badge variant="success">متاح</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="text-sm font-semibold">{p.price_sar} SAR</div>
                      <AddToCartInlineButton productId={p.id} disabled={soldOut} />
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[color:var(--muted)]">{p.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-[color:var(--foreground)]">تفاصيل المنتج</div>
                    <div className="text-xs font-semibold text-[color:var(--muted)]">اضغط للدخول</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {list.length === 0 ? (
        <Card className="mt-10">
          <CardContent className="p-6">
            <div className="text-sm font-semibold">ما فيه نتائج</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">جرّب تغيير البحث أو الفئة.</div>
            <div className="mt-4">
              <Link href="/products">
                <span className="inline-flex rounded-xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-black/30">
                  تصفير الفلاتر
                </span>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

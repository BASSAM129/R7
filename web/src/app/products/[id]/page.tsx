import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isMissingColumnError } from "@/lib/supabase/errors";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import AddToCartButton from "@/components/cart/AddToCartButton";

export const dynamic = "force-dynamic";

type Params = { id: string };

type SearchParams = { sold?: string };

type ProductDetailsRow = {
  id: string;
  title: string;
  description: string;
  price_sar: number;
  inventory_enabled: boolean;
  stock: number | null;
  image_url?: string | null;
  category?: string | null;
  delivery_type?: string | null;
  instructions?: string | null;
};

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const { sold } = await searchParams;
  const supabase = await createClient();

  let supportsExtras = true;
  const first = await supabase
    .from("products")
    .select("id,title,description,price_sar,inventory_enabled,stock,image_url,category,delivery_type,instructions")
    .eq("id", id)
    .maybeSingle();
  let product: ProductDetailsRow | null = (first.data as ProductDetailsRow | null) ?? null;
  if (isMissingColumnError(first.error)) {
    supportsExtras = false;
    const fallback = await supabase
      .from("products")
      .select("id,title,description,price_sar,inventory_enabled,stock")
      .eq("id", id)
      .maybeSingle();
    product = fallback.data
      ? ({
          ...(fallback.data as Omit<ProductDetailsRow, "image_url" | "category" | "delivery_type" | "instructions">),
          image_url: null,
          category: null,
          delivery_type: "download_and_code",
          instructions: "",
        } satisfies ProductDetailsRow)
      : null;
  }

  if (!product) redirect("/products");
  const productId = product.id;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: reviewsData, error: reviewsErr } = await supabase
    .from("product_reviews")
    .select("id,rating,comment,created_at,user_id")
    .eq("product_id", product.id)
    .order("created_at", { ascending: false })
    .limit(12);

  const reviews = reviewsErr ? [] : reviewsData ?? [];

  const avg =
    (reviews ?? []).length === 0
      ? null
      : (reviews ?? []).reduce((sum, r) => sum + Number(r.rating ?? 0), 0) /
        (reviews ?? []).length;

  const { data: buyerRow, error: buyerErr } = user
    ? await supabase
        .from("order_items")
        .select("id,orders!inner(status,user_id)")
        .eq("product_id", product.id)
        .eq("orders.user_id", user.id)
        .eq("orders.status", "completed")
        .limit(1)
        .maybeSingle()
    : { data: null, error: null };

  const canReview = Boolean(user && buyerRow && !buyerErr);

  async function submitReview(formData: FormData) {
    "use server";

    const rating = Number(formData.get("rating") ?? 0);
    const comment = String(formData.get("comment") ?? "").trim();

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect(`/login?next=/products/${productId}`);

    await supabase.from("product_reviews").upsert(
      {
        product_id: productId,
        user_id: user.id,
        rating: Number.isFinite(rating) ? rating : 0,
        comment,
      },
      { onConflict: "product_id,user_id" },
    );

    redirect(`/products/${productId}`);
  }

  const soldOut = product.inventory_enabled && (product.stock ?? 0) <= 0;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <Link
        href="/products"
        className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
      >
        رجوع للمتجر
      </Link>

      {sold ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          نفذت الكمية لهذا المنتج
        </div>
      ) : null}
      <Card className="mt-4">
        <CardContent className="p-6 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border bg-white/5">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 800px"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <div className="relative h-16 w-16 overflow-hidden rounded-3xl border bg-white/10">
                    <Image src="/brand/r7-mark.svg" alt="R7" fill />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    {product.title}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant={soldOut ? "warning" : "success"}>
                      {soldOut ? "نفذت الكمية" : "متاح"}
                    </Badge>
                    {supportsExtras && product.category ? <Badge>{product.category}</Badge> : null}
                    {supportsExtras ? (
                      <Badge>
                        {product.delivery_type === "download"
                          ? "تحميل"
                          : product.delivery_type === "code"
                            ? "كود"
                            : "تحميل + كود"}
                      </Badge>
                    ) : null}
                    {product.inventory_enabled ? (
                      <Badge>المخزون: {product.stock ?? 0}</Badge>
                    ) : (
                      <Badge>غير محدود</Badge>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border bg-[color:var(--background)] px-4 py-3 text-right">
                  <div className="text-xs text-[color:var(--muted)]">السعر</div>
                  <div className="text-lg font-semibold">{product.price_sar} SAR</div>
                </div>
              </div>

              <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[color:var(--muted)]">
                {product.description}
              </p>

              <div className="mt-8 flex flex-col gap-2">
                <AddToCartButton productId={product.id} disabled={soldOut} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {supportsExtras && String(product.instructions ?? "").trim() !== "" ? (
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="text-sm font-semibold">تعليمات الاستخدام</div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[color:var(--muted)]">
              {product.instructions}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card className="mt-6">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">التقييمات</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                {avg === null
                  ? "لا توجد تقييمات بعد"
                  : `${avg.toFixed(1)} / 5 • ${(reviews ?? []).length} تقييم`}
              </div>
            </div>
            {canReview ? <Badge variant="success">يمكنك التقييم</Badge> : <Badge>غير متاح</Badge>}
          </div>

          {canReview ? (
            <form action={submitReview} className="mt-5 grid grid-cols-1 gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm font-medium">التقييم</label>
                  <select
                    name="rating"
                    defaultValue="5"
                    className="h-11 w-full rounded-xl border bg-[color:var(--surface)] px-3 text-sm text-[color:var(--foreground)] outline-none transition focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)]"
                  >
                    <option value="5">5</option>
                    <option value="4">4</option>
                    <option value="3">3</option>
                    <option value="2">2</option>
                    <option value="1">1</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">تعليق (اختياري)</label>
                  <input
                    name="comment"
                    placeholder="اكتب ملاحظتك عن المنتج"
                    className="h-11 w-full rounded-xl border bg-[color:var(--surface)] px-3 text-sm text-[color:var(--foreground)] outline-none transition placeholder:text-[color:var(--muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)]"
                  />
                </div>
              </div>
              <Button type="submit">إرسال التقييم</Button>
            </form>
          ) : (
            <div className="mt-5 rounded-2xl border bg-[color:var(--background)] p-4 text-sm text-[color:var(--muted)]">
              التقييم متاح فقط بعد إتمام الطلب.
            </div>
          )}

          {(reviews ?? []).length > 0 ? (
            <div className="mt-6 space-y-3">
              {(reviews ?? []).map((r) => (
                <div key={r.id} className="rounded-2xl border bg-[color:var(--background)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold">
                      {Array.from({ length: 5 }).map((_, i) =>
                        i < Number(r.rating ?? 0) ? "★" : "☆",
                      )}
                    </div>
                    <div className="text-xs text-[color:var(--muted)]">
                      {new Date(r.created_at).toLocaleDateString("ar-SA")}
                    </div>
                  </div>
                  {String(r.comment ?? "").trim() !== "" ? (
                    <div className="mt-2 text-sm text-[color:var(--muted)]">
                      {r.comment}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AddToCartInlineButton from "@/components/cart/AddToCartInlineButton";

export const dynamic = "force-dynamic";

type ProductCardRow = {
  id: string;
  title: string;
  description: string;
  price_sar: number;
  inventory_enabled: boolean;
  stock: number | null;
  image_url?: string | null;
};

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };

  let products: ProductCardRow[] = [];
  const first = await supabase
    .from("products")
    .select("id,title,description,price_sar,inventory_enabled,stock,image_url")
    .order("created_at", { ascending: false });
  if (isMissingColumnError(first.error)) {
    const fallback = await supabase
      .from("products")
      .select("id,title,description,price_sar,inventory_enabled,stock")
      .order("created_at", { ascending: false });
    products = (fallback.data ?? []) as ProductCardRow[];
  } else {
    products = (first.data ?? []) as ProductCardRow[];
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="relative overflow-hidden rounded-3xl border bg-[color:var(--surface)] shadow-sm">
        <div className="pointer-events-none absolute inset-0 opacity-100">
          <Image
            src="/brand/hero.svg"
            alt=""
            fill
            priority
            className="object-cover"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/25 to-transparent" />
        <div className="relative p-6 sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                متجر منظم — دعم سريع
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                R7 STORE
              </h1>
              <p className="mt-3 text-sm leading-7 text-zinc-200 sm:text-base">
                متجر منظم بتجربة استخدام واضحة، وتسجيل دخول آمن، وإشعارات فورية عند إنشاء الطلبات.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Badge variant="success">موثوق</Badge>
                <Badge>تسجيل آمن</Badge>
                <Badge>إشعارات فورية</Badge>
              </div>
              <div className="mt-6 r7-animated-line w-full max-w-md opacity-90" />
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a href="https://discord.gg/R77" target="_blank" rel="noreferrer">
                  <Button className="w-full sm:w-auto">Discord</Button>
                </a>
                <Link href="/login">
                  <Button className="w-full sm:w-auto" variant="secondary">
                    تسجيل الدخول
                  </Button>
                </Link>
                {isAdmin ? (
                  <Link href="/admin">
                    <Button className="w-full sm:w-auto" variant="secondary">
                      لوحة التحكم
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
            <div className="hidden sm:block">
              <div className="relative h-28 w-28 overflow-hidden rounded-3xl border border-white/15 bg-black/25">
                <Image src="/brand/r7-mark.svg" alt="R7" fill />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-[color:var(--background)] text-sm font-semibold">
                1
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold">تجربة واضحة</div>
                <div className="mt-1 text-sm leading-6 text-[color:var(--muted)]">
                  تنقّل سهل يساعد العميل يوصل للمنتج بسرعة وبوضوح.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-[color:var(--background)] text-sm font-semibold">
                2
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold">إشعارات فورية</div>
                <div className="mt-1 text-sm leading-6 text-[color:var(--muted)]">
                  متابعة الطلبات تلقائيًا مع تنبيهات مباشرة داخل ديسكورد.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-[color:var(--background)] text-sm font-semibold">
                3
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold">متابعة مرتبة</div>
                <div className="mt-1 text-sm leading-6 text-[color:var(--muted)]">
                  لوحة تحكم مرتبة لمتابعة المنتجات والطلبات.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">المنتجات</h2>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            تصفح أحدث المنتجات المتاحة
          </p>
        </div>
        <div className="hidden text-sm font-semibold text-[color:var(--muted)] sm:block">
          {products?.length ?? 0} منتج
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(products ?? []).map((p, idx) => {
          const soldOut = p.inventory_enabled && (p.stock ?? 0) <= 0;
          return (
            <Link key={p.id} href={`/products/${p.id}`} className="block">
              <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-2xl border bg-white/5">
                    {p.image_url ? (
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
                        {soldOut ? (
                          <Badge variant="warning">نفذت الكمية</Badge>
                        ) : (
                          <Badge variant="success">متاح</Badge>
                        )}
                        {p.inventory_enabled ? (
                          <Badge>مخزون: {p.stock ?? 0}</Badge>
                        ) : (
                          <Badge>غير محدود</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="text-sm font-semibold">{p.price_sar} SAR</div>
                      <AddToCartInlineButton productId={p.id} disabled={soldOut} />
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[color:var(--muted)]">
                    {p.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-[color:var(--foreground)]">
                      تفاصيل المنتج
                    </div>
                    <div className="text-xs font-semibold text-[color:var(--muted)]">
                      اضغط للدخول
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {(products ?? []).length === 0 ? (
        <Card className="mt-10">
          <CardContent className="p-6">
            <div className="text-sm font-semibold">ما فيه منتجات الآن</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">
              أضف أول منتج من لوحة التحكم عشان يبدأ المتجر يطلع بشكل كامل.
            </div>
            <div className="mt-4">
              {isAdmin ? (
                <Link href="/admin/products/new">
                  <Button>إضافة منتج</Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button variant="secondary">تسجيل دخول</Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

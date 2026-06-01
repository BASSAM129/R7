import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { getContentNav } from "@/lib/content";
import Button from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import CartButton from "@/components/cart/CartButton";

export default async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  const contentNav = await getContentNav(false);
  const navLinkClass =
    "rounded-[var(--radius)] px-3 py-2 text-sm text-[color:var(--muted)] transition hover:bg-[color:var(--surface-2)] hover:text-[color:var(--foreground)]";

  return (
    <header className="sticky top-0 z-50 border-b border-[color:var(--border)] bg-[color:var(--surface)]/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-2 py-1 text-base font-semibold"
          >
            <span className="relative h-9 w-9 overflow-hidden rounded-[var(--radius)] border border-[color:var(--border)] bg-black/30">
              <Image src="/brand/r7-mark.svg" alt="R7" fill />
            </span>
            <span>R7 STORE</span>
          </Link>
          <span className="hidden text-xs text-[color:var(--muted)] sm:inline">
            تجربة شراء موثوقة — إشعارات فورية
          </span>
        </div>

        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-2 sm:flex">
            <a
              href="https://discord.gg/R77"
              target="_blank"
              rel="noreferrer"
              className={cx(navLinkClass)}
            >
              Discord
            </a>
            <Link href="/products" className={cx(navLinkClass)}>
              المتجر
            </Link>
            {contentNav.map((it) => (
              <Link key={it.id} href={`/${encodeURIComponent(it.slug)}`} className={cx(navLinkClass)}>
                {it.nav_label ?? it.title}
              </Link>
            ))}
            <CartButton />
            {user ? (
              <Link href="/orders" className={cx(navLinkClass)}>
                طلباتي
              </Link>
            ) : null}
            {user ? (
              <Link href="/account" className={cx(navLinkClass)}>
                حسابي
              </Link>
            ) : null}
            <div className="mx-1 hidden h-6 w-px bg-[color:var(--border)] sm:block" />
            {user ? (
              <form action="/auth/signout" method="post">
                <Button variant="secondary" size="sm" type="submit">
                  تسجيل خروج
                </Button>
              </form>
            ) : (
              <>
                <Link href="/staff/login">
                  <Button variant="secondary" size="sm">
                    دخول موظف
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" size="sm">
                    دخول
                  </Button>
                </Link>
              </>
            )}
          </nav>

          <details className="relative sm:hidden">
            <summary
              className={cx(
                "inline-flex h-9 items-center justify-center rounded-xl border bg-[color:var(--surface)] px-3 text-sm font-semibold text-[color:var(--foreground)] shadow-sm transition hover:bg-[color:var(--background)]",
                "select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)]",
              )}
            >
              القائمة
            </summary>
            <div className="absolute left-0 mt-2 w-[min(92vw,20rem)] overflow-hidden rounded-2xl border bg-[color:var(--surface)] shadow-lg">
              <div className="p-2">
                <a
                  href="https://discord.gg/R77"
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
                >
                  Discord
                </a>
                <Link
                  href="/products"
                  className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
                >
                  المتجر
                </Link>
                {contentNav.map((it) => (
                  <Link
                    key={it.id}
                    href={`/${encodeURIComponent(it.slug)}`}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
                  >
                    {it.nav_label ?? it.title}
                  </Link>
                ))}
                <CartButton />
                {user ? (
                  <Link
                    href="/orders"
                    className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
                  >
                    طلباتي
                  </Link>
                ) : null}
                {user ? (
                  <Link
                    href="/account"
                    className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[color:var(--background)]"
                  >
                    حسابي
                  </Link>
                ) : null}

                <div className="my-2 h-px bg-[color:var(--border)]" />

                {user ? (
                  <form action="/auth/signout" method="post">
                    <Button className="w-full" variant="secondary" size="sm" type="submit">
                      تسجيل خروج
                    </Button>
                  </form>
                ) : (
                  <div className="grid gap-2">
                    <Link href="/staff/login" className="block">
                      <Button className="w-full" variant="secondary" size="sm">
                        دخول موظف
                      </Button>
                    </Link>
                    <Link href="/login" className="block">
                      <Button className="w-full" variant="secondary" size="sm">
                        دخول
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

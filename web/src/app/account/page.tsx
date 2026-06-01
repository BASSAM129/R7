import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/account");

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">الحساب</h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">{user.email}</p>
        </div>
        <Badge variant="success">مفعّل</Badge>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-semibold">الأمان</div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">تفعيل المصادقة الثنائية (2FA)</div>
            <Link
              className="mt-5 inline-flex rounded-xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] hover:bg-black/30"
              href="/account/security"
            >
              إعدادات 2FA
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-semibold">الطلبات</div>
            <div className="mt-2 text-xs text-[color:var(--muted)]">عرض طلباتك السابقة</div>
            <Link
              className="mt-5 inline-flex rounded-xl border bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] hover:bg-black/30"
              href="/orders"
            >
              طلباتي
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

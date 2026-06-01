import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath } from "@/lib/redirect";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";

type SearchParams = { next?: string; err?: string };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { next, err } = await searchParams;

  async function signIn(formData: FormData) {
    "use server";

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      redirect(`/login?err=cfg&next=${encodeURIComponent(String(formData.get("next") ?? "/"))}`);
    }

    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const nextPath = getSafeNextPath(String(formData.get("next") ?? "/"));

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = String(error.message ?? "").toLowerCase();
      if (msg.includes("email not confirmed")) redirect(`/login?err=confirm&next=${encodeURIComponent(nextPath)}`);
      redirect(`/login?err=1&next=${encodeURIComponent(nextPath)}`);
    }
    redirect(nextPath);
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border bg-[color:var(--surface)] shadow-sm">
          <div className="relative h-10 w-10">
            <Image src="/brand/r7-mark.svg" alt="R7" fill />
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">تسجيل الدخول</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          استخدم البريد أو سجّل عبر Discord
        </p>
      </div>

      {err ? (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {err === "cfg"
            ? "النظام غير مهيأ حالياً (مفاتيح Supabase غير مضبوطة)."
            : err === "confirm"
              ? "بريدك غير مُؤكد. افتح رسالة التأكيد ثم حاول تسجيل الدخول."
              : err === "oauth"
                ? "تعذر تسجيل الدخول عبر Discord (تأكد من تفعيل Discord Provider داخل Supabase وإضافة Redirect URL)."
                : "بيانات الدخول غير صحيحة"}
        </div>
      ) : null}

      <Card className="mt-6">
        <CardContent className="p-6">
          <a href={`/auth/discord?next=${encodeURIComponent(next ?? "/")}`}>
            <Button className="w-full" type="button">
              تسجيل الدخول عبر Discord
            </Button>
          </a>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[color:var(--border)]" />
            <div className="text-xs text-[color:var(--muted)]">أو</div>
            <div className="h-px flex-1 bg-[color:var(--border)]" />
          </div>
          <form action={signIn} className="space-y-4">
            <input type="hidden" name="next" value={next ?? "/"} />
            <div className="space-y-1">
              <label className="text-sm font-medium">البريد</label>
              <Input name="email" type="email" required placeholder="you@example.com" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">كلمة المرور</label>
              <Input name="password" type="password" required />
            </div>
            <Button className="w-full" type="submit">
              دخول
            </Button>
            <div className="text-center text-sm text-[color:var(--muted)]">
              موظف؟{" "}
              <Link className="font-semibold text-[color:var(--foreground)]" href="/staff/login">
                تسجيل دخول الموظف
              </Link>
            </div>
            <div className="text-center text-sm text-[color:var(--muted)]">
              ما عندك حساب؟{" "}
              <Link className="font-semibold text-[color:var(--foreground)]" href="/signup">
                إنشاء حساب
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

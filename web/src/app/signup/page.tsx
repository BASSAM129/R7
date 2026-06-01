import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath } from "@/lib/redirect";
import { sendDiscordLog } from "@/lib/discord";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";

type SearchParams = { err?: string; next?: string };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { err, next } = await searchParams;

  async function signUp(formData: FormData) {
    "use server";

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      redirect(`/signup?err=cfg&next=${encodeURIComponent(String(formData.get("next") ?? "/"))}`);
    }

    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const nextPath = getSafeNextPath(String(formData.get("next") ?? "/"));

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      const msg = String(error.message ?? "").toLowerCase();
      if (msg.includes("disabled")) redirect(`/signup?err=disabled&next=${encodeURIComponent(nextPath)}`);
      if (msg.includes("already registered")) redirect(`/signup?err=exists&next=${encodeURIComponent(nextPath)}`);
      redirect(`/signup?err=1&next=${encodeURIComponent(nextPath)}`);
    }
    if (data?.user?.id) {
      await sendDiscordLog(`مستخدم جديد: ${email} | ${String(data.user.id).slice(0, 8)}`);
    }
    if (!data?.session) {
      redirect(`/login?err=confirm&next=${encodeURIComponent(nextPath)}`);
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
        <h1 className="text-2xl font-semibold tracking-tight">إنشاء حساب</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          حساب واحد يساعدك تتابع طلباتك وتفاصيل حسابك
        </p>
      </div>

      {err ? (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {err === "cfg"
            ? "النظام غير مهيأ حالياً (مفاتيح Supabase غير مضبوطة)."
            : err === "disabled"
              ? "إنشاء الحسابات متوقف حالياً من إعدادات Supabase."
              : err === "exists"
                ? "البريد مسجل مسبقاً. جرّب تسجيل الدخول."
                : err === "oauth"
                  ? "تعذر إنشاء/تسجيل الدخول عبر Discord (تأكد من تفعيل Discord Provider داخل Supabase وإضافة Redirect URL)."
                  : "تعذر إنشاء الحساب"}
        </div>
      ) : null}

      <Card className="mt-6">
        <CardContent className="p-6">
          <a href={`/auth/discord?next=${encodeURIComponent(next ?? "/")}`}>
            <Button className="w-full" type="button">
              المتابعة عبر Discord
            </Button>
          </a>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[color:var(--border)]" />
            <div className="text-xs text-[color:var(--muted)]">أو</div>
            <div className="h-px flex-1 bg-[color:var(--border)]" />
          </div>
          <form action={signUp} className="space-y-4">
            <input type="hidden" name="next" value={next ?? "/"} />
            <div className="space-y-1">
              <label className="text-sm font-medium">البريد</label>
              <Input name="email" type="email" required placeholder="you@example.com" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">كلمة المرور</label>
              <Input name="password" type="password" required minLength={8} />
              <div className="text-xs text-[color:var(--muted)]">8 أحرف على الأقل</div>
            </div>
            <Button className="w-full" type="submit">
              إنشاء
            </Button>
            <div className="text-center text-sm text-[color:var(--muted)]">
              عندك حساب؟{" "}
              <Link className="font-semibold text-[color:var(--foreground)]" href="/login">
                تسجيل دخول
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";

type SearchParams = { next?: string; err?: string };

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { err } = await searchParams;

  async function signIn(formData: FormData) {
    "use server";

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      redirect("/staff/login?err=cfg");
    }

    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      redirect("/staff/login?err=1");
    }
    redirect("/admin");
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border bg-[color:var(--surface)] shadow-sm">
          <div className="relative h-10 w-10">
            <Image src="/brand/r7-mark.svg" alt="R7" fill />
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">تسجيل دخول الموظف</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">هذا الدخول مخصص للإدارة والموظفين فقط</p>
      </div>

      {err ? (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {err === "cfg" ? "النظام غير مهيأ حالياً (مفاتيح Supabase غير مضبوطة)." : "بيانات الدخول غير صحيحة"}
        </div>
      ) : null}

      <Card className="mt-6">
        <CardContent className="p-6">
          <form action={signIn} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">البريد</label>
              <Input name="email" type="email" required placeholder="you@example.com" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">كلمة المرور</label>
              <Input name="password" type="password" required />
            </div>
            <Button className="w-full" type="submit">
              دخول الموظف
            </Button>
            <div className="text-center text-sm text-[color:var(--muted)]">
              عميل؟{" "}
              <Link className="font-semibold text-[color:var(--foreground)]" href="/login">
                تسجيل دخول العميل
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

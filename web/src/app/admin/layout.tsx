import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };

  if (!user) redirect("/login?next=/admin");
  const isConfirmed = Boolean((user as unknown as { email_confirmed_at?: string | null; confirmed_at?: string | null }).email_confirmed_at) ||
    Boolean((user as unknown as { email_confirmed_at?: string | null; confirmed_at?: string | null }).confirmed_at);
  if (!isConfirmed) redirect("/login?err=confirm&next=/admin");
  if (!isAdmin) redirect("/");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-8">
      <aside className="hidden w-72 shrink-0 flex-col gap-4 lg:flex">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">لوحة التحكم</div>
                <div className="mt-1 text-xs text-[color:var(--muted)]">إدارة المتجر</div>
              </div>
              <Badge variant="success">Admin</Badge>
            </div>
            <div className="mt-4">
              <AdminNav />
            </div>
          </CardContent>
        </Card>
      </aside>

      <div className="min-w-0 flex-1 space-y-6">
        <div className="lg:hidden">
          <details className="group rounded-2xl border bg-[color:var(--surface)]">
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-semibold select-none">
              القائمة
              <span className="text-xs text-[color:var(--muted)] group-open:hidden">فتح</span>
              <span className="text-xs text-[color:var(--muted)] hidden group-open:inline">إغلاق</span>
            </summary>
            <div className="border-t p-4">
              <AdminNav onNavigate={() => {}} />
            </div>
          </details>
        </div>

        {children}
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SubmitButton from "@/components/ui/SubmitButton";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
  if (!user) redirect("/login?next=/admin/coupons");
  if (!isAdmin) redirect("/");

  const { data: coupons } = await supabase
    .from("coupons")
    .select("id,code,discount_type,amount,is_active,starts_at,ends_at,created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  async function createCoupon(formData: FormData) {
    "use server";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) redirect("/");

    const code = String(formData.get("code") ?? "").trim();
    const discountType = String(formData.get("discount_type") ?? "").trim();
    const amount = Number(formData.get("amount") ?? 0);
    const startsAt = String(formData.get("starts_at") ?? "").trim();
    const endsAt = String(formData.get("ends_at") ?? "").trim();
    const isActive = formData.get("is_active") === "on";
    const maxRedemptionsRaw = String(formData.get("max_redemptions") ?? "").trim();
    const perUserLimitRaw = String(formData.get("per_user_limit") ?? "").trim();

    await supabase.from("coupons").insert({
      code,
      discount_type: discountType,
      amount: Number.isFinite(amount) ? amount : 0,
      is_active: isActive,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      max_redemptions: maxRedemptionsRaw ? Number(maxRedemptionsRaw) : null,
      per_user_limit: perUserLimitRaw ? Number(perUserLimitRaw) : null,
    });

    redirect("/admin/coupons");
  }

  async function toggleActive(formData: FormData) {
    "use server";

    const id = String(formData.get("id") ?? "");
    const next = formData.get("next") === "1";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user || !isAdmin) redirect("/");

    await supabase.from("coupons").update({ is_active: next }).eq("id", id);
    redirect("/admin/coupons");
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">الكوبونات</h2>
              <Badge variant="success">Admin</Badge>
            </div>
          </div>

          <form action={createCoupon} className="mt-6 grid grid-cols-1 gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">الكود</label>
                <Input name="code" placeholder="مثال: R7-10" required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">نوع الخصم</label>
                <select
                  name="discount_type"
                  defaultValue="percent"
                  className="h-11 w-full rounded-2xl border bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                >
                  <option value="percent">نسبة %</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">القيمة</label>
                <Input name="amount" type="number" step="0.01" min="0" defaultValue={0} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">بداية (اختياري)</label>
                <Input name="starts_at" type="datetime-local" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">نهاية (اختياري)</label>
                <Input name="ends_at" type="datetime-local" />
              </div>
              <div className="space-y-3 rounded-2xl border bg-[color:var(--background)] p-4">
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">فعال</span>
                  <input name="is_active" type="checkbox" defaultChecked className="h-4 w-4" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">حد عام</label>
                    <Input name="max_redemptions" type="number" min="1" placeholder="—" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">حد لكل عميل</label>
                    <Input name="per_user_limit" type="number" min="1" placeholder="—" />
                  </div>
                </div>
              </div>
            </div>

            <SubmitButton className="mt-2 w-full" type="submit" pendingText="جاري إضافة الكوبون…">
              إضافة كوبون
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-semibold">قائمة الكوبونات</div>
          <div className="mt-4 space-y-3">
            {(coupons ?? []).length === 0 ? (
              <div className="text-sm text-[color:var(--muted)]">لا توجد كوبونات.</div>
            ) : (
              (coupons ?? []).map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[color:var(--background)] p-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{c.code}</div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      {c.discount_type === "percent" ? `${c.amount}%` : `${c.amount} SAR`} •{" "}
                      {c.is_active ? "فعال" : "متوقف"}
                    </div>
                  </div>
                  <form action={toggleActive}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="next" value={c.is_active ? "0" : "1"} />
                    <SubmitButton variant="secondary" size="sm" type="submit" pendingText="...">
                      {c.is_active ? "إيقاف" : "تفعيل"}
                    </SubmitButton>
                  </form>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

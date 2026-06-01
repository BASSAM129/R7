import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";

type TxRow = {
  id: string;
  kind: string;
  amount_sar: number;
  order_id: string | null;
  note: string | null;
  created_at: string;
};

function isMissingTableError(error: unknown) {
  const e = error as { message?: string | null; code?: string | null } | null;
  const msg = String(e?.message ?? "").toLowerCase();
  const code = String(e?.code ?? "");
  return code === "42P01" || msg.includes("does not exist") || msg.includes("relation");
}

function formatSar(value: number) {
  return `${Number(value).toFixed(2)} SAR`;
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; ok?: string }>;
}) {
  const sp = await searchParams;
  const err = String(sp.err ?? "").trim();
  const ok = String(sp.ok ?? "").trim();

  const supabase = await createClient();

  const [{ data: txs, error: txErr }, { data: balance, error: balanceErr }] = await Promise.all([
    supabase
      .from("store_transactions")
      .select("id,kind,amount_sar,order_id,note,created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.rpc("get_store_balance"),
  ]);

  const transactions = (txs ?? []) as unknown as TxRow[];
  const financeReady = !isMissingTableError(txErr) && !isMissingTableError(balanceErr);

  const computedBalance = financeReady
    ? Number(balance ?? 0)
    : transactions.reduce((sum, t) => sum + Number(t.amount_sar ?? 0), 0);

  async function createAdjustment(formData: FormData) {
    "use server";

    const amount = Number(formData.get("amount") ?? 0);
    const direction = String(formData.get("direction") ?? "credit");
    const note = String(formData.get("note") ?? "").trim();

    if (!Number.isFinite(amount) || amount <= 0) redirect("/admin/payments?err=amount");
    if (direction !== "credit" && direction !== "debit") redirect("/admin/payments?err=direction");

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect("/login?next=/admin/payments");
    if (!isAdmin) redirect("/");

    const signedAmount = direction === "debit" ? -Math.abs(amount) : Math.abs(amount);
    const { error } = await supabase.from("store_transactions").insert({
      kind: "adjustment",
      amount_sar: signedAmount,
      order_id: null,
      note: note || null,
      created_by: user.id,
    });

    if (isMissingTableError(error)) redirect("/admin/payments?err=schema");
    if (error) redirect("/admin/payments?err=failed");

    redirect("/admin/payments?ok=adjusted");
  }

  async function createWithdrawal(formData: FormData) {
    "use server";

    const amount = Number(formData.get("amount") ?? 0);
    const destination = String(formData.get("destination") ?? "").trim();
    const note = String(formData.get("note") ?? "").trim();

    if (!Number.isFinite(amount) || amount <= 0) redirect("/admin/payments?err=amount");
    if (!destination) redirect("/admin/payments?err=destination");

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };
    if (!user) redirect("/login?next=/admin/payments");
    if (!isAdmin) redirect("/");

    const { data: currentBalance, error: balErr } = await supabase.rpc("get_store_balance");
    if (isMissingTableError(balErr)) redirect("/admin/payments?err=schema");
    const b = Number(currentBalance ?? 0);
    if (amount > b) redirect("/admin/payments?err=balance");

    const { error } = await supabase.from("store_transactions").insert({
      kind: "withdrawal",
      amount_sar: -Math.abs(amount),
      order_id: null,
      note: `الوجهة: ${destination}${note ? ` | ${note}` : ""}`,
      created_by: user.id,
    });

    if (isMissingTableError(error)) redirect("/admin/payments?err=schema");
    if (error) redirect("/admin/payments?err=failed");

    redirect("/admin/payments?ok=withdrawn");
  }

  const errText =
    err === "schema"
      ? "المالية تحتاج تهيئة قاعدة البيانات (نفّذ ترحيلات Supabase)."
      : err === "amount"
        ? "المبلغ غير صحيح."
        : err === "destination"
          ? "حدد وجهة السحب."
          : err === "balance"
            ? "الرصيد غير كافي."
            : err
              ? "تعذر تنفيذ العملية."
              : "";

  const okText =
    ok === "adjusted"
      ? "تم تسجيل تعديل الرصيد."
      : ok === "withdrawn"
        ? "تم تسجيل عملية السحب."
        : "";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">المالية</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">المعاملات، الرصيد، والسحوبات</div>
            </div>
            <Badge variant="success">الرصيد: {formatSar(computedBalance)}</Badge>
          </div>

          {errText ? (
            <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {errText}
            </div>
          ) : null}

          {okText ? (
            <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              {okText}
            </div>
          ) : null}

          {!financeReady ? (
            <div className="mt-4 rounded-2xl border bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--muted)]">
              لتفعيل قسم المالية: نفّذ ترحيلات Supabase المرفقة داخل مجلد supabase/migrations.
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-semibold">تعديل الرصيد</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">إضافة رصيد أو خصم يدوي (سجل محاسبي)</div>

            <form action={createAdjustment} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm font-medium">نوع العملية</label>
                  <select
                    name="direction"
                    defaultValue="credit"
                    className="h-11 w-full rounded-2xl border bg-[color:var(--surface)] px-4 text-sm font-semibold text-[color:var(--foreground)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                  >
                    <option value="credit">إضافة رصيد</option>
                    <option value="debit">خصم رصيد</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">المبلغ (SAR)</label>
                  <Input name="amount" type="number" inputMode="decimal" min="0" step="0.01" required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">ملاحظة (اختياري)</label>
                <Textarea name="note" rows={3} placeholder="سبب التعديل…" />
              </div>
              <Button type="submit">تسجيل</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-semibold">سحب أموال</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">تسجيل سحب/تحويل من رصيد المتجر</div>

            <form action={createWithdrawal} className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">الوجهة</label>
                <Input name="destination" placeholder="STC Pay / Bank / PayPal…" required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">المبلغ (SAR)</label>
                <Input name="amount" type="number" inputMode="decimal" min="0" step="0.01" required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">ملاحظة (اختياري)</label>
                <Textarea name="note" rows={3} placeholder="تفاصيل إضافية…" />
              </div>
              <Button type="submit">تسجيل السحب</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">سجل المعاملات</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">آخر 200 عملية</div>
            </div>
            <Badge variant="success">{transactions.length} عملية</Badge>
          </div>

          <div className="mt-5 space-y-3">
            {transactions.map((t) => (
              <div key={t.id} className="rounded-2xl border bg-[color:var(--surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={t.amount_sar >= 0 ? "success" : "warning"}>
                      {t.kind}
                    </Badge>
                    <div className="text-sm font-semibold">{formatSar(Number(t.amount_sar ?? 0))}</div>
                  </div>
                  <div className="text-xs text-[color:var(--muted)]">{new Date(t.created_at).toLocaleString("ar-SA")}</div>
                </div>
                {t.order_id ? (
                  <div className="mt-2 text-xs text-[color:var(--muted)]">Order: {t.order_id.slice(0, 8)}</div>
                ) : null}
                {t.note ? <div className="mt-2 text-sm text-[color:var(--muted)]">{t.note}</div> : null}
              </div>
            ))}
          </div>

          {transactions.length === 0 ? (
            <div className="mt-6 rounded-2xl border bg-[color:var(--background)] p-5 text-sm text-[color:var(--muted)]">
              ما فيه معاملات حالياً.
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}


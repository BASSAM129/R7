import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type ThreadRow = {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
};

export default async function AdminSupportPage() {
  const supabase = await createClient();
  const { data: threads } = await supabase
    .from("support_threads")
    .select("id,user_id,status,created_at")
    .order("created_at", { ascending: false });

  const statusLabel = (s: string) => (s === "open" ? "مفتوح" : "مغلق");

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">الدعم</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">
              عرض المحادثات والرد على العملاء
            </div>
          </div>
          <Badge variant="success">{(threads ?? []).length} محادثة</Badge>
        </div>

        <div className="mt-5 space-y-3">
          {(threads ?? []).map((t: ThreadRow) => (
            <Link
              key={t.id}
              href={`/admin/support/${t.id}`}
              className="block rounded-2xl border bg-[color:var(--surface)] p-4 hover:bg-black/30"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">
                    محادثة #{t.id.slice(0, 8)}
                  </div>
                  <div className="mt-1 text-xs text-[color:var(--muted)]">
                    العميل: {t.user_id.slice(0, 8)} •{" "}
                    {new Date(t.created_at).toLocaleString("ar-SA")}
                  </div>
                </div>
                <Badge variant={t.status === "open" ? "success" : "default"}>
                  {statusLabel(t.status)}
                </Badge>
              </div>
            </Link>
          ))}
        </div>

        {(threads ?? []).length === 0 ? (
          <div className="mt-6 rounded-2xl border bg-[color:var(--background)] p-5 text-sm text-[color:var(--muted)]">
            ما فيه محادثات حالياً.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type Params = { id: string };

type MessageRow = {
  id: string;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
};

export default async function AdminSupportThreadPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/admin/support/${encodeURIComponent(id)}`);

  const { data: thread } = await supabase
    .from("support_threads")
    .select("id,user_id,status,created_at")
    .eq("id", id)
    .single();

  const { data: messages } = await supabase
    .from("support_messages")
    .select("id,sender_role,body,created_at")
    .eq("thread_id", id)
    .order("created_at", { ascending: true });

  if (!thread) redirect("/admin/support");

  const statusLabel = (s: string) => (s === "open" ? "مفتوح" : "مغلق");

  async function sendAdminMessage(formData: FormData) {
    "use server";

    const body = String(formData.get("body") ?? "").trim();
    if (!body) return;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };

    if (!user) redirect(`/login?next=/admin/support/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    await supabase.from("support_messages").insert({
      thread_id: id,
      sender_role: "admin",
      sender_id: user.id,
      body,
    });

    redirect(`/admin/support/${encodeURIComponent(id)}`);
  }

  async function setThreadStatus(formData: FormData) {
    "use server";

    const status = String(formData.get("status") ?? "").trim();
    if (status !== "open" && status !== "closed") return;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: isAdmin } = user ? await supabase.rpc("is_admin") : { data: false };

    if (!user) redirect(`/login?next=/admin/support/${encodeURIComponent(id)}`);
    if (!isAdmin) redirect("/");

    await supabase.from("support_threads").update({ status }).eq("id", id);
    redirect(`/admin/support/${encodeURIComponent(id)}`);
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">
              محادثة #{thread.id.slice(0, 8)}
            </div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">
              العميل: {thread.user_id.slice(0, 8)} •{" "}
              {new Date(thread.created_at).toLocaleString("ar-SA")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={thread.status === "open" ? "success" : "default"}>
              {statusLabel(thread.status)}
            </Badge>
            <form action={setThreadStatus}>
              <input type="hidden" name="status" value={thread.status === "open" ? "closed" : "open"} />
              <Button variant="secondary" size="sm" type="submit">
                {thread.status === "open" ? "إغلاق" : "فتح"}
              </Button>
            </form>
          </div>
        </div>

        <div className="mt-5 space-y-2 rounded-2xl border bg-[color:var(--background)] p-4">
          {(messages ?? []).map((m: MessageRow) => (
            <div
              key={m.id}
              className={m.sender_role === "admin" ? "text-left" : "text-right"}
            >
              <div className="flex items-center gap-2 text-[10px] text-[color:var(--muted)]">
                <Badge variant={m.sender_role === "admin" ? "success" : "default"}>
                  {m.sender_role === "admin" ? "الدعم" : "العميل"}
                </Badge>
                <span>
                  {new Date(m.created_at).toLocaleTimeString("ar-SA", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="mt-1 inline-block max-w-[90%] rounded-2xl border bg-[color:var(--surface)] px-3 py-2 text-sm leading-6">
                {m.body}
              </div>
            </div>
          ))}
          {(messages ?? []).length === 0 ? (
            <div className="text-sm text-[color:var(--muted)]">لا توجد رسائل بعد.</div>
          ) : null}
        </div>

        <form action={sendAdminMessage} className="mt-4 flex items-center gap-2">
          <Input name="body" placeholder="اكتب ردك…" />
          <Button type="submit">إرسال</Button>
        </form>
      </CardContent>
    </Card>
  );
}

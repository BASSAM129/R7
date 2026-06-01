import { createClient } from "@/lib/supabase/server";
import { sendDiscordLog } from "@/lib/discord";
import { getPublicOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const payload = (await request.json().catch(() => null)) as { body?: unknown } | null;
  const body = String(payload?.body ?? "").trim();
  if (!body) return Response.json({ error: "missing_body" }, { status: 400 });
  if (body.length > 2000) return Response.json({ error: "too_long" }, { status: 400 });

  const { data: existing } = await supabase
    .from("support_threads")
    .select("id,created_at,status,user_id")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1);

  let createdNewThread = false;
  let threadId = (existing?.[0]?.id ?? null) as string | null;

  if (!threadId) {
    const { data: created, error: createErr } = await supabase
      .from("support_threads")
      .insert({ user_id: user.id })
      .select("id")
      .single();

    if (createErr || !created?.id) return Response.json({ error: "thread_failed" }, { status: 500 });
    createdNewThread = true;
    threadId = String(created.id);
  }

  const { error: msgErr } = await supabase.from("support_messages").insert({
    thread_id: threadId,
    sender_role: "user",
    sender_id: user.id,
    body,
  });

  if (msgErr) return Response.json({ error: "message_failed" }, { status: 500 });

  if (createdNewThread) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? getPublicOrigin(request);
    const adminUrl = `${siteUrl}/admin/support/${encodeURIComponent(threadId)}`;
    await sendDiscordLog(`تذكرة دعم جديدة: #${threadId.slice(0, 8)} | ${adminUrl} | ${body.slice(0, 200)}`);
  }

  return Response.json({ ok: true, threadId });
}


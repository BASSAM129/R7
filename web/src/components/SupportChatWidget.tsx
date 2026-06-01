"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/browser";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type SupportThread = { id: string; created_at: string; status: string; user_id: string };
type SupportMessage = {
  id: string;
  thread_id: string;
  sender_role: "user" | "admin";
  sender_id: string | null;
  body: string;
  created_at: string;
};

export default function SupportChatWidget() {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [loginHref, setLoginHref] = useState("/login");
  const [thread, setThread] = useState<SupportThread | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [text, setText] = useState("");

  const listRef = useRef<HTMLDivElement | null>(null);

  const loadThreadAndMessages = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    const { data: threadData, error: threadErr } = await supabase
      .from("support_threads")
      .select("id,created_at,status,user_id")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(1);

    if (threadErr) {
      setError(threadErr.message);
      setLoading(false);
      return;
    }

    const t = (threadData?.[0] ?? null) as SupportThread | null;
    setThread(t);

    if (!t) {
      setMessages([]);
      setLoading(false);
      return;
    }

    const { data: msgs, error: msgErr } = await supabase
      .from("support_messages")
      .select("id,thread_id,sender_role,sender_id,body,created_at")
      .eq("thread_id", t.id)
      .order("created_at", { ascending: true });

    if (msgErr) {
      setError(msgErr.message);
      setLoading(false);
      return;
    }

    setMessages((msgs ?? []) as SupportMessage[]);
    setLoading(false);
  }, [supabase, userId]);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUserId(data.user?.id ?? null);
    });
    return () => {
      mounted = false;
    };
  }, [supabase]);

  useEffect(() => {
    setLoginHref(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, messages.length]);

  async function sendMessage() {
    const body = text.trim();
    if (!body) return;
    if (!userId) return;

    setLoading(true);
    setError(null);

    const res = await fetch("/api/support/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    }).catch(() => null);

    if (!res || !res.ok) {
      setError("تعذر إرسال الرسالة. جرّب مرة ثانية.");
      setLoading(false);
      return;
    }

    setText("");
    await loadThreadAndMessages();
  }

  const threadStatusLabel =
    thread?.status === "open" ? "مفتوح" : thread?.status ? "مغلق" : "—";

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {open ? (
        <Card className="w-[min(calc(100vw-2rem),22rem)] overflow-hidden">
          <div className="r7-animated-line opacity-80" />
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">الدعم</div>
                <div className="mt-1 text-xs text-[color:var(--muted)]">
                  نرد بأسرع وقت ممكن
                </div>
              </div>
              <Button variant="ghost" size="sm" type="button" onClick={() => setOpen(false)}>
                إغلاق
              </Button>
            </div>

            {!userId ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border bg-[color:var(--background)] p-4 text-sm text-[color:var(--muted)]">
                  سجّل دخولك عشان تقدر تتواصل مع الدعم من داخل المتجر.
                </div>
                <Link href={loginHref} className="block">
                  <Button className="w-full" type="button">
                    تسجيل دخول
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                {error ? (
                  <div className="mb-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {error}
                  </div>
                ) : null}

                <div
                  ref={listRef}
                  className="h-64 space-y-2 overflow-y-auto rounded-2xl border bg-[color:var(--background)] p-3"
                >
                  {loading && messages.length === 0 ? (
                    <div className="text-xs text-[color:var(--muted)]">جاري التحميل…</div>
                  ) : null}

                  {messages.length === 0 && !loading ? (
                    <div className="text-xs text-[color:var(--muted)]">
                      اكتب رسالتك وابدأ المحادثة.
                    </div>
                  ) : null}

                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={
                        m.sender_role === "user"
                          ? "flex justify-start"
                          : "flex justify-end"
                      }
                    >
                      <div className="max-w-[85%] space-y-1">
                        <div className="flex items-center gap-2 text-[10px] text-[color:var(--muted)]">
                          <Badge variant={m.sender_role === "admin" ? "success" : "default"}>
                            {m.sender_role === "admin" ? "الدعم" : "أنت"}
                          </Badge>
                          <span>
                            {new Date(m.created_at).toLocaleTimeString("ar-SA", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <div className="rounded-2xl border bg-[color:var(--surface)] px-3 py-2 text-sm leading-6">
                          {m.body}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Input
                    value={text}
                    placeholder="اكتب رسالتك…"
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    disabled={loading}
                  />
                  <Button type="button" onClick={sendMessage} disabled={loading || text.trim() === ""}>
                    إرسال
                  </Button>
                </div>
              </div>
            )}

            {userId ? (
              <div className="mt-3 flex items-center justify-between text-xs text-[color:var(--muted)]">
                <div>الحالة</div>
                <div>{threadStatusLabel}</div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Button
          type="button"
          onClick={() => {
            setOpen(true);
            if (userId) void loadThreadAndMessages();
          }}
        >
          الدعم
        </Button>
      )}
    </div>
  );
}


import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPublicOrigin } from "@/lib/request";
import { getSafeNextPath } from "@/lib/redirect";
import { sendDiscordLog } from "@/lib/discord";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = getSafeNextPath(url.searchParams.get("next"));

  const origin = getPublicOrigin(request);
  const redirectUrl = new URL(origin);
  redirectUrl.pathname = next;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const fail = new URL(origin);
    fail.pathname = "/login";
    fail.searchParams.set("err", "cfg");
    return NextResponse.redirect(fail, { status: 303 });
  }

  if (!code) {
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("err", "oauth");
    return NextResponse.redirect(redirectUrl, { status: 303 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const fail = new URL(origin);
    fail.pathname = "/login";
    fail.searchParams.set("err", "oauth");
    return NextResponse.redirect(fail, { status: 303 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id,email,created_at")
      .eq("id", user.id)
      .maybeSingle();

    const createdAt = profile?.created_at ? new Date(String(profile.created_at)).getTime() : 0;
    if (createdAt && Date.now() - createdAt < 2 * 60 * 1000) {
      await sendDiscordLog(`مستخدم جديد (OAuth): ${String(profile?.email ?? user.email ?? "").trim()} | ${String(user.id).slice(0, 8)}`);
    }
  }

  return NextResponse.redirect(redirectUrl, { status: 303 });
}

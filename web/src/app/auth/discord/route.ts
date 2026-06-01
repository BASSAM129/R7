import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPublicOrigin } from "@/lib/request";
import { getSafeNextPath } from "@/lib/redirect";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = getSafeNextPath(url.searchParams.get("next"));

  const origin = getPublicOrigin(request);
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !anonKey) {
    const fail = new URL(origin);
    fail.pathname = "/login";
    fail.searchParams.set("err", "cfg");
    return NextResponse.redirect(fail, { status: 303 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo },
  });

  if (error || !data?.url) {
    const fail = new URL(origin);
    fail.pathname = "/login";
    fail.searchParams.set("err", "oauth");
    return NextResponse.redirect(fail, { status: 303 });
  }

  const oauthUrl = new URL(data.url);
  oauthUrl.searchParams.set("apikey", anonKey);
  return NextResponse.redirect(oauthUrl, { status: 303 });
}

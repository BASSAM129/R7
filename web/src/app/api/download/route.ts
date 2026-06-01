import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type DeliveryRow = {
  id: string;
  asset_bucket: string | null;
  asset_path: string | null;
  order_id: string;
  orders: { status: string; user_id: string };
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const deliveryId = String(url.searchParams.get("delivery_id") ?? "").trim();
  if (!deliveryId) return new Response("missing_delivery_id", { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return new Response("unauthorized", { status: 401 });

  const { data: delivery } = await supabase
    .from("order_deliveries")
    .select("id,asset_bucket,asset_path,order_id,orders!inner(status,user_id)")
    .eq("id", deliveryId)
    .maybeSingle();

  const d = delivery as unknown as DeliveryRow | null;
  if (!d || !d.orders) return new Response("not_found", { status: 404 });
  if (String(d.orders.user_id) !== user.id) return new Response("forbidden", { status: 403 });
  if (String(d.orders.status) !== "completed") return new Response("not_ready", { status: 400 });

  const bucket = String(d.asset_bucket ?? "").trim();
  const path = String(d.asset_path ?? "").trim();
  if (!bucket || !path) return new Response("no_asset", { status: 404 });

  const admin = createAdminClient();
  if (!admin) return new Response("missing_admin_client", { status: 500 });

  const { data: signed, error } = await admin.storage.from(bucket).createSignedUrl(path, 60 * 10);
  if (error || !signed?.signedUrl) return new Response("sign_failed", { status: 500 });

  return Response.redirect(signed.signedUrl, 302);
}

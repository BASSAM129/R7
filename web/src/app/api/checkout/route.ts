import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { getPublicOrigin } from "@/lib/request";
import { isMissingColumnError } from "@/lib/supabase/errors";

type CheckoutBody = {
  items?: { productId?: string; quantity?: number }[];
  couponCode?: string | null;
};

function toCents(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.round(n * 100));
}

function fromCents(value: number) {
  return Number((value / 100).toFixed(2));
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const isConfirmed = Boolean((user as unknown as { email_confirmed_at?: string | null; confirmed_at?: string | null }).email_confirmed_at) ||
    Boolean((user as unknown as { email_confirmed_at?: string | null; confirmed_at?: string | null }).confirmed_at);
  if (!isConfirmed) return Response.json({ error: "email_not_confirmed" }, { status: 403 });

  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "missing_admin_client" }, { status: 500 });

  const body = (await request.json().catch(() => null)) as CheckoutBody | null;
  const itemsRaw = Array.isArray(body?.items) ? body?.items : [];
  const items = itemsRaw
    .map((i) => ({
      productId: String(i?.productId ?? "").trim(),
      quantity: 1,
    }))
    .filter((i) => i.productId);

  if (items.length === 0) return Response.json({ error: "empty_cart" }, { status: 400 });
  if (items.length > 10) return Response.json({ error: "too_many_items" }, { status: 400 });

  const ids = Array.from(new Set(items.map((i) => i.productId)));
  let deliveryAware = true;
  const first = await supabase
    .from("products")
    .select("id,title,price_sar,inventory_enabled,stock,is_active,delivery_type")
    .in("id", ids);
  let products = first.data as unknown as
    | { id: string; title: string | null; price_sar: number; inventory_enabled: boolean; stock: number | null; is_active: boolean; delivery_type?: string | null }[]
    | null;

  if (isMissingColumnError(first.error)) {
    deliveryAware = false;
    const fallback = await supabase
      .from("products")
      .select("id,title,price_sar,inventory_enabled,stock,is_active")
      .in("id", ids);
    products = (fallback.data ?? []).map((p) => ({
      ...(p as unknown as { id: string; title: string | null; price_sar: number; inventory_enabled: boolean; stock: number | null; is_active: boolean }),
      delivery_type: "download_and_code",
    }));
  }

  const byId = new Map((products ?? []).map((p) => [p.id, p]));
  for (const id of ids) {
    const p = byId.get(id);
    if (!p || p.is_active === false) return Response.json({ error: "product_not_found" }, { status: 400 });
    const soldOut = Boolean(p.inventory_enabled && (p.stock ?? 0) <= 0);
    if (soldOut) return Response.json({ error: "sold_out" }, { status: 400 });
  }

  if (deliveryAware) {
    const { data: codes, error: codesErr } = await admin
      .from("product_codes")
      .select("product_id")
      .in("product_id", ids)
      .eq("is_used", false)
      .limit(2000);
    if (isMissingColumnError(codesErr)) return Response.json({ error: "schema_outdated" }, { status: 500 });

    const { data: assets, error: assetsErr } = await admin
      .from("product_assets")
      .select("product_id")
      .in("product_id", ids)
      .limit(2000);
    if (isMissingColumnError(assetsErr)) return Response.json({ error: "schema_outdated" }, { status: 500 });

    const codeCount = new Map<string, number>();
    for (const row of codes ?? []) {
      const pid = String((row as { product_id?: string | null }).product_id ?? "");
      if (!pid) continue;
      codeCount.set(pid, (codeCount.get(pid) ?? 0) + 1);
    }

    const assetCount = new Map<string, number>();
    for (const row of assets ?? []) {
      const pid = String((row as { product_id?: string | null }).product_id ?? "");
      if (!pid) continue;
      assetCount.set(pid, (assetCount.get(pid) ?? 0) + 1);
    }

    for (const id of ids) {
      const p = byId.get(id);
      const deliveryType = String(p?.delivery_type ?? "download_and_code");
      const needsCode = deliveryType === "code" || deliveryType === "download_and_code";
      const needsAsset = deliveryType === "download" || deliveryType === "download_and_code";

      if (needsCode && (codeCount.get(id) ?? 0) <= 0) {
        return Response.json({ error: "delivery_not_ready", productId: id, reason: "no_codes" }, { status: 400 });
      }
      if (needsAsset && (assetCount.get(id) ?? 0) <= 0) {
        return Response.json({ error: "delivery_not_ready", productId: id, reason: "no_asset" }, { status: 400 });
      }
    }
  }

  const subtotalCents = ids.reduce((sum, id) => sum + toCents(Number(byId.get(id)?.price_sar ?? 0)), 0);

  const couponCode = String(body?.couponCode ?? "").trim();
  let couponId: string | null = null;
  let discountCents = 0;

  if (couponCode) {
    const { data: coupon } = await admin
      .from("coupons")
      .select("id,code,discount_type,amount,is_active,starts_at,ends_at,max_redemptions,per_user_limit")
      .ilike("code", couponCode)
      .maybeSingle();

    if (!coupon) return Response.json({ error: "invalid_coupon" }, { status: 400 });
    if (!coupon.is_active) return Response.json({ error: "invalid_coupon" }, { status: 400 });

    const now = Date.now();
    if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) return Response.json({ error: "invalid_coupon" }, { status: 400 });
    if (coupon.ends_at && new Date(coupon.ends_at).getTime() < now) return Response.json({ error: "invalid_coupon" }, { status: 400 });

    if (Number.isFinite(coupon.max_redemptions) && coupon.max_redemptions !== null) {
      const { count } = await admin
        .from("coupon_redemptions")
        .select("*", { count: "exact", head: true })
        .eq("coupon_id", coupon.id);
      if ((count ?? 0) >= coupon.max_redemptions) return Response.json({ error: "coupon_limit" }, { status: 400 });
    }

    if (Number.isFinite(coupon.per_user_limit) && coupon.per_user_limit !== null) {
      const { count } = await admin
        .from("coupon_redemptions")
        .select("*", { count: "exact", head: true })
        .eq("coupon_id", coupon.id)
        .eq("user_id", user.id);
      if ((count ?? 0) >= coupon.per_user_limit) return Response.json({ error: "coupon_user_limit" }, { status: 400 });
    }

    const amount = Number(coupon.amount ?? 0);
    if (coupon.discount_type === "percent") {
      discountCents = Math.round((subtotalCents * Math.min(100, Math.max(0, amount))) / 100);
    } else if (coupon.discount_type === "fixed") {
      discountCents = toCents(amount);
    } else {
      return Response.json({ error: "invalid_coupon" }, { status: 400 });
    }

    discountCents = Math.min(discountCents, subtotalCents);
    couponId = coupon.id;
  }

  const totalCents = Math.max(0, subtotalCents - discountCents);

  const { data: createdOrder, error: orderErr } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      status: "pending",
      subtotal_sar: fromCents(subtotalCents),
      discount_sar: fromCents(discountCents),
      total_sar: fromCents(totalCents),
      coupon_id: couponId,
      payment_provider: "stripe",
    })
    .select("id")
    .single();

  if (orderErr || !createdOrder) return Response.json({ error: "order_failed" }, { status: 500 });

  const orderId = createdOrder.id as string;

  const orderItemsPayload = ids.map((id) => ({
    order_id: orderId,
    product_id: id,
    quantity: 1,
    unit_price_sar: Number(byId.get(id)?.price_sar ?? 0),
  }));

  const { error: itemsErr } = await supabase.from("order_items").insert(orderItemsPayload);
  if (itemsErr) return Response.json({ error: "order_items_failed" }, { status: 500 });

  if (couponId) {
    const { error: redErr } = await supabase.from("coupon_redemptions").insert({
      coupon_id: couponId,
      user_id: user.id,
      order_id: orderId,
    });
    if (redErr) return Response.json({ error: "coupon_failed" }, { status: 500 });
  }

  const stripe = getStripe();
  if (!stripe) return Response.json({ error: "stripe_not_configured" }, { status: 400 });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? getPublicOrigin(request);

  const priceCentsPerItem = ids.map((id) => toCents(Number(byId.get(id)?.price_sar ?? 0)));
  const discountShares = priceCentsPerItem.map((p, idx) => {
    if (discountCents <= 0) return 0;
    if (subtotalCents <= 0) return 0;
    if (idx === priceCentsPerItem.length - 1) {
      const used = priceCentsPerItem
        .slice(0, -1)
        .reduce((sum, _, i) => sum + Math.floor((discountCents * priceCentsPerItem[i]) / subtotalCents), 0);
      return Math.max(0, discountCents - used);
    }
    return Math.floor((discountCents * p) / subtotalCents);
  });

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = ids.map((id, idx) => {
    const p = byId.get(id)!;
    const unitAmount = Math.max(0, priceCentsPerItem[idx] - discountShares[idx]);
    return {
      quantity: 1,
      price_data: {
        currency: "sar",
        unit_amount: unitAmount,
        product_data: {
          name: String(p.title ?? "منتج"),
        },
      },
    };
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    currency: "sar",
    success_url: `${siteUrl}/orders/${orderId}/delivery`,
    cancel_url: `${siteUrl}/cart`,
    metadata: { order_id: orderId },
    line_items: lineItems,
  });

  await admin.from("orders").update({ payment_reference: session.id }).eq("id", orderId);

  await admin.from("order_events").insert({
    order_id: orderId,
    actor_user_id: user.id,
    event_type: "checkout_created",
    message: couponCode ? `تم إنشاء جلسة دفع مع كوبون: ${couponCode}` : "تم إنشاء جلسة دفع",
    payload: { stripe_session_id: session.id, subtotal_sar: fromCents(subtotalCents), discount_sar: fromCents(discountCents) },
  });

  return Response.json({ url: session.url, orderId });
}

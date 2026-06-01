import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendDiscordLog } from "@/lib/discord";
import { sendOrderInvoiceEmail } from "@/lib/email";
import { getPublicOrigin } from "@/lib/request";

type OrderItemRow = {
  quantity: number;
  unit_price_sar: number;
  product_id?: string;
  products: { title: string | null; delivery_type?: string | null } | null;
};

function isMissingTableError(error: unknown) {
  const e = error as { message?: string | null; code?: string | null } | null;
  const msg = String(e?.message ?? "").toLowerCase();
  const code = String(e?.code ?? "");
  return code === "42P01" || msg.includes("does not exist") || msg.includes("relation");
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = request.headers.get("stripe-signature");

  if (!stripe || !webhookSecret || !sig) {
    return new Response("stripe_not_configured", { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
  } catch {
    return new Response("invalid_signature", { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return new Response("ok", { status: 200 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.order_id;
  if (!orderId) return new Response("ok", { status: 200 });

  const admin = createAdminClient();
  if (!admin) return new Response("missing_admin_client", { status: 500 });

  const { data: order } = await admin
    .from("orders")
    .select(
      "id,user_id,order_number,invoice_number,status,total_sar,created_at,email_sent_at,discord_sent_at,order_items(product_id,quantity,unit_price_sar,products(title,delivery_type))",
    )
    .eq("id", orderId)
    .single();

  if (!order) return new Response("ok", { status: 200 });

  const wasCompleted = order.status === "completed";
  if (!wasCompleted) {
    await admin
      .from("orders")
      .update({
        status: "completed",
        payment_provider: "stripe",
        payment_reference: session.id,
      })
      .eq("id", orderId);
    await admin.from("order_events").insert({
      order_id: orderId,
      actor_user_id: null,
      event_type: "payment_confirmed",
      message: `Stripe: checkout.session.completed (${session.id})`,
      payload: { stripe_session_id: session.id },
    });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? getPublicOrigin(request);
  const deliveryUrl = `${siteUrl}/orders/${orderId}/delivery`;

  const orderNumber = order.order_number ?? `R7-${String(orderId).slice(0, 8).toUpperCase()}`;
  const invoiceNumber = order.invoice_number ?? `INV-${String(orderId).slice(0, 8).toUpperCase()}`;

  {
    const { error } = await admin
      .from("store_transactions")
      .upsert(
        {
          kind: "order",
          amount_sar: Number(order.total_sar ?? 0),
          order_id: orderId,
          note: `Stripe: ${session.id} | ${orderNumber}`,
          created_by: null,
        },
        { onConflict: "order_id" },
      );
    if (error && !isMissingTableError(error)) {
      await admin.from("order_events").insert({
        order_id: orderId,
        actor_user_id: null,
        event_type: "finance_warning",
        message: "تعذر تسجيل المعاملة المالية للطلب",
        payload: { error: String((error as { message?: string | null }).message ?? "unknown") },
      });
    }
  }

  const items = (order.order_items ?? []) as unknown as OrderItemRow[];
  const deliveryTypeByProduct = new Map<string, string>();
  for (const it of items ?? []) {
    const pid = String(it.product_id ?? "");
    if (!pid) continue;
    const dt = String(it.products?.delivery_type ?? "download_and_code");
    if (!deliveryTypeByProduct.has(pid)) deliveryTypeByProduct.set(pid, dt);
  }
  const productIds = Array.from(new Set(items.map((it) => String(it.product_id ?? "")).filter(Boolean)));
  if (productIds.length > 0) {
    const { data: existingRaw } = await admin
      .from("order_deliveries")
      .select("product_id")
      .eq("order_id", orderId)
      .in("product_id", productIds);
    const existingSet = new Set((existingRaw ?? []).map((r) => String((r as { product_id?: string | null }).product_id ?? "")).filter(Boolean));

    const { data: assets } = await admin
      .from("product_assets")
      .select("product_id,bucket,path")
      .in("product_id", productIds);

    const assetByProduct = new Map<string, { bucket: string; path: string }>();
    for (const a of assets ?? []) {
      if (!assetByProduct.has(String(a.product_id))) {
        assetByProduct.set(String(a.product_id), { bucket: String(a.bucket), path: String(a.path) });
      }
    }

    for (const productId of productIds) {
      if (existingSet.has(productId)) continue;

      let deliveredCode: string | null = null;
      const deliveryType = deliveryTypeByProduct.get(productId) ?? "download_and_code";
      const needsCode = deliveryType === "code" || deliveryType === "download_and_code";
      const needsAsset = deliveryType === "download" || deliveryType === "download_and_code";

      if (needsCode) {
        const { data: codeRow } = await admin
          .from("product_codes")
          .select("id,code")
          .eq("product_id", productId)
          .eq("is_used", false)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (codeRow?.id && typeof codeRow.code === "string") {
          deliveredCode = codeRow.code;
          await admin
            .from("product_codes")
            .update({ is_used: true, used_order_id: orderId, used_at: new Date().toISOString() })
            .eq("id", codeRow.id);
        }
      }

      const asset = needsAsset ? assetByProduct.get(productId) : undefined;
      await admin.from("order_deliveries").insert({
        order_id: orderId,
        product_id: productId,
        delivered_code: deliveredCode,
        asset_bucket: asset?.bucket ?? null,
        asset_path: asset?.path ?? null,
      });

      await admin.from("order_events").insert({
        order_id: orderId,
        actor_user_id: null,
        event_type: "delivery_created",
        message: `تم إنشاء تسليم للمنتج ${productId}`,
        payload: { product_id: productId, has_code: Boolean(deliveredCode), has_asset: Boolean(asset) },
      });
    }
  }

  if (!order.discord_sent_at) {
    await sendDiscordLog(
      `طلب مؤكد: ${orderNumber} | الإجمالي: ${order.total_sar} SAR | الفاتورة: ${invoiceNumber} | التسليم: ${deliveryUrl}`,
    );
    await admin.from("orders").update({ discord_sent_at: new Date().toISOString() }).eq("id", orderId);
  }

  if (!order.email_sent_at) {
    const { data: u } = await admin.auth.admin.getUserById(order.user_id);
    const email = u.user?.email ?? null;
    if (email) {
      const items = (order.order_items ?? []) as unknown as OrderItemRow[];
      await sendOrderInvoiceEmail({
        to: email,
        brandName: "R7 STORE",
        orderNumber,
        invoiceNumber,
        createdAt: new Date(order.created_at).toLocaleString("ar-SA"),
        status: "completed",
        items: items.map((it) => ({
          title: it.products?.title ?? "منتج",
          quantity: Number(it.quantity ?? 1),
          unitPriceSar: Number(it.unit_price_sar ?? 0),
        })),
        totalSar: Number(order.total_sar ?? 0),
        invoiceUrl: deliveryUrl,
      });
      await admin.from("orders").update({ email_sent_at: new Date().toISOString() }).eq("id", orderId);
    }
  }

  return new Response("ok", { status: 200 });
}

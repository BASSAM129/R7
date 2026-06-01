type InvoiceItem = {
  title: string;
  quantity: number;
  unitPriceSar: number;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatSar(value: number) {
  return `${value.toFixed(2)} SAR`;
}

function buildInvoiceHtml(input: {
  brandName: string;
  orderNumber: string;
  invoiceNumber: string;
  createdAt: string;
  status: string;
  items: InvoiceItem[];
  totalSar: number;
  invoiceUrl: string;
}) {
  const itemsRows = input.items
    .map((it) => {
      const total = it.quantity * it.unitPriceSar;
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;">${escapeHtml(it.title)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;" align="center">${it.quantity}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;" align="right">${formatSar(it.unitPriceSar)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;" align="right">${formatSar(total)}</td>
        </tr>
      `;
    })
    .join("");

  const safeBrand = escapeHtml(input.brandName);
  const safeOrder = escapeHtml(input.orderNumber);
  const safeInvoice = escapeHtml(input.invoiceNumber);
  const safeStatus = escapeHtml(input.status);
  const safeCreated = escapeHtml(input.createdAt);
  const safeInvoiceUrl = escapeHtml(input.invoiceUrl);

  return `
  <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;background:#0b0e14;color:#f4f5f7;padding:24px">
    <div style="max-width:640px;margin:0 auto;border:1px solid rgba(255,255,255,.12);border-radius:16px;overflow:hidden;background:#0b0e14">
      <div style="padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.12);background:linear-gradient(135deg,#00e5ff,#2a7bff,#7c3aed)">
        <div style="font-weight:800;font-size:16px;color:#05070d">${safeBrand}</div>
        <div style="margin-top:4px;font-size:12px;color:#05070d;opacity:.9">تفاصيل الطلب والفاتورة</div>
      </div>
      <div style="padding:18px 20px">
        <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;color:#a1a1aa">
          <div><span style="color:#f4f5f7;font-weight:700">رقم الطلب:</span> ${safeOrder}</div>
          <div><span style="color:#f4f5f7;font-weight:700">رقم الفاتورة:</span> ${safeInvoice}</div>
          <div><span style="color:#f4f5f7;font-weight:700">الحالة:</span> ${safeStatus}</div>
          <div><span style="color:#f4f5f7;font-weight:700">التاريخ:</span> ${safeCreated}</div>
        </div>

        <div style="margin-top:16px;border:1px solid #111827;border-radius:14px;background:#05070d;padding:14px">
          <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px">
            <thead>
              <tr style="color:#a1a1aa">
                <th align="right" style="padding:8px 0;border-bottom:1px solid #1f2937">المنتج</th>
                <th align="center" style="padding:8px 0;border-bottom:1px solid #1f2937">الكمية</th>
                <th align="right" style="padding:8px 0;border-bottom:1px solid #1f2937">السعر</th>
                <th align="right" style="padding:8px 0;border-bottom:1px solid #1f2937">الإجمالي</th>
              </tr>
            </thead>
            <tbody style="color:#f4f5f7">
              ${itemsRows}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding-top:12px;color:#a1a1aa" align="right">الإجمالي</td>
                <td style="padding-top:12px;color:#f4f5f7;font-weight:800" align="right">${formatSar(input.totalSar)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style="margin-top:16px">
          <a href="${safeInvoiceUrl}" style="display:inline-block;text-decoration:none;background:linear-gradient(135deg,#00e5ff,#2a7bff,#7c3aed);color:#05070d;padding:10px 14px;border-radius:12px;font-weight:800;font-size:13px">
            فتح الطلب
          </a>
        </div>

        <div style="margin-top:14px;font-size:12px;color:#a1a1aa">
          إذا ما فتحت معك الفاتورة: انسخ الرابط التالي<br/>
          <span style="word-break:break-all;color:#e5e7eb">${safeInvoiceUrl}</span>
        </div>
      </div>
    </div>
  </div>
  `;
}

export async function sendOrderInvoiceEmail(input: {
  to: string;
  brandName: string;
  orderNumber: string;
  invoiceNumber: string;
  createdAt: string;
  status: string;
  items: InvoiceItem[];
  totalSar: number;
  invoiceUrl: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return;

  const subject = `${input.brandName} | فاتورة ${input.invoiceNumber}`;
  const html = buildInvoiceHtml(input);

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject,
      html,
    }),
  });
}

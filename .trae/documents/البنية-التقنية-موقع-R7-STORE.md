## 1. تصميم المعمارية
المشروع عبارة عن تطبيق Next.js (App Router) مع Supabase (Auth + Database + Storage) وStripe للدفع. يتم تسليم المنتجات الرقمية بعد تأكيد الدفع عبر Webhook، مع لوحـة تحكم Admin.

```mermaid
flowchart LR
  U["المستخدم (المتصفح)"] --> N["Next.js (SSR/Routes)"]
  N --> S["Supabase Auth"]
  N --> DB["Supabase Database"]
  N --> ST["Supabase Storage (ملفات رقمية)"]
  N --> SP["Stripe Checkout"]
  SP --> WH["Stripe Webhook"]
  WH --> N
  N --> EM["Resend Email (فاتورة/تسليم)"]
  N --> DC["Discord Logs (اختياري)"]
```

## 2. وصف التقنيات
- Frontend: Next.js + React + Tailwind CSS (RTL)
- Backend: Next.js Route Handlers + Supabase (DB/Auth/Storage) + Stripe Webhook
- البريد: Resend (عبر API Key)
- الإتاحة: Semantic HTML + ARIA + تنقّل لوحة المفاتيح + prefers-reduced-motion
- SEO: Metadata per page + Open Graph + Sitemap/Robots + Structured Data

## 3. تنظيم المشروع (مقترح)
الواجهة موجودة داخل `web/` (Next.js). سيتم تطوير جميع الصفحات واللوحات داخله:
- `web/src/app/` صفحات المتجر + الدفع + الطلبات + لوحة التحكم
- `web/src/lib/` تكامل Supabase/Stripe/Email/Discord
- `supabase/migrations/` ترحيلات الجداول والسياسات

## 4. تعريف المسارات (Routes)
| المسار | الهدف |
|-------|-------|
| / | الصفحة الرئيسية |
| /products | كتالوج المنتجات |
| /products/[id] | تفاصيل المنتج |
| /cart | السلة |
| /checkout | إنشاء طلب + توجيه لـ Stripe |
| /orders | طلباتي |
| /orders/[id]/invoice | الفاتورة |
| /orders/[id]/delivery | التسليم (روابط تنزيل + أكواد) |
| /admin | لوحة التحكم |
| /admin/products | إدارة المنتجات |
| /admin/orders | إدارة الطلبات + اللوقات |
| /admin/coupons | إدارة كوبونات/عروض |
| /api/stripe/webhook | Webhook لتأكيد الدفع |
| /api/download | إنشاء/تحويل لرابط تحميل موقّع بعد التحقق من الصلاحيات |

## 5. تعريف واجهات برمجية (API)
المشروع يعتمد على Supabase كقاعدة بيانات/هوية/تخزين:
- إنشاء طلب: عبر Supabase Insert + Stripe Checkout Session
- تأكيد الدفع: عبر Webhook ثم تحديث حالة الطلب إلى `completed`
- تسليم المنتج: إنشاء روابط موقعة (Signed URLs) من Supabase Storage + تخصيص أكواد من مخزون الأكواد

## 6. نموذج البيانات

### 6.1 تعريف نموذج البيانات (مفهومي)
سيتم توسيع نموذج المنتجات والطلبات لدعم المنتجات الرقمية والكوبونات والتسليم واللوقات.

```mermaid
erDiagram
  PRODUCT {
    uuid id
    string title
    string description
    numeric price_sar
    boolean inventory_enabled
    int stock
    boolean is_active
    string category
    string delivery_type
  }
  PRODUCT_ASSET {
    uuid id
    uuid product_id
    string storage_path
  }
  PRODUCT_CODE {
    uuid id
    uuid product_id
    string code
    boolean is_used
    uuid used_order_id
  }
  COUPON {
    uuid id
    string code
    string discount_type
    numeric amount
    bool is_active
  }
  ORDER {
    uuid id
    uuid user_id
    string status
    numeric total_sar
    string order_number
    string invoice_number
    uuid coupon_id
    numeric discount_sar
  }
  ORDER_ITEM {
    uuid id
    uuid order_id
    uuid product_id
    int quantity
    numeric unit_price_sar
  }
  ORDER_EVENT {
    uuid id
    uuid order_id
    string event_type
    jsonb payload
  }
  ORDER_DELIVERY {
    uuid id
    uuid order_id
    uuid product_id
    uuid product_code_id
    string asset_storage_path
  }
  PRODUCT ||--o{ PRODUCT_ASSET : has
  PRODUCT ||--o{ PRODUCT_CODE : has
  ORDER ||--o{ ORDER_ITEM : contains
  ORDER ||--o{ ORDER_EVENT : logs
  ORDER ||--o{ ORDER_DELIVERY : delivers
  COUPON ||--o{ ORDER : applies
```

### 6.2 تنسيق البيانات (مثال مختصر)
سيتم تخزين الملفات الرقمية داخل Supabase Storage، مع مسارات ثابتة داخل قاعدة البيانات.

## 7. معايير الأداء
- تقليل الحزم: مكونات صغيرة + استخدام SSR عند الحاجة
- صور: Next/Image مع أحجام مناسبة
- تحميل الملفات الرقمية: عبر Signed URLs بدل عرض مباشر

## 8. معايير الجودة والاختبار
- توافق: Chrome / Firefox / Safari / Edge
- Console: عدم وجود أخطاء أو تحذيرات حرجة
- روابط: جميع الروابط الداخلية تعمل + التحقق من الروابط الخارجية الأساسية
- الإتاحة: فحص تنقّل Tab، حالة التركيز، التباين، وARIA لعناصر السلة/الكوبون/التسليم

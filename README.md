# R7 STORE

هذا مشروع متجر منتجات رقمية مبني على Next.js داخل مجلد `web/`، مع Supabase (Auth + DB + Storage) وStripe للدفع.

## نشر برابط ثابت (موصى به)

أفضل طريقة لرابط ثابت بدون دومين مدفوع: نشر على Vercel برابط `*.vercel.app`.

### 1) رفع المشروع على GitHub

ارفع هذا المجلد (R7 STORE) إلى مستودع GitHub جديد.

### 2) إنشاء مشروع على Vercel

1. افتح Vercel Dashboard → New Project → Import Git Repository.
2. في إعدادات المشروع اختر:
   - Root Directory = `web`
   - Framework = Next.js
3. أضف Environment Variables (نفس الموجود في `web/.env.local`):
   - NEXT_PUBLIC_SITE_URL
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - STRIPE_SECRET_KEY
   - STRIPE_WEBHOOK_SECRET
   - RESEND_API_KEY
   - EMAIL_FROM
   - DISCORD_WEBHOOK_URL
4. Deploy

### 3) تثبيت Discord OAuth بعد النشر

بعد ما يطلع لك رابط ثابت مثل:
`https://YOUR-PROJECT.vercel.app`

حدّث التالي:

- Supabase → Auth → URL Configuration
  - Site URL = `https://YOUR-PROJECT.vercel.app`
  - Additional Redirect URLs:
    - `https://YOUR-PROJECT.vercel.app/auth/callback`

- Discord Developer Portal → OAuth2 → Redirects
  - `https://YOUR-PROJECT.vercel.app/auth/callback`

### 4) تثبيت Stripe Webhook بعد النشر

Stripe Dashboard → Webhooks:
- Endpoint URL:
  - `https://YOUR-PROJECT.vercel.app/api/stripe/webhook`
- Events:
  - `checkout.session.completed`

## ملاحظة عن الروابط المؤقتة

روابط trycloudflare تتغير وقد تتوقف، لذلك تكسر تسجيل Discord والدفع. الرابط الثابت عبر Vercel يحل المشكلة.


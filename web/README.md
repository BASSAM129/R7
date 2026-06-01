# R7 STORE (Web)

متجر منتجات رقمية (طلب مجاني) + لوحة تحكم Admin + إشعارات Discord عبر Webhooks.

## التشغيل

1) انسخ ملف البيئة:

```bash
copy .env.example .env.local
```

2) عبي القيم في `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `DISCORD_WEBHOOK_URL_1` و/أو `DISCORD_WEBHOOK_URL_2` (اختياري)

3) شغل السيرفر:

```bash
npm install --legacy-peer-deps
npm run dev -- --port 3001
```

## قاعدة البيانات (Supabase)

ملفات SQL موجودة هنا:

- `../supabase/migrations/0001_init.sql`
- `../supabase/migrations/0002_free_order_rpc.sql`
- `../supabase/migrations/0003_product_images.sql`

نفّذها في Supabase SQL Editor بالترتيب.

## الاختبارات

```bash
npm test
```

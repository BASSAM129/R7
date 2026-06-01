import Link from "next/link";
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <div className="text-5xl font-bold tracking-tight">404</div>
      <div className="mt-3 text-lg font-semibold">الصفحة غير موجودة</div>
      <div className="mt-2 text-sm text-[color:var(--muted)]">
        تأكد من الرابط أو ارجع للصفحة الرئيسية
      </div>
      <Link className="mt-6" href="/">
        <Button>العودة للمنتجات</Button>
      </Link>
    </div>
  );
}

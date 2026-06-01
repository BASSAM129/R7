import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SupportChatWidget from "@/components/SupportChatWidget";
import CartProvider from "@/components/cart/CartProvider";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "R7 STORE",
  description: "متجر منظم لعرض المنتجات واستقبال الطلبات",
  icons: {
    icon: "/brand/r7-mark.svg",
  },
  openGraph: {
    title: "R7 STORE",
    description: "متجر منظم لعرض المنتجات واستقبال الطلبات",
    images: ["/brand/banner.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-[color:var(--background)] text-[color:var(--foreground)]">
        <CartProvider>
          <SiteHeader />
          <main className="flex flex-1">{children}</main>
          <footer className="border-t bg-[color:var(--surface)]">
            <div className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-[color:var(--muted)]">
              © {new Date().getFullYear()} R7 STORE
            </div>
          </footer>
          <SupportChatWidget />
        </CartProvider>
      </body>
    </html>
  );
}

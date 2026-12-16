import { CartProvider } from "@/components/CartProvider";
import { HeaderClient } from "@/components/site/HeaderClient";
import { Footer } from "@/components/site/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { getCategoriesWithCounts } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cats, user, settings] = await Promise.all([getCategoriesWithCounts(), getCurrentUser(), getSettings()]);
  const categories = cats.map((c) => ({ name: c.name, slug: c.slug, count: c._count.products }));
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-white focus:p-3">
        Skip to content
      </a>
      <div className="bg-ink text-white">
        <div className="container-x flex h-9 items-center justify-between text-xs">
          <p className="truncate">
            <span className="font-semibold text-brand">Joska, Nairobi</span> · Building materials, tools &amp; hardware · Pay with M-PESA
          </p>
          <a href="/track" className="hidden shrink-0 hover:text-brand sm:block">Track your order →</a>
        </div>
      </div>
      <HeaderClient categories={categories} user={user ? { name: user.name, role: user.role } : null} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer settings={settings} categories={categories} />
      {settings.aiEnabled === "true" && <ChatWidget />}
    </CartProvider>
  );
}

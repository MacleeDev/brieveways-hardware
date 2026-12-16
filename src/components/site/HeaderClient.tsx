"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingCart, User, X } from "lucide-react";
import { Logo } from "../Logo";
import { useCart } from "../CartProvider";
import { SearchBar } from "./SearchBar";

type Cat = { name: string; slug: string; count: number };
type U = { name: string; role: "CUSTOMER" | "ADMIN" } | null;

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/categories", label: "Categories", mega: true },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function CartLink() {
  const { cart } = useCart();
  return (
    <Link href="/cart" className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand" aria-label={`Cart, ${cart.itemCount} items`}>
      <ShoppingCart className="h-5 w-5" />
      {cart.itemCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">
          {cart.itemCount > 99 ? "99+" : cart.itemCount}
        </span>
      )}
    </Link>
  );
}

function AccountMenu({ user }: { user: U }) {
  const [open, setOpen] = useState(false);
  if (!user)
    return (
      <Link href="/account/login" className="flex h-10 items-center gap-2 rounded-full px-2 hover:bg-sand sm:px-3" aria-label="Sign in">
        <User className="h-5 w-5" />
        <span className="hidden text-sm font-medium lg:inline">Sign in</span>
      </Link>
    );
  return (
    <div className="relative" onMouseLeave={() => setOpen(false)}>
      <button onClick={() => setOpen((o) => !o)} className="flex h-10 items-center gap-2 rounded-full px-2 hover:bg-sand sm:px-3" aria-expanded={open} aria-label="Account menu">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-char text-xs font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
        <span className="hidden max-w-[8rem] truncate text-sm font-medium lg:inline">{user.name.split(" ")[0]}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 w-52 rounded-xl border border-char/10 bg-white p-1.5 shadow-2xl">
          {user.role === "ADMIN" && (
            <Link href="/admin" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-sand">
              <LayoutDashboard className="h-4 w-4" /> Admin dashboard
            </Link>
          )}
          <Link href="/account" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-sand">
            <User className="h-4 w-4" /> My account
          </Link>
          <Link href="/account/orders" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-sand">
            <Package className="h-4 w-4" /> My orders
          </Link>
          <form action="/api/auth/logout" method="post">
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-bad hover:bg-sand">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function HeaderClient({ categories, user }: { categories: Cat[]; user: U }) {
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [mega, setMega] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMobile(false);
    setMega(false);
    setMobileSearch(false);
  }, [pathname]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
  }, [mobile]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`sticky top-0 z-40 bg-white/95 backdrop-blur transition-shadow ${scrolled ? "shadow-[0_1px_0_rgba(0,0,0,0.06),0_8px_24px_-16px_rgba(0,0,0,0.3)]" : ""}`}>
      <div className="container-x flex h-16 items-center gap-3 lg:h-[72px] lg:gap-6">
        <button className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) =>
            n.mega ? (
              <div key={n.href} className="relative" onMouseEnter={() => setMega(true)} onMouseLeave={() => setMega(false)}>
                <Link
                  href={n.href}
                  className={`flex items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold ${isActive(n.href) ? "text-brand" : "text-char hover:text-brand"}`}
                  aria-expanded={mega}
                  onFocus={() => setMega(true)}
                >
                  {n.label} <ChevronDown className="h-3.5 w-3.5" />
                </Link>
                {mega && (
                  <div className="absolute left-0 top-full z-50 w-[560px] pt-2">
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-char/10 bg-white p-3 shadow-2xl">
                      {categories.map((c) => (
                        <Link key={c.slug} href={`/categories/${c.slug}`} className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm hover:bg-sand">
                          <span className="font-medium">{c.name}</span>
                          <span className="text-xs text-steel">{c.count}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link key={n.href} href={n.href} className={`rounded-md px-3 py-2 text-sm font-semibold ${isActive(n.href) ? "text-brand" : "text-char hover:text-brand"}`}>
                {n.label}
              </Link>
            ),
          )}
        </nav>
        <SearchBar className="ml-auto hidden w-full max-w-md md:block" />
        <div className="ml-auto flex items-center gap-0.5 md:ml-0">
          <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand md:hidden" onClick={() => setMobileSearch((s) => !s)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <AccountMenu user={user} />
          <CartLink />
        </div>
      </div>
      {mobileSearch && (
        <div className="border-t border-char/5 px-4 py-3 md:hidden">
          <SearchBar autoFocus onNavigate={() => setMobileSearch(false)} />
        </div>
      )}

      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setMobile(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-fade-up flex-col overflow-y-auto bg-white">
            <div className="flex items-center justify-between border-b border-char/10 p-4">
              <Logo />
              <button onClick={() => setMobile(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <SearchBar onNavigate={() => setMobile(false)} />
            </div>
            <nav className="px-2" aria-label="Mobile">
              {NAV.filter((n) => !n.mega).map((n) => (
                <Link key={n.href} href={n.href} className={`block rounded-lg px-3 py-3 font-display text-lg font-bold uppercase ${isActive(n.href) ? "text-brand" : "text-ink"}`}>
                  {n.label}
                </Link>
              ))}
              <p className="mt-3 px-3 text-xs font-bold uppercase tracking-widest text-steel">Categories</p>
              {categories.map((c) => (
                <Link key={c.slug} href={`/categories/${c.slug}`} className="flex justify-between rounded-lg px-3 py-2.5 text-sm hover:bg-sand">
                  {c.name} <span className="text-steel">{c.count}</span>
                </Link>
              ))}
              <Link href="/track" className="mt-3 block rounded-lg px-3 py-3 text-sm font-semibold">
                Track an order
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

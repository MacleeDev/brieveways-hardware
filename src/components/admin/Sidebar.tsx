"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bot, Boxes, ExternalLink, FolderTree, LayoutDashboard, LogOut, Mail, Menu, Package, Settings, ShoppingBag, Users, X } from "lucide-react";
import { Logo } from "../Logo";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Sales analytics", icon: BarChart3 },
  { href: "/admin/ai", label: "AI assistant", icon: Bot },
  { href: "/admin/messages", label: "Messages", icon: Mail },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ name, counts }: { name: string; counts: { pendingOrders: number; lowStock: number; messages: number } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const badge: Record<string, number> = { "/admin/orders": counts.pendingOrders, "/admin/inventory": counts.lowStock, "/admin/messages": counts.messages };
  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 p-3" aria-label="Admin">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-brand text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
            <Icon className="h-4 w-4" /> <span className="flex-1">{label}</span>
            {badge[href] > 0 && <span className={`rounded-full px-2 text-[11px] font-bold ${active ? "bg-white text-brand" : "bg-brand text-white"}`}>{badge[href]}</span>}
          </Link>
        );
      })}
      <div className="mt-auto space-y-0.5 border-t border-white/10 pt-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:text-white"><ExternalLink className="h-4 w-4" /> View store</Link>
        <form action="/api/auth/logout" method="post">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:text-white"><LogOut className="h-4 w-4" /> Sign out ({name.split(" ")[0]})</button>
        </form>
      </div>
    </nav>
  );
  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-ink px-4 lg:hidden">
        <Logo dark href="/admin" />
        <button onClick={() => setOpen(true)} className="text-white" aria-label="Open admin menu"><Menu className="h-6 w-6" /></button>
      </div>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-ink lg:flex">
        <div className="border-b border-white/10 p-5"><Logo dark href="/admin" /><p className="mt-2 text-[11px] uppercase tracking-widest text-white/40">Admin dashboard</p></div>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-ink">
            <div className="flex items-center justify-between border-b border-white/10 p-4"><Logo dark href="/admin" /><button onClick={() => setOpen(false)} className="text-white" aria-label="Close menu"><X className="h-5 w-5" /></button></div>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}

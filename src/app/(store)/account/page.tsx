import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Package } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatKES } from "@/lib/format";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { ProfileForm } from "@/components/account/ProfileForm";
import { AddressBook } from "@/components/account/AddressBook";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login?next=/account");
  const [customer, addresses, orders] = await Promise.all([
    prisma.customer.findUnique({ where: { userId: user.id } }),
    prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
    prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="section-title mt-1">Hello, {user.name.split(" ")[0]}</h1>
        </div>
        <div className="flex gap-2">
          {user.role === "ADMIN" && <Link href="/admin" className="btn-dark btn-sm">Admin dashboard</Link>}
          <Link href="/account/orders" className="btn-outline btn-sm"><Package className="h-4 w-4" /> Order history</Link>
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section className="card p-6">
            <h2 className="font-display text-xl font-bold uppercase">Recent orders</h2>
            {orders.length === 0 ? (
              <p className="mt-3 text-sm text-steel">No orders yet. <Link href="/shop" className="font-semibold text-brand-dark underline">Start shopping</Link>.</p>
            ) : (
              <ul className="mt-3 divide-y divide-char/10">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/account/orders/${o.orderNumber}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand">
                      <span>
                        <span className="block font-semibold">{o.orderNumber}</span>
                        <span className="text-xs text-steel">{formatDate(o.createdAt)} · {ORDER_STATUS_LABEL[o.status as OrderStatus]}</span>
                      </span>
                      <span className="font-semibold">{formatKES(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-6">
            <h2 className="font-display text-xl font-bold uppercase">Saved delivery addresses</h2>
            <AddressBook initial={addresses.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: `0${a.phone.slice(3)}`, location: a.location, address: a.address, isDefault: a.isDefault }))} />
          </section>
        </div>
        <section className="card h-fit p-6">
          <h2 className="font-display text-xl font-bold uppercase">Profile &amp; security</h2>
          <ProfileForm name={user.name} email={user.email} phone={customer?.phone ? `0${customer.phone.slice(3)}` : ""} />
          <form action="/api/auth/logout" method="post" className="mt-6 border-t border-char/10 pt-4">
            <button className="text-sm font-semibold text-bad hover:underline">Sign out</button>
          </form>
        </section>
      </div>
    </div>
  );
}

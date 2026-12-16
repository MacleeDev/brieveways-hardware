import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { paymentMode } from "@/lib/payments";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [user, s] = await Promise.all([getCurrentUser(), getSettings()]);
  if (!user && s.allowGuestCheckout !== "true") {
    return (
      <div className="container-x max-w-xl py-16 text-center">
        <h1 className="section-title">Sign in to check out</h1>
        <p className="mt-3 text-steel">Please sign in or create a free account to place your order.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/account/login?next=/checkout" className="btn-primary">Sign in</Link>
          <Link href="/account/register?next=/checkout" className="btn-outline">Create account</Link>
        </div>
      </div>
    );
  }
  const [addresses, customer] = user
    ? await Promise.all([
        prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
        prisma.customer.findUnique({ where: { userId: user.id } }),
      ])
    : [[], null];
  const methods = [
    s.mpesaEnabled === "true" && { id: "MPESA" as const, demo: paymentMode("MPESA") === "demo" },
    s.cardEnabled === "true" && { id: "CARD" as const, demo: paymentMode("CARD") === "demo" },
    s.codEnabled === "true" && { id: "COD" as const, demo: false },
  ].filter((m): m is { id: "MPESA" | "CARD" | "COD"; demo: boolean } => !!m);

  return (
    <div className="container-x py-10">
      <h1 className="section-title">Checkout</h1>
      {!user && (
        <p className="mt-2 text-sm text-steel">
          Checking out as a guest. <Link href="/account/login?next=/checkout" className="font-semibold text-brand-dark hover:underline">Sign in</Link> to save addresses and see your order history.
        </p>
      )}
      <CheckoutForm
        methods={methods}
        signedIn={!!user}
        deliveryInfo={s.deliveryInfo}
        defaults={{ name: user?.name ?? "", email: user?.email ?? "", phone: customer?.phone ? `0${customer.phone.slice(3)}` : "" }}
        addresses={addresses.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: `0${a.phone.slice(3)}`, location: a.location, address: a.address }))}
      />
    </div>
  );
}

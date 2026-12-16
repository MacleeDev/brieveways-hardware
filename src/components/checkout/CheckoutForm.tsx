"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banknote, CreditCard, Loader2, Lock, Smartphone, Store, Truck } from "lucide-react";
import { useCart } from "../CartProvider";
import { formatKES } from "@/lib/format";

type Method = { id: "MPESA" | "CARD" | "COD"; demo: boolean };
type Addr = { id: string; label: string; fullName: string; phone: string; location: string; address: string };

const METHOD_META = {
  MPESA: { icon: Smartphone, title: "M-PESA", desc: "Get an STK prompt on your phone and enter your PIN." },
  CARD: { icon: CreditCard, title: "Debit / credit card", desc: "Pay securely through our card payment gateway." },
  COD: { icon: Banknote, title: "Cash on delivery", desc: "Pay when your order is delivered or collected." },
};

export function CheckoutForm({ methods, signedIn, deliveryInfo, defaults, addresses }: { methods: Method[]; signedIn: boolean; deliveryInfo: string; defaults: { name: string; email: string; phone: string }; addresses: Addr[] }) {
  const { cart, loading, refresh } = useCart();
  const router = useRouter();
  const first = addresses[0];
  const [f, setF] = useState({
    customerName: first?.fullName ?? defaults.name,
    phone: first?.phone ?? defaults.phone,
    email: defaults.email,
    fulfilment: "DELIVERY" as "DELIVERY" | "PICKUP",
    deliveryLocation: first?.location ?? "",
    deliveryAddress: first?.address ?? "",
    notes: "",
    paymentMethod: methods[0]?.id ?? "COD",
    saveAddress: !first,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  if (!loading && cart.items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-char/20 p-12 text-center">
        <p className="font-display text-2xl font-bold uppercase">Your cart is empty</p>
        <Link href="/shop" className="btn-primary mt-6">Go to shop</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setErrors({});
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      const fieldErrors: Record<string, string> = {};
      for (const issue of data.issues ?? []) if (issue.path?.[0]) fieldErrors[issue.path[0]] = issue.message;
      setErrors(fieldErrors);
      setError(data.error || "Could not place your order.");
      refresh();
      return;
    }
    await refresh();
    router.push(`/order/${data.orderNumber}?t=${data.token}&new=1`);
  };

  const field = (k: "customerName" | "phone" | "email" | "deliveryLocation" | "deliveryAddress", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={k} className="label">{label}</label>
      <input id={k} className={`input ${errors[k] ? "border-bad" : ""}`} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="mt-1 text-xs text-bad">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]" noValidate>
      <div className="space-y-8">
        <section className="card p-6">
          <h2 className="font-display text-xl font-bold uppercase">1. Your details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("customerName", "Full name", { autoComplete: "name", required: true })}</div>
            {field("phone", "Phone number", { autoComplete: "tel", inputMode: "tel", placeholder: "0712 345 678", required: true })}
            {field("email", "Email address", { autoComplete: "email", type: "email", required: true })}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-xl font-bold uppercase">2. Delivery</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["DELIVERY", "PICKUP"] as const).map((v) => (
              <label key={v} className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 ${f.fulfilment === v ? "border-brand bg-brand-light/20" : "border-char/10"}`}>
                <input type="radio" name="fulfilment" className="sr-only" checked={f.fulfilment === v} onChange={() => set("fulfilment", v)} />
                {v === "DELIVERY" ? <Truck className="h-5 w-5 text-brand" /> : <Store className="h-5 w-5 text-brand" />}
                <span>
                  <span className="block font-semibold">{v === "DELIVERY" ? "Deliver to me" : "Collect from store"}</span>
                  <span className="text-xs text-steel">{v === "DELIVERY" ? "Fee confirmed by our team" : "Free · Joska store"}</span>
                </span>
              </label>
            ))}
          </div>
          {f.fulfilment === "DELIVERY" && (
            <div className="mt-5 space-y-4">
              {addresses.length > 0 && (
                <div>
                  <label htmlFor="saved" className="label">Saved addresses</label>
                  <select
                    id="saved"
                    className="input"
                    onChange={(e) => {
                      const a = addresses.find((x) => x.id === e.target.value);
                      if (a) setF((x) => ({ ...x, customerName: a.fullName, phone: a.phone, deliveryLocation: a.location, deliveryAddress: a.address, saveAddress: false }));
                    }}
                  >
                    {addresses.map((a) => <option key={a.id} value={a.id}>{a.label} – {a.location}, {a.address}</option>)}
                  </select>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {field("deliveryLocation", "Delivery area / town", { placeholder: "e.g. Joska, Kamulu, Malaa" })}
                {field("deliveryAddress", "Street, building or landmark", { placeholder: "e.g. Plot 12, near the market" })}
              </div>
              <p className="rounded-lg bg-sand p-3 text-xs leading-relaxed text-char/70">{deliveryInfo}</p>
              {signedIn && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="accent-brand" checked={f.saveAddress} onChange={(e) => set("saveAddress", e.target.checked)} /> Save this address to my account
                </label>
              )}
            </div>
          )}
          <div className="mt-5">
            <label htmlFor="notes" className="label">Order instructions (optional)</label>
            <textarea id="notes" className="input min-h-20" maxLength={500} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="e.g. preferred delivery time, colour of iron sheets, call on arrival" />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-xl font-bold uppercase">3. Payment</h2>
          {methods.length === 0 ? (
            <p className="mt-3 text-sm text-bad">No payment methods are currently enabled. Please contact the store.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {methods.map((m) => {
                const meta = METHOD_META[m.id];
                const Icon = meta.icon;
                return (
                  <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 ${f.paymentMethod === m.id ? "border-brand bg-brand-light/20" : "border-char/10"}`}>
                    <input type="radio" name="pm" className="mt-1 accent-brand" checked={f.paymentMethod === m.id} onChange={() => set("paymentMethod", m.id)} />
                    <Icon className="mt-0.5 h-5 w-5 text-brand" />
                    <span className="flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">
                        {meta.title}
                        {m.demo && <span className="badge bg-amber-100 text-amber-800">Sandbox / demo mode</span>}
                      </span>
                      <span className="block text-xs text-steel">{meta.desc}</span>
                    </span>
                  </label>
                );
              })}
              {methods.some((m) => m.demo && m.id === f.paymentMethod) && (
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  Payment gateway credentials have not been configured yet, so this method runs in a clearly labelled sandbox. No real money will be charged and no payment will be marked as real.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="rounded-2xl bg-sand p-6">
          <h2 className="font-display text-xl font-bold uppercase">Order summary</h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {cart.items.map((i) => (
              <li key={i.productId} className="flex gap-3 text-sm">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-white">
                  {i.image && <Image src={i.image} alt="" fill sizes="48px" unoptimized className="object-cover" />}
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">{i.quantity}</span>
                </span>
                <span className="flex-1 leading-snug">{i.name}</span>
                <span className="font-semibold">{formatKES(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-char/10 pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatKES(cart.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="text-steel">{f.fulfilment === "PICKUP" ? "Free pickup" : "Confirmed separately"}</dd></div>
            <div className="flex justify-between text-lg font-bold"><dt>Total to pay</dt><dd>{formatKES(cart.subtotal)}</dd></div>
          </dl>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
          <button className="btn-primary mt-5 w-full py-4" disabled={busy || loading || cart.hasProblems || methods.length === 0}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Place order
          </button>
          {cart.hasProblems && <p className="mt-2 text-xs text-bad">Some items need attention in your <Link href="/cart" className="underline">cart</Link>.</p>}
          <p className="mt-3 text-center text-xs text-steel">By placing your order you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/returns" className="underline">Return Policy</Link>.</p>
        </div>
      </aside>
    </form>
  );
}

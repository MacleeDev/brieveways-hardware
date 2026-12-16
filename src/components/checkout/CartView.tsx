"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Loader2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { useCart } from "../CartProvider";
import { formatKES } from "@/lib/format";

export function CartView() {
  const { cart, loading, update, remove } = useCart();
  const [busy, setBusy] = useState<string | null>(null);

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-steel" /></div>;

  if (cart.items.length === 0)
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-char/20 px-6 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-steel" />
        <p className="mt-4 font-display text-2xl font-bold uppercase">Your cart is empty</p>
        <p className="mt-1 text-steel">Find building materials, tools and supplies in our shop.</p>
        <Link href="/shop" className="btn-primary mt-6">Start shopping</Link>
      </div>
    );

  const change = async (id: string, q: number) => {
    setBusy(id);
    await (q <= 0 ? remove(id) : update(id, q));
    setBusy(null);
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="hidden grid-cols-[1fr_120px_140px_120px] gap-4 border-b border-char/10 pb-3 text-xs font-bold uppercase tracking-wider text-steel md:grid">
          <span>Product</span><span>Unit price</span><span className="text-center">Quantity</span><span className="text-right">Subtotal</span>
        </div>
        <ul className="divide-y divide-char/10">
          {cart.items.map((i) => (
            <li key={i.productId} className={`grid grid-cols-[80px_1fr] gap-4 py-5 md:grid-cols-[1fr_120px_140px_120px] md:items-center ${busy === i.productId ? "opacity-60" : ""}`}>
              <div className="contents md:flex md:items-center md:gap-4">
                <Link href={`/products/${i.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-sand">
                  {i.image && <Image src={i.image} alt={i.name} fill sizes="80px" unoptimized className="object-cover" />}
                </Link>
                <div className="min-w-0">
                  <Link href={`/products/${i.slug}`} className="font-semibold leading-snug hover:text-brand">{i.name}</Link>
                  <p className="text-xs text-steel">SKU {i.sku} · per {i.unit}</p>
                  <p className="mt-1 text-sm md:hidden">{formatKES(i.unitPrice)}</p>
                  {i.problem && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-bad"><AlertTriangle className="h-3.5 w-3.5" /> {i.problem}</p>}
                  <button onClick={() => change(i.productId, 0)} className="mt-2 inline-flex items-center gap-1 text-xs text-steel hover:text-bad">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
              <div className="hidden md:block">
                <p className="font-medium">{formatKES(i.unitPrice)}</p>
                {i.originalPrice > i.unitPrice && <p className="text-xs text-steel line-through">{formatKES(i.originalPrice)}</p>}
              </div>
              <div className="col-start-2 flex items-center justify-between gap-3 md:col-start-auto md:justify-center">
                <div className="flex items-center rounded-md border border-char/15">
                  <button className="flex h-9 w-9 items-center justify-center hover:bg-sand" onClick={() => change(i.productId, i.quantity - 1)} aria-label={`Decrease ${i.name}`}><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{i.quantity}</span>
                  <button className="flex h-9 w-9 items-center justify-center hover:bg-sand disabled:opacity-30" disabled={i.quantity >= i.stock} onClick={() => change(i.productId, i.quantity + 1)} aria-label={`Increase ${i.name}`}><Plus className="h-3.5 w-3.5" /></button>
                </div>
                <p className="font-bold md:hidden">{formatKES(i.lineTotal)}</p>
              </div>
              <p className="hidden text-right font-bold md:block">{formatKES(i.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-brand-dark hover:underline">← Continue shopping</Link>
      </div>
      <aside className="h-fit rounded-2xl bg-sand p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-2xl font-bold uppercase">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Items ({cart.itemCount})</dt><dd>{formatKES(cart.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd className="text-right text-steel">Confirmed by our team</dd></div>
          <div className="flex justify-between border-t border-char/10 pt-3 text-base font-bold"><dt>Total</dt><dd>{formatKES(cart.subtotal)}</dd></div>
        </dl>
        {cart.hasProblems && <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-bad">Please fix the highlighted items before checking out.</p>}
        <Link href={cart.hasProblems ? "#" : "/checkout"} aria-disabled={cart.hasProblems} className={`btn-primary mt-5 w-full py-4 ${cart.hasProblems ? "pointer-events-none opacity-50" : ""}`}>
          Checkout <ArrowRight className="h-4 w-4" />
        </Link>
        <p className="mt-3 text-center text-xs text-steel">Pay with M-PESA, card or cash on delivery</p>
      </aside>
    </div>
  );
}

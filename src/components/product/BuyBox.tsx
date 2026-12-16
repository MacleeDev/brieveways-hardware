"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "../CartProvider";

export function BuyBox({ productId, name, stock }: { productId: string; name: string; stock: number }) {
  const { add, cart } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState<"add" | "buy" | null>(null);
  const inCart = cart.items.find((i) => i.productId === productId)?.quantity ?? 0;
  const maxAddable = Math.max(0, stock - inCart);
  const out = stock <= 0;

  if (out) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-bad">
        This product is currently out of stock. Ask our AI assistant for an in-stock alternative, or check back soon.
      </div>
    );
  }

  const go = async (mode: "add" | "buy") => {
    setBusy(mode);
    const ok = await add(productId, qty, name);
    setBusy(null);
    if (ok && mode === "buy") router.push("/checkout");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">Quantity</span>
        <div className="flex items-center rounded-md border border-char/15">
          <button type="button" className="flex h-11 w-11 items-center justify-center hover:bg-sand disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="number"
            min={1}
            max={maxAddable || 1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(maxAddable || 1, Number(e.target.value) || 1)))}
            className="h-11 w-16 border-x border-char/15 text-center font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
            aria-label="Quantity"
          />
          <button type="button" className="flex h-11 w-11 items-center justify-center hover:bg-sand disabled:opacity-30" onClick={() => setQty((q) => Math.min(maxAddable, q + 1))} disabled={qty >= maxAddable} aria-label="Increase quantity">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <span className="text-xs text-steel">{maxAddable} available{inCart ? ` (${inCart} in cart)` : ""}</span>
      </div>
      {maxAddable === 0 ? (
        <p className="text-sm text-warn">You already have all available units in your cart.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="btn-primary py-4" onClick={() => go("add")} disabled={!!busy}>
            {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />} Add to Cart
          </button>
          <button className="btn-dark py-4" onClick={() => go("buy")} disabled={!!busy}>
            {busy === "buy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Buy Now
          </button>
        </div>
      )}
    </div>
  );
}

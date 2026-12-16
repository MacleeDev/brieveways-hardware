"use client";

import { useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";
import { useCart } from "../CartProvider";

export function AddToCartButton({
  productId,
  name,
  disabled,
  quantity = 1,
  className = "btn-primary btn-sm w-full",
  label = "Add to Cart",
}: {
  productId: string;
  name: string;
  disabled?: boolean;
  quantity?: number;
  className?: string;
  label?: string;
}) {
  const { add } = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={disabled || busy}
      onClick={async () => {
        setBusy(true);
        await add(productId, quantity, name);
        setBusy(false);
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
      {disabled ? "Out of Stock" : label}
    </button>
  );
}

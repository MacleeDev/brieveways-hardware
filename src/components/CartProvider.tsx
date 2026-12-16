"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import Link from "next/link";

export type CartLine = {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  image: string | null;
  unit: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  problem?: string;
};
export type Cart = { items: CartLine[]; itemCount: number; subtotal: number; hasProblems: boolean };

type Toast = { id: number; kind: "ok" | "error"; message: string; action?: { label: string; href: string } };

type CartCtx = {
  cart: Cart;
  loading: boolean;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number, name?: string) => Promise<boolean>;
  update: (productId: string, quantity: number) => Promise<boolean>;
  remove: (productId: string) => Promise<boolean>;
  toast: (kind: Toast["kind"], message: string, action?: Toast["action"]) => void;
};

const EMPTY: Cart = { items: [], itemCount: 0, subtotal: 0, hasProblems: false };
const Ctx = createContext<CartCtx | null>(null);

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const toast = useCallback<CartCtx["toast"]>((kind, message, action) => {
    const id = nextId.current++;
    setToasts((t) => [...t.slice(-2), { id, kind, message, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) setCart(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mutate = useCallback(
    async (method: string, body: unknown): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch("/api/cart", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.error || "Could not update cart." };
      setCart(data);
      return { ok: true };
    },
    [],
  );

  const add = useCallback<CartCtx["add"]>(
    async (productId, quantity = 1, name) => {
      const r = await mutate("POST", { productId, quantity });
      if (r.ok) toast("ok", `${name ? name : "Item"} added to cart`, { label: "View cart", href: "/cart" });
      else toast("error", r.error!);
      return r.ok;
    },
    [mutate, toast],
  );

  const update = useCallback<CartCtx["update"]>(
    async (productId, quantity) => {
      const r = await mutate("PATCH", { productId, quantity });
      if (!r.ok) toast("error", r.error!);
      return r.ok;
    },
    [mutate, toast],
  );

  const remove = useCallback<CartCtx["remove"]>((productId) => update(productId, 0), [update]);

  return (
    <Ctx.Provider value={{ cart, loading, refresh, add, update, remove, toast }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-2xl"
          >
            {t.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />}
            <div className="flex-1">
              <p>{t.message}</p>
              {t.action && (
                <Link href={t.action.href} className="mt-1 inline-block font-semibold text-brand hover:underline">
                  {t.action.label} →
                </Link>
              )}
            </div>
            <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <X className="h-4 w-4 text-white/60" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

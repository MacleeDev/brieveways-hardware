"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function StockAdjust({ productId }: { productId: string }) {
  const router = useRouter();
  const [qty, setQty] = useState("");
  const [type, setType] = useState<"RESTOCK" | "ADJUSTMENT">("RESTOCK");
  const [err, setErr] = useState("");
  return (
    <form
      className="flex items-center justify-end gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr("");
        const n = Number(qty);
        if (!n) return;
        const r = await fetch("/api/admin/inventory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, change: n, type, reason: type === "RESTOCK" ? "Stock received" : "Manual adjustment" }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return setErr(d.error || "Failed");
        setQty("");
        router.refresh();
      }}
    >
      <select className="input w-auto px-2 py-1.5 text-xs" value={type} onChange={(e) => setType(e.target.value as "RESTOCK" | "ADJUSTMENT")} aria-label="Adjustment type">
        <option value="RESTOCK">Restock +</option>
        <option value="ADJUSTMENT">Adjust ±</option>
      </select>
      <input className="input w-20 px-2 py-1.5 text-xs" inputMode="numeric" placeholder={type === "RESTOCK" ? "+qty" : "±qty"} value={qty} onChange={(e) => setQty(type === "RESTOCK" ? e.target.value.replace(/\D/g, "") : e.target.value.replace(/[^\d-]/g, ""))} aria-label="Quantity" />
      <button className="btn-dark btn-sm px-2.5 py-1.5">Apply</button>
      {err && <span className="text-xs text-bad">{err}</span>}
    </form>
  );
}

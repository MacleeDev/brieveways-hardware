"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { OrderTimeline } from "./OrderTimeline";
import { formatDate, formatKES } from "@/lib/format";
import { PAYMENT_STATUS_LABEL } from "@/lib/constants";

type Result = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  fulfilment: string;
  deliveryLocation: string;
  total: number;
  createdAt: string;
  items: { name: string; quantity: number; lineTotal: number }[];
  history: { status: string; note: string; at: string }[];
};

export function TrackForm({ initialOrder }: { initialOrder: string }) {
  const [orderNumber, setOrder] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [r, setR] = useState<Result | null>(null);

  return (
    <>
      <form
        className="mt-6 grid gap-3 rounded-2xl bg-sand p-5 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const res = await fetch("/api/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, phone }) });
          const d = await res.json().catch(() => ({}));
          setBusy(false);
          if (res.ok) setR(d);
          else {
            setR(null);
            setError(d.error || "Order not found.");
          }
        }}
      >
        <div>
          <label htmlFor="ord" className="label">Order number</label>
          <input id="ord" className="input uppercase" placeholder="BW-261216-ABCDE" value={orderNumber} onChange={(e) => setOrder(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="ph" className="label">Phone number</label>
          <input id="ph" className="input" inputMode="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <button className="btn-primary self-end" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Track</button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
      {r && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <p className="font-display text-2xl font-bold">{r.orderNumber}</p>
              <p className="text-sm text-steel">Placed {formatDate(r.createdAt, true)} · {formatKES(r.total)}</p>
            </div>
            <span className="badge h-fit bg-sand">Payment: {PAYMENT_STATUS_LABEL[r.paymentStatus] ?? r.paymentStatus}</span>
          </div>
          <div className="mt-6"><OrderTimeline status={r.status} fulfilment={r.fulfilment} paymentMethod={r.paymentMethod} history={r.history} /></div>
          <ul className="mt-6 divide-y divide-char/10 border-t border-char/10 text-sm">
            {r.items.map((i, n) => (
              <li key={n} className="flex justify-between py-2"><span>{i.quantity} × {i.name}</span><span>{formatKES(i.lineTotal)}</span></li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

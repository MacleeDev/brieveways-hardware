"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from "@/lib/constants";

export function OrderActions({ id, status, paymentStatus, paymentMethod, deliveryFee, canVerify }: { id: string; status: string; paymentStatus: string; paymentMethod: string; deliveryFee: number; canVerify: boolean }) {
  const router = useRouter();
  const [s, setS] = useState(status);
  const [ps, setPs] = useState(paymentStatus);
  const [fee, setFee] = useState(String(deliveryFee));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const send = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setMsg(null);
    const r = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg({ ok: r.ok, t: r.ok ? d.message || "Order updated." : d.error || "Update failed." });
    if (r.ok) {
      setNote("");
      router.refresh();
    }
  };

  return (
    <div className="space-y-4 p-5 text-sm">
      <div>
        <label className="label" htmlFor="st">Order status</label>
        <select id="st" className="input" value={s} onChange={(e) => setS(e.target.value)} disabled={status === "CANCELLED"}>
          {ORDER_STATUSES.map((x) => <option key={x} value={x}>{ORDER_STATUS_LABEL[x]}</option>)}
        </select>
        {s === "CANCELLED" && status !== "CANCELLED" && <p className="mt-1 text-xs text-warn">Cancelling returns all reserved stock to inventory.</p>}
      </div>
      <div>
        <label className="label" htmlFor="ps">Payment status</label>
        <select id="ps" className="input" value={ps} onChange={(e) => setPs(e.target.value)}>
          {["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"].map((x) => <option key={x} value={x}>{x.charAt(0) + x.slice(1).toLowerCase()}</option>)}
        </select>
        <p className="mt-1 text-xs text-steel">{paymentMethod === "COD" ? "Mark as Paid once cash has been collected." : "Gateway payments update automatically; change manually only after checking your M-PESA/gateway statement."}</p>
      </div>
      <div>
        <label className="label" htmlFor="fee">Delivery fee (KES)</label>
        <input id="fee" className="input" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} disabled={paymentStatus === "PAID"} />
      </div>
      <div>
        <label className="label" htmlFor="note">Note for timeline (shown to customer)</label>
        <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Dispatched with driver Peter" maxLength={300} />
      </div>
      {msg && <p className={`rounded-lg p-2.5 ${msg.ok ? "bg-emerald-50 text-ok" : "bg-red-50 text-bad"}`}>{msg.t}</p>}
      <button
        className="btn-primary w-full"
        disabled={busy}
        onClick={() => send({ status: s !== status ? s : undefined, paymentStatus: ps !== paymentStatus ? ps : undefined, deliveryFee: Number(fee || 0) !== deliveryFee ? Number(fee || 0) : undefined, note })}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </button>
      {canVerify && (
        <button className="btn-outline w-full" disabled={busy} onClick={() => send({ action: "verify" })}>
          <RefreshCw className="h-4 w-4" /> Verify payment with gateway
        </button>
      )}
    </div>
  );
}

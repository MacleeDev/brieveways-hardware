"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, CreditCard, FlaskConical, Loader2, Smartphone, XCircle } from "lucide-react";
import { formatKES } from "@/lib/format";

type Props = {
  orderNumber: string;
  token: string;
  method: "MPESA" | "CARD";
  amount: number;
  defaultPhone: string;
  demo: boolean;
  pendingPayment: { id: string; reference: string | null; isDemo: boolean } | null;
};

type Phase = "idle" | "sending" | "waiting" | "success" | "failed";

export function PaymentPanel({ orderNumber, token, method, amount, defaultPhone, demo, pendingPayment }: Props) {
  const router = useRouter();
  const [phone, setPhone] = useState(defaultPhone);
  const [phase, setPhase] = useState<Phase>(pendingPayment && method === "MPESA" ? "waiting" : "idle");
  const [paymentId, setPaymentId] = useState<string | null>(pendingPayment?.id ?? null);
  const [message, setMessage] = useState("");
  const polls = useRef(0);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/payments/status?order=${orderNumber}&t=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    if (d.paymentStatus === "PAID") {
      setPhase("success");
      setMessage(d.payment?.receipt ? `Receipt ${d.payment.receipt}` : "");
      setTimeout(() => router.refresh(), 1200);
    } else if (d.payment?.status === "FAILED") {
      setPhase("failed");
      setMessage(d.payment.message || "Payment was not completed.");
    }
  }, [orderNumber, token, router]);

  useEffect(() => {
    if (phase !== "waiting") return;
    polls.current = 0;
    const t = setInterval(() => {
      polls.current++;
      if (polls.current > 60) {
        clearInterval(t);
        setPhase("failed");
        setMessage("We haven't received confirmation yet. If you completed payment, it will update shortly — otherwise try again.");
        return;
      }
      poll();
    }, 3000);
    return () => clearInterval(t);
  }, [phase, poll]);

  const sendMpesa = async () => {
    setPhase("sending");
    setMessage("");
    const res = await fetch("/api/payments/mpesa/initiate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, phone, t: token }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPhase("failed");
      setMessage(d.error || "Could not send the payment request.");
      return;
    }
    setPaymentId(d.paymentId);
    setMessage(d.message);
    setPhase("waiting");
  };

  const simulate = async (outcome: "success" | "cancelled" | "insufficient") => {
    if (!paymentId) return;
    await fetch("/api/payments/mpesa/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId, outcome, t: token }) });
    poll();
  };

  const payCard = async () => {
    setPhase("sending");
    const res = await fetch("/api/payments/card/initiate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, t: token }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPhase("failed");
      setMessage(d.error || "Could not start card payment.");
      return;
    }
    window.location.href = d.redirectUrl;
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 bg-ink px-5 py-3 text-white">
        {method === "MPESA" ? <Smartphone className="h-5 w-5 text-brand" /> : <CreditCard className="h-5 w-5 text-brand" />}
        <h2 className="font-display text-lg font-bold uppercase">Pay {formatKES(amount)}</h2>
      </div>
      <div className="space-y-4 p-5">
        {demo && (
          <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            <FlaskConical className="h-4 w-4 shrink-0" />
            Sandbox mode: live payment credentials are not configured. No real money moves and payments are recorded as demo transactions.
          </p>
        )}

        {phase === "success" && (
          <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4 text-ok">
            <CheckCircle2 className="h-6 w-6" />
            <div>
              <p className="font-semibold">Payment confirmed{demo ? " (sandbox)" : ""}</p>
              {message && <p className="text-xs">{message}</p>}
            </div>
          </div>
        )}

        {method === "MPESA" && phase !== "success" && (
          <>
            {(phase === "idle" || phase === "failed" || phase === "sending") && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="mpesa-phone" className="label">M-PESA phone number</label>
                  <input id="mpesa-phone" className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" />
                </div>
                <button className="btn-primary w-full" onClick={sendMpesa} disabled={phase === "sending"}>
                  {phase === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                  {phase === "failed" ? "Try again" : "Send M-PESA prompt"}
                </button>
              </div>
            )}
            {phase === "waiting" && (
              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-lg bg-sand p-4 text-sm">
                  <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-brand" />
                  <div>
                    <p className="font-semibold">Waiting for confirmation…</p>
                    <p className="text-char/70">{demo ? "Use the sandbox controls below to simulate the customer's response." : message || "Check your phone and enter your M-PESA PIN."}</p>
                  </div>
                </div>
                {demo && paymentId && (
                  <div className="rounded-lg border border-dashed border-amber-400 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-800">Sandbox simulator</p>
                    <div className="grid gap-2">
                      <button className="btn-dark btn-sm" onClick={() => simulate("success")}>Simulate: customer enters PIN</button>
                      <button className="btn-outline btn-sm" onClick={() => simulate("cancelled")}>Simulate: customer cancels</button>
                      <button className="btn-outline btn-sm" onClick={() => simulate("insufficient")}>Simulate: insufficient funds</button>
                    </div>
                  </div>
                )}
                <button className="text-xs text-steel underline" onClick={() => setPhase("idle")}>Use a different number</button>
              </div>
            )}
          </>
        )}

        {method === "CARD" && phase !== "success" && (
          <button className="btn-primary w-full" onClick={payCard} disabled={phase === "sending"}>
            {phase === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Pay by card
          </button>
        )}

        {phase === "failed" && message && (
          <p className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-bad"><XCircle className="h-4 w-4 shrink-0" /> {message}</p>
        )}
      </div>
    </section>
  );
}

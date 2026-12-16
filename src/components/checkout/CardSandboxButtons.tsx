"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CardSandboxButtons({ reference, token, orderNumber }: { reference: string; token: string; orderNumber: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const act = async (approve: boolean) => {
    setBusy(true);
    await fetch("/api/payments/card/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference, approve, t: token }) });
    router.push(`/order/${orderNumber}?t=${encodeURIComponent(token)}`);
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <button className="btn-dark" disabled={busy} onClick={() => act(true)}>Simulate approval</button>
      <button className="btn-outline" disabled={busy} onClick={() => act(false)}>Simulate decline</button>
    </div>
  );
}

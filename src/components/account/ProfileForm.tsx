"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name, phone, currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        setMsg(res.ok ? { ok: true, t: "Profile updated." } : { ok: false, t: d.error || "Update failed." });
        if (res.ok) {
          setF((x) => ({ ...x, currentPassword: "", newPassword: "" }));
          router.refresh();
        }
      }}
    >
      <div><label className="label" htmlFor="pn">Full name</label><input id="pn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
      <div><label className="label" htmlFor="pe">Email</label><input id="pe" className="input bg-sand" value={email} disabled /></div>
      <div><label className="label" htmlFor="pp">Phone</label><input id="pp" className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <p className="pt-2 text-xs font-bold uppercase tracking-wider text-steel">Change password</p>
      <input className="input" type="password" placeholder="Current password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} aria-label="Current password" />
      <input className="input" type="password" placeholder="New password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} aria-label="New password" />
      {msg && <p className={`text-sm ${msg.ok ? "text-ok" : "text-bad"}`}>{msg.t}</p>}
      <button className="btn-dark w-full" disabled={busy}>Save changes</button>
    </form>
  );
}

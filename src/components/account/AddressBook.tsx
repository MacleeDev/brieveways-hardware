"use client";

import { useState } from "react";
import { MapPin, Plus, Star, Trash2 } from "lucide-react";

type A = { id: string; label: string; fullName: string; phone: string; location: string; address: string; isDefault: boolean };
const EMPTY = { label: "Home", fullName: "", phone: "", location: "", address: "", isDefault: false };

export function AddressBook({ initial }: { initial: A[] }) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [error, setError] = useState("");

  const reload = async () => {
    const r = await fetch("/api/account/addresses");
    if (r.ok) setList((await r.json()).map((a: A) => ({ ...a, phone: `0${a.phone.slice(3)}` })));
  };

  return (
    <div className="mt-4 space-y-3">
      {list.length === 0 && !form && <p className="text-sm text-steel">No saved addresses yet.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <li key={a.id} className={`rounded-xl border p-4 text-sm ${a.isDefault ? "border-brand" : "border-char/10"}`}>
            <p className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-brand" /> {a.label} {a.isDefault && <span className="badge bg-brand-light text-brand-dark">Default</span>}</p>
            <p className="mt-1">{a.fullName} · {a.phone}</p>
            <p className="text-steel">{a.location}, {a.address}</p>
            <div className="mt-3 flex gap-3 text-xs">
              {!a.isDefault && (
                <button
                  className="inline-flex items-center gap-1 font-semibold hover:text-brand"
                  onClick={async () => {
                    await fetch(`/api/account/addresses/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...a, isDefault: true }) });
                    reload();
                  }}
                >
                  <Star className="h-3.5 w-3.5" /> Make default
                </button>
              )}
              <button
                className="inline-flex items-center gap-1 font-semibold text-bad"
                onClick={async () => {
                  if (!confirm("Delete this address?")) return;
                  await fetch(`/api/account/addresses/${a.id}`, { method: "DELETE" });
                  reload();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {form ? (
        <form
          className="grid gap-3 rounded-xl bg-sand p-4 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            const r = await fetch("/api/account/addresses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) return setError(d.error || "Could not save address.");
            setForm(null);
            reload();
          }}
        >
          <input className="input" placeholder="Label (e.g. Site, Home)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} aria-label="Label" />
          <input className="input" placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required aria-label="Full name" />
          <input className="input" placeholder="Phone" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required aria-label="Phone" />
          <input className="input" placeholder="Area / town" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required aria-label="Area" />
          <input className="input sm:col-span-2" placeholder="Street, building or landmark" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required aria-label="Address" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Set as default</label>
          {error && <p className="text-sm text-bad sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn-dark btn-sm">Save address</button>
            <button type="button" className="btn-outline btn-sm" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="btn-outline btn-sm" onClick={() => setForm({ ...EMPTY })}><Plus className="h-4 w-4" /> Add address</button>
      )}
    </div>
  );
}

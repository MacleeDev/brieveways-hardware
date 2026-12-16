"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

type C = { id: string; name: string; slug: string; description: string; keywords: string; icon: string; sortOrder: number; count: number };
const ICONS = ["cement", "roofing", "pipe", "cable", "drill", "hammer", "paint", "steel", "timber", "fastener", "box"];

export function CategoryManager({ categories }: { categories: C[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Partial<C> | null>(null);
  const [error, setError] = useState("");

  const save = async () => {
    if (!edit) return;
    setError("");
    const body = { name: edit.name ?? "", description: edit.description ?? "", keywords: edit.keywords ?? "", icon: edit.icon ?? "box", sortOrder: Number(edit.sortOrder ?? 0) };
    const r = await fetch(edit.id ? `/api/admin/categories/${edit.id}` : "/api/admin/categories", { method: edit.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setError(d.error || "Could not save.");
    setEdit(null);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <button className="btn-primary btn-sm" onClick={() => setEdit({ sortOrder: categories.length, icon: "box" })}><Plus className="h-4 w-4" /> Add category</button>
      {edit && (
        <div className="grid gap-3 rounded-xl border border-brand/30 bg-white p-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="ci">Illustration</label><select id="ci" className="input" value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })}>{ICONS.map((i) => <option key={i}>{i}</option>)}</select></div>
            <div><label className="label" htmlFor="co">Sort order</label><input id="co" className="input" inputMode="numeric" value={edit.sortOrder ?? 0} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value.replace(/\D/g, "")) })} /></div>
          </div>
          <div className="sm:col-span-2"><label className="label" htmlFor="cd">Description</label><input id="cd" className="input" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="ck">Related terms (comma separated)</label>
            <textarea id="ck" className="input min-h-20" value={edit.keywords ?? ""} onChange={(e) => setEdit({ ...edit, keywords: e.target.value })} />
            <p className="mt-1 text-xs text-steel">Smart search and the AI assistant use these to route customer words (e.g. “mabati”, “iron sheet”) to this category.</p>
          </div>
          {error && <p className="text-sm text-bad sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2"><button className="btn-dark btn-sm" onClick={save}>Save</button><button className="btn-outline btn-sm" onClick={() => setEdit(null)}>Cancel</button></div>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-char/10 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-5 py-3">Category</th><th className="px-5 py-3">Related terms</th><th className="px-5 py-3 text-right">Products</th><th className="px-5 py-3" /></tr></thead>
          <tbody className="divide-y divide-char/5">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3"><p className="font-medium">{c.name}</p><p className="text-xs text-steel">/categories/{c.slug}</p></td>
                <td className="max-w-md px-5 py-3 text-xs text-steel"><p className="line-clamp-2">{c.keywords}</p></td>
                <td className="px-5 py-3 text-right">{c.count}</td>
                <td className="px-5 py-3 text-right whitespace-nowrap">
                  <button onClick={() => setEdit(c)} className="mr-3 inline-flex items-center gap-1 font-semibold text-brand-dark"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button
                    onClick={async () => {
                      if (!confirm(`Delete ${c.name}?`)) return;
                      const r = await fetch(`/api/admin/categories/${c.id}`, { method: "DELETE" });
                      const d = await r.json().catch(() => ({}));
                      if (!r.ok) alert(d.error);
                      router.refresh();
                    }}
                    className="inline-flex items-center gap-1 text-bad"
                  ><Trash2 className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";

export type Field =
  | { key: string; label: string; type: "text" | "textarea"; hint?: string; placeholder?: string }
  | { key: string; label: string; type: "toggle"; hint?: string };

export function SettingsForm({ sections, values }: { sections: { title: string; description?: string; fields: Field[] }[]; values: Record<string, string> }) {
  const router = useRouter();
  const [v, setV] = useState(values);
  const [state, setState] = useState<{ saving?: boolean; ok?: boolean; error?: string }>({});
  const dirty = Object.keys(v).some((k) => v[k] !== values[k]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ saving: true });
    const changed = Object.fromEntries(Object.entries(v).filter(([k, val]) => val !== values[k]));
    const r = await fetch("/api/admin/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changed) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setState({ error: d.error || "Could not save." });
    setState({ ok: true });
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-6">
      {sections.map((s) => (
        <section key={s.title} className="rounded-xl border border-char/10 bg-white p-5">
          <h2 className="font-display text-lg font-bold uppercase">{s.title}</h2>
          {s.description && <p className="mt-1 text-sm text-steel">{s.description}</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {s.fields.map((f) =>
              f.type === "toggle" ? (
                <label key={f.key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-char/10 p-3">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[#f26b1d]" checked={v[f.key] === "true"} onChange={(e) => setV({ ...v, [f.key]: String(e.target.checked) })} />
                  <span><span className="text-sm font-medium">{f.label}</span>{f.hint && <span className="block text-xs text-steel">{f.hint}</span>}</span>
                </label>
              ) : (
                <div key={f.key} className={f.type === "textarea" ? "md:col-span-2" : ""}>
                  <label className="label" htmlFor={f.key}>{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea id={f.key} className="input min-h-24" value={v[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
                  ) : (
                    <input id={f.key} className="input" value={v[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
                  )}
                  {f.hint && <p className="mt-1 text-xs text-steel">{f.hint}</p>}
                </div>
              ),
            )}
          </div>
        </section>
      ))}
      <div className="sticky bottom-4 flex items-center gap-3 rounded-xl border border-char/10 bg-white/95 p-3 shadow-lg backdrop-blur">
        <button className="btn-primary btn-sm" disabled={!dirty || state.saving}>{state.saving ? "Saving…" : "Save changes"}</button>
        {state.ok && !dirty && <span className="inline-flex items-center gap-1 text-sm text-ok"><Check className="h-4 w-4" /> Saved</span>}
        {state.error && <span className="text-sm text-bad">{state.error}</span>}
        {dirty && <span className="text-xs text-steel">Unsaved changes</span>}
      </div>
    </form>
  );
}

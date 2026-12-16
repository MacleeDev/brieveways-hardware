"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";

type Cat = { id: string; name: string };
export type ProductInput = {
  name: string; sku: string; categoryId: string; description: string; shortDescription: string;
  price: number | ""; discountPrice: number | "" | null; stock: number | ""; lowStockThreshold: number | ""; unit: string;
  specs: { k: string; v: string }[]; tags: string; images: { url: string; alt: string }[];
  isActive: boolean; isFeatured: boolean; isDemo: boolean;
};

export function ProductForm({ id, initial, categories }: { id?: string; initial: ProductInput; categories: Cat[] }) {
  const router = useRouter();
  const [f, setF] = useState<ProductInput>(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const num = (v: string) => (v === "" ? "" : Math.max(0, Math.round(Number(v.replace(/[^\d]/g, "")))));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setF((x) => ({ ...x, images: [...x.images, { url: d.url, alt: x.name }] }));
      else setError(d.error || "Upload failed.");
    }
    setUploading(false);
  };

  const move = (i: number, dir: -1 | 1) => setF((x) => {
    const imgs = [...x.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return x;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    return { ...x, images: imgs };
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...f,
      price: Number(f.price),
      discountPrice: f.discountPrice === "" || f.discountPrice == null ? null : Number(f.discountPrice),
      stock: Number(f.stock),
      lowStockThreshold: Number(f.lowStockThreshold || 0),
      specs: Object.fromEntries(f.specs.filter((s) => s.k.trim() && s.v.trim()).map((s) => [s.k.trim(), s.v.trim()])),
    };
    const r = await fetch(id ? `/api/admin/products/${id}` : "/api/admin/products", { method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error || "Could not save product.");
    router.push("/admin/products?saved=1");
    router.refresh();
  };

  const del = async () => {
    if (!id || !confirm("Delete this product? Products with order history will be archived instead.")) return;
    const r = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const d = await r.json().catch(() => ({}));
    if (d.message) alert(d.message);
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <section className="rounded-xl border border-char/10 bg-white p-5">
          <h2 className="font-semibold">Basic information</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="name">Product name</label><input id="name" className="input" value={f.name} onChange={(e) => set("name", e.target.value)} required /></div>
            <div><label className="label" htmlFor="sku">SKU</label><input id="sku" className="input uppercase" value={f.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} required /></div>
            <div>
              <label className="label" htmlFor="cat">Category</label>
              <select id="cat" className="input" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} required>
                <option value="">Select…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label" htmlFor="short">Short description</label><input id="short" className="input" maxLength={300} value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="desc">Full description</label><textarea id="desc" className="input min-h-32" value={f.description} onChange={(e) => set("description", e.target.value)} required /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="tags">Search terms / synonyms</label><input id="tags" className="input" placeholder="comma separated, e.g. mabati, iron sheet" value={f.tags} onChange={(e) => set("tags", e.target.value)} /><p className="mt-1 text-xs text-steel">Helps smart search and the AI assistant match everyday words to this product.</p></div>
          </div>
        </section>

        <section className="rounded-xl border border-char/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Images</h2>
            <label className="btn-outline btn-sm cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          <p className="mt-1 text-xs text-steel">JPEG, PNG or WebP up to 5 MB. First image is the main image.</p>
          {f.images.length === 0 ? <p className="mt-4 rounded-lg border border-dashed border-char/20 p-6 text-center text-sm text-steel">No images yet.</p> : (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {f.images.map((img, i) => (
                <li key={img.url + i} className="relative overflow-hidden rounded-lg border border-char/10">
                  <div className="relative aspect-square bg-sand"><Image src={img.url} alt={img.alt} fill sizes="160px" unoptimized className="object-cover" /></div>
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand px-1.5 text-[10px] font-bold text-white">MAIN</span>}
                  <div className="flex justify-between bg-white p-1">
                    <button type="button" onClick={() => move(i, -1)} aria-label="Move left" className="p-1 hover:text-brand"><ArrowUp className="h-3.5 w-3.5 -rotate-90" /></button>
                    <button type="button" onClick={() => move(i, 1)} aria-label="Move right" className="p-1 hover:text-brand"><ArrowDown className="h-3.5 w-3.5 -rotate-90" /></button>
                    <button type="button" onClick={() => set("images", f.images.filter((_, j) => j !== i))} aria-label="Remove image" className="p-1 text-bad"><X className="h-3.5 w-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-char/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Specifications</h2>
            <button type="button" className="btn-outline btn-sm" onClick={() => set("specs", [...f.specs, { k: "", v: "" }])}><Plus className="h-4 w-4" /> Add row</button>
          </div>
          <div className="mt-4 space-y-2">
            {f.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" placeholder="e.g. Weight" value={s.k} onChange={(e) => set("specs", f.specs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} aria-label="Specification name" />
                <input className="input" placeholder="e.g. 50 kg" value={s.v} onChange={(e) => set("specs", f.specs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} aria-label="Specification value" />
                <button type="button" className="px-2 text-bad" onClick={() => set("specs", f.specs.filter((_, j) => j !== i))} aria-label="Remove row"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-char/10 bg-white p-5">
          <h2 className="font-semibold">Pricing (KES)</h2>
          <div className="mt-4 space-y-4">
            <div><label className="label" htmlFor="price">Regular price</label><input id="price" className="input" inputMode="numeric" value={f.price} onChange={(e) => set("price", num(e.target.value))} required /></div>
            <div><label className="label" htmlFor="disc">Discount price (optional)</label><input id="disc" className="input" inputMode="numeric" value={f.discountPrice ?? ""} onChange={(e) => set("discountPrice", num(e.target.value))} /><p className="mt-1 text-xs text-steel">Leave empty for no discount. Must be lower than the regular price.</p></div>
            <div><label className="label" htmlFor="unit">Sold per</label><input id="unit" className="input" placeholder="piece, 50kg bag, 6m length" value={f.unit} onChange={(e) => set("unit", e.target.value)} /></div>
          </div>
        </section>
        <section className="rounded-xl border border-char/10 bg-white p-5">
          <h2 className="font-semibold">Inventory</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div><label className="label" htmlFor="stock">Stock qty</label><input id="stock" className="input" inputMode="numeric" value={f.stock} onChange={(e) => set("stock", num(e.target.value))} required /></div>
            <div><label className="label" htmlFor="low">Low-stock alert at</label><input id="low" className="input" inputMode="numeric" value={f.lowStockThreshold} onChange={(e) => set("lowStockThreshold", num(e.target.value))} /></div>
          </div>
        </section>
        <section className="space-y-3 rounded-xl border border-char/10 bg-white p-5 text-sm">
          <h2 className="font-semibold">Visibility</h2>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active (visible in store)</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Featured on homepage</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand" checked={f.isDemo} onChange={(e) => set("isDemo", e.target.checked)} /> Demo data (price not yet confirmed)</label>
        </section>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={busy || uploading}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {id ? "Save changes" : "Create product"}</button>
          {id && <button type="button" onClick={del} className="btn-outline text-bad" aria-label="Delete product"><Trash2 className="h-4 w-4" /></button>}
        </div>
      </div>
    </form>
  );
}

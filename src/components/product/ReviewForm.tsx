"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";

export function ReviewForm({ productId }: { productId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-3 rounded-xl border border-char/10 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return setMsg({ ok: false, text: "Please choose a star rating." });
        setBusy(true);
        const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, rating, title, body }) });
        const data = await res.json().catch(() => ({}));
        setBusy(false);
        if (res.ok) {
          setMsg({ ok: true, text: "Thank you! Your review has been published." });
          router.refresh();
        } else setMsg({ ok: false, text: data.error || "Could not submit review." });
      }}
    >
      <p className="font-semibold">Write a review</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)}>
            <Star className={`h-6 w-6 ${n <= rating ? "fill-brand text-brand" : "text-char/25"}`} />
          </button>
        ))}
      </div>
      <input className="input" placeholder="Review title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} aria-label="Review title" />
      <textarea className="input min-h-24" placeholder="What did you think of this product?" value={body} onChange={(e) => setBody(e.target.value)} required maxLength={1500} aria-label="Review" />
      {msg && <p className={`text-sm ${msg.ok ? "text-ok" : "text-bad"}`}>{msg.text}</p>}
      <button className="btn-dark" disabled={busy}>Submit review</button>
    </form>
  );
}

"use client";

import { useState } from "react";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");
  return (
    <form
      className="mt-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setState("ok");
          setMsg("You're subscribed. Welcome aboard!");
          setEmail("");
        } else {
          setState("error");
          setMsg(data.error || "Could not subscribe.");
        }
      }}
    >
      <div className="flex gap-2">
        <label htmlFor={`nl-${dark}`} className="sr-only">Email address</label>
        <input
          id={`nl-${dark}`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className={`input ${dark ? "border-white/15 bg-white/10 text-white placeholder:text-white/40" : ""}`}
        />
        <button className="btn-primary shrink-0 px-4" disabled={state === "busy"}>Subscribe</button>
      </div>
      {msg && <p role="status" className={`mt-2 text-sm ${state === "ok" ? "text-emerald-500" : "text-red-400"}`}>{msg}</p>}
    </form>
  );
}

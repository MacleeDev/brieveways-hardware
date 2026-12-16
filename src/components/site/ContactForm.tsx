"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

export function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [error, setError] = useState("");
  if (state === "ok")
    return (
      <div className="mt-6 flex items-start gap-3 rounded-xl bg-emerald-50 p-5 text-ok">
        <CheckCircle2 className="h-6 w-6" />
        <div><p className="font-semibold">Message sent</p><p className="text-sm">Thank you — our team will get back to you soon.</p></div>
      </div>
    );
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="mt-6 grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError("");
        const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
        const d = await res.json().catch(() => ({}));
        if (res.ok) setState("ok");
        else {
          setState("idle");
          setError(d.error || "Could not send message.");
        }
      }}
    >
      <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={f.name} onChange={set("name")} required /></div>
      <div><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" className="input" value={f.email} onChange={set("email")} required /></div>
      <div><label className="label" htmlFor="cp">Phone (optional)</label><input id="cp" className="input" inputMode="tel" value={f.phone} onChange={set("phone")} /></div>
      <div><label className="label" htmlFor="cs">Subject</label><input id="cs" className="input" value={f.subject} onChange={set("subject")} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="input min-h-36" value={f.message} onChange={set("message")} required /></div>
      {error && <p role="alert" className="text-sm text-bad sm:col-span-2">{error}</p>}
      <button className="btn-primary sm:col-span-2 sm:w-fit" disabled={state === "busy"}>{state === "busy" && <Loader2 className="h-4 w-4 animate-spin" />} Send message</button>
    </form>
  );
}

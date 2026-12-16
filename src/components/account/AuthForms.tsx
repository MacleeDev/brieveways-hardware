"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

function safeNext(n: string | null, fallback: string) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const { ok, data } = await post("/api/auth/login", { email, password });
        if (!ok) {
          setBusy(false);
          return setError(data.error || "Sign in failed.");
        }
        if (admin && data.user?.role !== "ADMIN") {
          setBusy(false);
          return setError("This account does not have administrator access.");
        }
        router.push(safeNext(params.get("next"), data.user?.role === "ADMIN" && admin ? "/admin" : "/account"));
        router.refresh();
      }}
    >
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <div className="flex justify-between">
          <label htmlFor="password" className="label">Password</label>
          {!admin && <Link href="/account/forgot-password" className="text-xs font-semibold text-brand-dark hover:underline">Forgot password?</Link>}
        </div>
        <input id="password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
      <button className="btn-primary w-full py-3.5" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in</button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const { ok, data } = await post("/api/auth/register", f);
        if (!ok) {
          setBusy(false);
          return setError(data.error || "Registration failed.");
        }
        router.push(safeNext(params.get("next"), "/account"));
        router.refresh();
      }}
    >
      <div>
        <label htmlFor="name" className="label">Full name</label>
        <input id="name" autoComplete="name" className="input" value={f.name} onChange={set("name")} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" value={f.email} onChange={set("email")} required />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone (optional)</label>
          <input id="phone" inputMode="tel" autoComplete="tel" className="input" placeholder="0712 345 678" value={f.phone} onChange={set("phone")} />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" autoComplete="new-password" className="input" value={f.password} onChange={set("password")} required minLength={8} />
        <p className="mt-1 text-xs text-steel">At least 8 characters, including a letter and a number.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
      <button className="btn-primary w-full py-3.5" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Create account</button>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { data } = await post("/api/auth/forgot-password", { email });
        setBusy(false);
        setMsg(data.message || data.error || "Request sent.");
      }}
    >
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      {msg && <p role="status" className="rounded-lg bg-sand p-3 text-sm">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy}>Send reset link</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { ok, data } = await post("/api/auth/reset-password", { token, password });
        setBusy(false);
        if (ok) router.push("/account/login?reset=1");
        else setError(data.error || "Could not reset password.");
      }}
    >
      <div>
        <label htmlFor="pw" className="label">New password</label>
        <input id="pw" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>Set new password</button>
    </form>
  );
}

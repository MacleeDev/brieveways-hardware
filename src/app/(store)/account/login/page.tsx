import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { LoginForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Sign In", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Sign in" subtitle={<>New here? <Link href={`/account/register${sp.next ? `?next=${encodeURIComponent(sp.next)}` : ""}`} className="font-semibold text-brand-dark hover:underline">Create an account</Link></>}>
      {sp.reset && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-ok">Password updated. Please sign in.</p>}
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}

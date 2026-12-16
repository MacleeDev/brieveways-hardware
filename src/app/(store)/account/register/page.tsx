import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { RegisterForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Create Account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Create account" subtitle={<>Already have an account? <Link href="/account/login" className="font-semibold text-brand-dark hover:underline">Sign in</Link></>}>
      <Suspense><RegisterForm /></Suspense>
    </AuthShell>
  );
}

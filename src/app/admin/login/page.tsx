import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoMark } from "@/components/Logo";
import { LoginForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false } };

export default function AdminLogin() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-4">
      <div className="bg-blueprint fixed inset-0" />
      <div className="relative w-full max-w-sm">
        <LogoMark className="mx-auto h-14 w-14" />
        <h1 className="mt-4 text-center font-display text-3xl font-bold uppercase text-white">Admin dashboard</h1>
        <p className="text-center text-sm text-white/50">BRIEVEWAYS HARDWARE · authorised staff only</p>
        <div className="card mt-6 p-6">
          <Suspense><LoginForm admin /></Suspense>
        </div>
      </div>
    </div>
  );
}

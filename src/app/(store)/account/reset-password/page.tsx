import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/account/AuthShell";
import { ResetForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Set New Password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Set a new password">
      {token ? <ResetForm token={token} /> : <p className="text-sm">This link is incomplete. <Link href="/account/forgot-password" className="font-semibold text-brand-dark underline">Request a new one</Link>.</p>}
    </AuthShell>
  );
}

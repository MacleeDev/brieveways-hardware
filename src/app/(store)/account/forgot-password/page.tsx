import type { Metadata } from "next";
import { AuthShell } from "@/components/account/AuthShell";
import { ForgotForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Reset Password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Forgot password" subtitle="We'll email you a secure link to reset it.">
      <ForgotForm />
    </AuthShell>
  );
}

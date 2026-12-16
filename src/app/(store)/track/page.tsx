import type { Metadata } from "next";
import { TrackForm } from "@/components/checkout/TrackForm";

export const metadata: Metadata = { title: "Track Your Order", description: "Check the status of your BRIEVEWAYS HARDWARE order using your order number and phone number." };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return (
    <div className="container-x max-w-3xl py-12">
      <p className="eyebrow">Order tracking</p>
      <h1 className="section-title mt-2">Track your order</h1>
      <p className="mt-2 text-char/70">Enter your order number and the phone number you used at checkout.</p>
      <TrackForm initialOrder={order ?? ""} />
    </div>
  );
}

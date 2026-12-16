import type { Metadata } from "next";
import Link from "next/link";
import { Hammer, HardHat, Handshake, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us – Hardware Shop in Joska, Nairobi",
  description: "BRIEVEWAYS HARDWARE is a hardware store in Joska, Nairobi supplying building materials, roofing, plumbing, electrical supplies and tools to contractors and homeowners.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="bg-blueprint">
          <div className="container-x py-16 lg:py-24">
            <p className="eyebrow">About us</p>
            <h1 className="mt-3 max-w-3xl font-display text-5xl font-extrabold uppercase leading-[0.95] sm:text-6xl">Building materials &amp; tools for Joska and beyond</h1>
            <p className="mt-5 max-w-2xl text-lg text-white/70">
              BRIEVEWAYS HARDWARE serves builders, contractors, fundis and homeowners in Joska, Nairobi with the materials and tools needed to build, repair and create.
            </p>
          </div>
        </div>
      </section>
      <section className="container-x grid gap-10 py-16 lg:grid-cols-2">
        <div className="prose-store">
          <h2 className="!mt-0">Who we are</h2>
          <p>We are a hardware store located in Joska, Nairobi, Kenya. From cement and iron sheets to plumbing fittings, electrical supplies and power tools, we stock what projects need — and now you can order online, pay with M-PESA and track your order.</p>
          <p className="rounded-lg border border-dashed border-char/20 bg-sand p-4 text-sm italic">[Business owner: add your story here — when the business started, the team, and what makes Brieveways different. Avoid claims that can&apos;t be verified.]</p>
          <h2>Our promise</h2>
          <ul>
            <li>Clear prices in Kenyan Shillings</li>
            <li>Honest advice on the right product for the job</li>
            <li>Convenient ordering, delivery arrangements and store pickup</li>
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { icon: HardHat, t: "For contractors", d: "Bulk building materials for sites of every size." },
            { icon: Hammer, t: "For homeowners & DIY", d: "Tools and supplies for repairs and improvements." },
            { icon: Handshake, t: "Helpful service", d: "Ask our team or our AI assistant for guidance." },
            { icon: MapPin, t: "Local to Joska", d: "Collect in store or arrange delivery nearby." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-char/10 p-6">
              <Icon className="h-7 w-7 text-brand" />
              <h3 className="mt-3 text-lg font-bold uppercase">{t}</h3>
              <p className="mt-1 text-sm text-char/70">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container-x pb-16">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand p-8 text-white sm:flex-row sm:items-center">
          <p className="font-display text-3xl font-bold uppercase">Ready to start your project?</p>
          <div className="flex gap-3"><Link href="/shop" className="btn-dark">Shop now</Link><Link href="/contact" className="btn-ghost-light">Contact us</Link></div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us – BRIEVEWAYS HARDWARE, Joska",
  description: "Contact BRIEVEWAYS HARDWARE in Joska, Nairobi. Call, email, WhatsApp or send us a message.",
  alternates: { canonical: "/contact" },
};

const ph = (v: string) => !v || v.startsWith("[");

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <div className="container-x py-12">
      <p className="eyebrow">Contact</p>
      <h1 className="section-title mt-2">Get in touch</h1>
      <p className="mt-2 max-w-2xl text-char/70">Questions about a product, bulk quotation or delivery? We&apos;re happy to help.</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <div className="card space-y-5 p-6">
            <h2 className="font-display text-2xl font-bold uppercase">BRIEVEWAYS HARDWARE</h2>
            <p className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-brand" /> Joska, Nairobi, Kenya</p>
            <p className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-brand" />{ph(s.storePhone) ? <span className="italic text-steel">{s.storePhone}</span> : <a href={`tel:${s.storePhone.replace(/\s/g, "")}`} className="font-semibold hover:text-brand">{s.storePhone}</a>}</p>
            <p className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-brand" />{ph(s.storeEmail) ? <span className="italic text-steel">{s.storeEmail}</span> : <a href={`mailto:${s.storeEmail}`} className="font-semibold hover:text-brand">{s.storeEmail}</a>}</p>
            <div className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-brand" /><p className="whitespace-pre-line">{s.openingHours}</p></div>
            {s.whatsappNumber ? (
              <a href={`https://wa.me/${s.whatsappNumber}?text=${encodeURIComponent("Hello BRIEVEWAYS HARDWARE, I'd like to ask about…")}`} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                <MessageCircle className="h-5 w-5" /> Chat on WhatsApp
              </a>
            ) : (
              <p className="rounded-lg bg-sand p-3 text-xs text-steel">WhatsApp button appears once a WhatsApp number is added in Admin → Settings.</p>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-char/10">
            <iframe
              title="Map showing BRIEVEWAYS HARDWARE location"
              src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
              className="h-72 w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <p className="bg-sand px-4 py-2 text-xs text-steel">Map shows: {s.mapQuery}. Exact pin can be set by the administrator.</p>
          </div>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold uppercase">Send us a message</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

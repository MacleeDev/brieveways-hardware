import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "../Logo";
import { NewsletterForm } from "./NewsletterForm";
import type { Settings } from "@/lib/settings";

const SOCIAL: { key: keyof Settings; label: string; path: string }[] = [
  { key: "socialFacebook", label: "Facebook", path: "M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.4.3-.5.6-.5Z" },
  { key: "socialInstagram", label: "Instagram", path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" },
  { key: "socialX", label: "X", path: "M4 4h4.5l4 5.6L17.3 4H20l-6.2 7.2L20.5 20H16l-4.3-6-5.3 6H3.7l6.7-7.6Z" },
  { key: "socialTiktok", label: "TikTok", path: "M15 3c.4 2.4 1.9 4 4.5 4.2v3.3c-1.6 0-3.1-.5-4.4-1.3v6.3A5.6 5.6 0 1 1 9.5 10v3.4a2.3 2.3 0 1 0 2.2 2.3V3Z" },
];

const isPlaceholder = (v: string) => !v || v.startsWith("[");

export function Footer({ settings, categories }: { settings: Settings; categories: { name: string; slug: string }[] }) {
  const socials = SOCIAL.filter((s) => settings[s.key]);
  return (
    <footer className="bg-ink text-white/75">
      <div className="bg-hazard h-1.5" />
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo dark />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Your trusted destination for quality hardware, construction materials and professional tools in Joska, Nairobi.
          </p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex gap-2.5"><MapPin className="h-4 w-4 shrink-0 text-brand" /> Joska, Nairobi, Kenya</li>
            <li className="flex gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-brand" />
              {isPlaceholder(settings.storePhone) ? <span className="italic text-white/50">{settings.storePhone}</span> : <a href={`tel:${settings.storePhone.replace(/\s/g, "")}`} className="hover:text-white">{settings.storePhone}</a>}
            </li>
            <li className="flex gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-brand" />
              {isPlaceholder(settings.storeEmail) ? <span className="italic text-white/50">{settings.storeEmail}</span> : <a href={`mailto:${settings.storeEmail}`} className="hover:text-white">{settings.storeEmail}</a>}
            </li>
            <li className="flex gap-2.5"><Clock className="h-4 w-4 shrink-0 text-brand" /> <span className="whitespace-pre-line">{settings.openingHours}</span></li>
          </ul>
        </div>
        <div className="lg:col-span-2">
          <h3 className="font-display text-lg font-bold uppercase text-white">Shop</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/shop" className="hover:text-brand">All products</Link></li>
            <li><Link href="/shop?sort=newest" className="hover:text-brand">New arrivals</Link></li>
            <li><Link href="/cart" className="hover:text-brand">Cart</Link></li>
            <li><Link href="/track" className="hover:text-brand">Track order</Link></li>
            <li><Link href="/account" className="hover:text-brand">My account</Link></li>
            <li><Link href="/about" className="hover:text-brand">About us</Link></li>
            <li><Link href="/contact" className="hover:text-brand">Contact</Link></li>
          </ul>
        </div>
        <div className="lg:col-span-3">
          <h3 className="font-display text-lg font-bold uppercase text-white">Categories</h3>
          <ul className="mt-4 grid grid-cols-1 gap-2 text-sm">
            {categories.map((c) => (
              <li key={c.slug}><Link href={`/categories/${c.slug}`} className="hover:text-brand">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3">
          <h3 className="font-display text-lg font-bold uppercase text-white">Stay updated</h3>
          <p className="mt-4 text-sm">Offers, new stock and building tips. No spam.</p>
          <NewsletterForm dark />
          <div className="mt-6 flex gap-2">
            {socials.length === 0 ? (
              <p className="text-xs text-white/40">Social media links will appear here once added in Admin → Settings.</p>
            ) : (
              socials.map((s) => (
                <a key={s.key} href={settings[s.key]} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-brand">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white"><path d={s.path} /></svg>
                </a>
              ))
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BRIEVEWAYS HARDWARE · Joska, Nairobi, Kenya</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link href="/returns" className="hover:text-white">Return Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

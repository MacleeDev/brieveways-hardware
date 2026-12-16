import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-barlow", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BRIEVEWAYS HARDWARE | Hardware Shop in Joska, Nairobi – Building Materials & Tools",
    template: "%s | BRIEVEWAYS HARDWARE",
  },
  description:
    "BRIEVEWAYS HARDWARE is your hardware shop in Joska, Nairobi. Shop cement, building materials, roofing sheets, plumbing supplies, electrical supplies, power tools and hand tools online. Pay with M-PESA.",
  keywords: [
    "hardware shop in Joska",
    "hardware suppliers in Nairobi",
    "building materials in Nairobi",
    "construction materials Kenya",
    "power tools Kenya",
    "plumbing supplies Nairobi",
    "roofing sheets Nairobi",
    "cement price Kenya",
  ],
  openGraph: {
    type: "website",
    siteName: "BRIEVEWAYS HARDWARE",
    locale: "en_KE",
    title: "BRIEVEWAYS HARDWARE – Build Stronger. Build Smarter.",
    description: "Quality hardware, construction materials and professional tools in Joska, Nairobi, Kenya.",
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: "BRIEVEWAYS HARDWARE" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#121417", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-KE" className={`${barlow.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}

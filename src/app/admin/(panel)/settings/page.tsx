import { getSettings } from "@/lib/settings";
import { paymentMode } from "@/lib/payments";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm, type Field } from "@/components/admin/SettingsForm";

export const metadata = { title: "Settings" };

const has = (...k: string[]) => k.every((x) => !!process.env[x]);

export default async function SettingsPage() {
  const s = await getSettings();
  const modes = { mpesa: paymentMode("MPESA"), card: paymentMode("CARD") };
  const creds = [
    { name: "M-PESA Daraja", ok: has("MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY") },
    { name: "Paystack (card)", ok: has("PAYSTACK_SECRET_KEY") },
    { name: "Cloudinary (images)", ok: has("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET") },
    { name: "SMTP (email)", ok: has("SMTP_HOST") },
  ];
  const sections: { title: string; description?: string; fields: Field[] }[] = [
    {
      title: "Store contact details",
      description: "Shown in the header, footer, contact page and used by the AI assistant. Placeholders in [brackets] display until you replace them.",
      fields: [
        { key: "storePhone", label: "Phone number", type: "text", placeholder: "+254 7XX XXX XXX" },
        { key: "storeEmail", label: "Email address", type: "text" },
        { key: "whatsappNumber", label: "WhatsApp number", type: "text", placeholder: "2547XXXXXXXX", hint: "International format without +. Leave empty to hide WhatsApp buttons." },
        { key: "mapQuery", label: "Map location", type: "text", hint: "Text or coordinates for the Google Maps embed. Use your confirmed shop pin." },
        { key: "openingHours", label: "Opening hours", type: "textarea" },
        { key: "deliveryInfo", label: "Delivery information", type: "textarea", hint: "Shown at checkout and given to customers by the AI assistant. Keep it accurate." },
      ],
    },
    {
      title: "Social media",
      description: "Leave empty to hide an icon. Full https:// links only.",
      fields: [
        { key: "socialFacebook", label: "Facebook", type: "text" },
        { key: "socialInstagram", label: "Instagram", type: "text" },
        { key: "socialX", label: "X (Twitter)", type: "text" },
        { key: "socialTiktok", label: "TikTok", type: "text" },
      ],
    },
    {
      title: "Checkout & payments",
      fields: [
        { key: "allowGuestCheckout", label: "Allow guest checkout", type: "toggle", hint: "Off = customers must create an account to order." },
        { key: "mpesaEnabled", label: "M-PESA (STK Push)", type: "toggle" },
        { key: "cardEnabled", label: "Debit / credit card", type: "toggle" },
        { key: "codEnabled", label: "Cash on delivery", type: "toggle" },
      ],
    },
  ];
  return (
    <>
      <PageHeader title="Settings" subtitle="Store details, checkout options and integrations." />
      <div className="mb-6 rounded-xl border border-char/10 bg-white p-5 text-sm">
        <p className="font-semibold">
          Payment mode:{" "}
          {(["mpesa", "card"] as const).map((k) => (
            <span key={k} className={`mr-2 rounded px-2 py-0.5 ${modes[k] === "live" ? "bg-green-100 text-ok" : "bg-amber-100 text-amber-900"}`}>
              {k === "mpesa" ? "M-PESA" : "Card"}: {modes[k] === "live" ? "LIVE" : "SANDBOX / DEMO (no real money moves)"}
            </span>
          ))}
        </p>
        <p className="mt-1 text-steel">Live mode needs <code>PAYMENT_MODE=live</code> plus that provider&apos;s credentials in the server environment. Credentials are read from the server only and are never shown here.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {creds.map((c) => <li key={c.name} className="rounded-lg border border-char/10 px-3 py-2"><span className={c.ok ? "text-ok" : "text-steel"}>{c.ok ? "● Configured" : "○ Not configured"}</span><span className="block font-medium">{c.name}</span></li>)}
        </ul>
      </div>
      <SettingsForm sections={sections} values={s} />
    </>
  );
}

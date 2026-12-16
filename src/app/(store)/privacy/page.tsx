import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function Page() {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="section-title">Privacy Policy</h1>
      <p className="mt-3 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
        Template policy – the business owner should review this text (ideally with legal advice) and replace the bracketed placeholders before launch.
      </p>
      <div className="prose-store mt-8">
        <p>BRIEVEWAYS HARDWARE (&quot;we&quot;) respects your privacy and processes personal data in line with the Kenya Data Protection Act, 2019.</p>
        <h2>What we collect</h2>
        <ul><li>Name, phone number, email and delivery address you provide at checkout or registration</li><li>Order and payment status information (we never store full card details or M-PESA PINs)</li><li>Messages you send through the contact form or AI shopping assistant</li></ul>
        <h2>How we use it</h2>
        <ul><li>To process, deliver and support your orders</li><li>To respond to enquiries</li><li>To send newsletters only if you subscribed (you can unsubscribe any time)</li><li>To improve our product search and assistant (search queries are analysed in aggregate)</li></ul>
        <h2>Sharing</h2>
        <p>We share data only with service providers needed to run the shop — payment processors (Safaricom M-PESA, our card gateway), delivery partners, and hosting/email providers — and when required by law.</p>
        <h2>Your rights</h2>
        <p>You may request access, correction or deletion of your personal data by contacting us at [Add email address].</p>
        <h2>Contact</h2>
        <p>[Data controller name, address and contact details]</p>
      </div>
    </div>
  );
}

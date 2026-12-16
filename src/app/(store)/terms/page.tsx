import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default function Page() {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="section-title">Terms & Conditions</h1>
      <p className="mt-3 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
        Template policy – the business owner should review this text (ideally with legal advice) and replace the bracketed placeholders before launch.
      </p>
      <div className="prose-store mt-8">
        <p>These terms apply to purchases made on this website operated by BRIEVEWAYS HARDWARE, Joska, Nairobi, Kenya.</p>
        <h2>Orders &amp; pricing</h2>
        <ul><li>All prices are in Kenyan Shillings (KES) and include VAT where applicable.</li><li>An order is confirmed when payment is verified (M-PESA/card) or when our team confirms a cash-on-delivery order.</li><li>We may cancel an order if an item becomes unavailable or a pricing error occurs; any payment received will be refunded.</li></ul>
        <h2>Delivery</h2>
        <p>Delivery charges depend on location and order size and are confirmed by our team before dispatch. Risk passes to the customer on delivery or collection.</p>
        <h2>Payments</h2>
        <p>Payments are processed by Safaricom M-PESA and our card payment gateway. We do not store card numbers or PINs.</p>
        <h2>Liability</h2>
        <p>[Owner to complete: warranty terms, limitation of liability, governing law (Kenya), dispute resolution.]</p>
      </div>
    </div>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Return Policy", alternates: { canonical: "/returns" } };

export default function Page() {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="section-title">Return Policy</h1>
      <p className="mt-3 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
        Template policy – the business owner should review this text (ideally with legal advice) and replace the bracketed placeholders before launch.
      </p>
      <div className="prose-store mt-8">
        <p>We want you to be satisfied with every purchase.</p>
        <h2>Eligible returns</h2>
        <ul><li>Unused items in original, resaleable condition and packaging, returned within [X] days with proof of purchase</li><li>Items delivered damaged or incorrect — please report within [X] hours of delivery</li></ul>
        <h2>Non-returnable items</h2>
        <ul><li>Cement, sand, ballast and other bulk materials once delivered (unless defective)</li><li>Timber, pipes, cables and sheets cut to length at your request</li><li>Mixed or tinted paints</li></ul>
        <h2>Refunds</h2>
        <p>Approved refunds are made to the original payment method (M-PESA or card) within [X] working days.</p>
        <h2>How to return</h2>
        <p>Contact us via the Contact page with your order number. [Owner to complete: return address / collection arrangements.]</p>
      </div>
    </div>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-8xl font-extrabold text-brand">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold uppercase">Page not found</h1>
      <p className="mt-2 text-steel">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn-primary">Go home</Link><Link href="/shop" className="btn-outline">Browse shop</Link></div>
    </div>
  );
}

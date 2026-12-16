import Link from "next/link";

/** Brand mark: a hex nut (hardware) enclosing a roofline (construction) over a bold "B". */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 2 58 17v30L32 62 6 47V17Z" fill="#f26b1d" />
      <path d="M32 7.5 53.5 20v24L32 56.5 10.5 44V20Z" fill="none" stroke="#121417" strokeOpacity=".25" strokeWidth="1.5" />
      <path d="m16 27 16-11 16 11" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="square" strokeLinejoin="miter" />
      <path
        d="M24 28h10.5c4.4 0 7 2.3 7 5.6 0 2.2-1.2 3.8-3.1 4.5 2.5.6 4.1 2.5 4.1 5.1 0 3.8-2.9 6.3-7.7 6.3H24Zm6.2 8.3h3.5c1.4 0 2.2-.7 2.2-1.9s-.8-1.8-2.2-1.8h-3.5Zm0 8.7h4.1c1.6 0 2.5-.8 2.5-2.1s-.9-2-2.5-2h-4.1Z"
        fill="#121417"
      />
    </svg>
  );
}

export function Logo({ dark = false, href = "/" }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="BRIEVEWAYS HARDWARE – home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block font-display text-[22px] font-extrabold uppercase tracking-wide ${dark ? "text-white" : "text-ink"}`}>
          Brieveways
        </span>
        <span className={`block text-[10px] font-bold uppercase tracking-[0.42em] ${dark ? "text-brand" : "text-brand-dark"}`}>Hardware</span>
      </span>
    </Link>
  );
}

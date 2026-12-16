import type { LucideIcon } from "lucide-react";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-steel">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({ label, value, hint, icon: Icon, tone = "default" }: { label: string; value: string | number; hint?: string; icon?: LucideIcon; tone?: "default" | "warn" | "brand" }) {
  return (
    <div className="rounded-xl border border-char/10 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-steel">{label}</p>
        {Icon && <Icon className={`h-4 w-4 ${tone === "warn" ? "text-warn" : tone === "brand" ? "text-brand" : "text-steel"}`} />}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-steel">{hint}</p>}
    </div>
  );
}

const STATUS_CLS: Record<string, string> = {
  PENDING: "bg-slate-100 text-slate-700",
  AWAITING_PAYMENT: "bg-amber-50 text-amber-800",
  PAYMENT_CONFIRMED: "bg-sky-50 text-sky-800",
  PROCESSING: "bg-indigo-50 text-indigo-800",
  READY_FOR_COLLECTION: "bg-violet-50 text-violet-800",
  OUT_FOR_DELIVERY: "bg-orange-50 text-orange-800",
  DELIVERED: "bg-emerald-50 text-emerald-800",
  CANCELLED: "bg-red-50 text-red-800",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge whitespace-nowrap ${STATUS_CLS[status] ?? "bg-slate-100"}`}>{ORDER_STATUS_LABEL[status as OrderStatus] ?? status}</span>;
}

export function PayBadge({ status, demo }: { status: string; demo?: boolean }) {
  const cls = status === "PAID" ? "bg-emerald-50 text-emerald-800" : status === "FAILED" ? "bg-red-50 text-red-800" : status === "PENDING" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700";
  return <span className={`badge whitespace-nowrap ${cls}`}>{status.charAt(0) + status.slice(1).toLowerCase()}{demo ? " · demo" : ""}</span>;
}

export function Card({ title, children, actions, className = "" }: { title?: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-char/10 bg-white ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-char/10 px-5 py-3.5">
          <h2 className="font-semibold text-ink">{title}</h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

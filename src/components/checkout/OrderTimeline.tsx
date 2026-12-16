import { Check, X } from "lucide-react";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { formatDate } from "@/lib/format";

const FLOW_DELIVERY: OrderStatus[] = ["PENDING", "PAYMENT_CONFIRMED", "PROCESSING", "OUT_FOR_DELIVERY", "DELIVERED"];
const FLOW_PICKUP: OrderStatus[] = ["PENDING", "PAYMENT_CONFIRMED", "PROCESSING", "READY_FOR_COLLECTION", "DELIVERED"];

export function OrderTimeline({ status, fulfilment, paymentMethod, history }: { status: string; fulfilment: string; paymentMethod: string; history: { status: string; note: string; at: string | Date }[] }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-bad">
        <X className="h-5 w-5" /> This order was cancelled.
      </div>
    );
  }
  let flow = fulfilment === "PICKUP" ? FLOW_PICKUP : FLOW_DELIVERY;
  if (paymentMethod === "COD") flow = flow.filter((s) => s !== "PAYMENT_CONFIRMED");
  const cur = status === "AWAITING_PAYMENT" ? 0 : Math.max(0, flow.indexOf(status as OrderStatus));
  const label = (s: OrderStatus, i: number) => (i === 0 && status === "AWAITING_PAYMENT" ? "Awaiting Payment" : i === 0 ? "Order Placed" : ORDER_STATUS_LABEL[s]);
  return (
    <div>
      <ol className="grid gap-4 sm:grid-cols-5 sm:gap-2">
        {flow.map((s, i) => {
          const done = i <= cur;
          return (
            <li key={s} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-brand text-white" : "bg-mist text-steel"}`}>
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`text-sm ${i === cur ? "font-bold text-ink" : done ? "text-char" : "text-steel"}`}>{label(s, i)}</span>
            </li>
          );
        })}
      </ol>
      {history.length > 0 && (
        <ul className="mt-6 space-y-3 border-l-2 border-mist pl-4">
          {[...history].reverse().map((h, i) => (
            <li key={i} className="text-sm">
              <p className="font-semibold">{ORDER_STATUS_LABEL[h.status as OrderStatus] ?? h.status}</p>
              <p className="text-char/70">{h.note}</p>
              <p className="text-xs text-steel">{formatDate(h.at, true)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

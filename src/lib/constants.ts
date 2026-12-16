export const BRAND = {
  name: "BRIEVEWAYS HARDWARE",
  shortName: "Brieveways",
  location: "Joska, Nairobi, Kenya",
  tagline: "Build Stronger. Build Smarter. Build with Brieveways.",
};

export const ORDER_STATUSES = [
  "PENDING",
  "AWAITING_PAYMENT",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "READY_FOR_COLLECTION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  AWAITING_PAYMENT: "Awaiting Payment",
  PAYMENT_CONFIRMED: "Payment Confirmed",
  PROCESSING: "Processing",
  READY_FOR_COLLECTION: "Ready for Collection",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const PAYMENT_METHODS = ["MPESA", "CARD", "COD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  MPESA: "M-PESA",
  CARD: "Card",
  COD: "Cash on Delivery",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export const INVENTORY_TYPES = ["SALE", "RESTOCK", "ADJUSTMENT", "ORDER_CANCELLED", "INITIAL"] as const;

export const MAX_QTY_PER_LINE = 999;

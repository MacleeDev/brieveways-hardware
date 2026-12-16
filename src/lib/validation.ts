import { z } from "zod";
import { normalizeKenyanPhone } from "./format";
import { ORDER_STATUSES, PAYMENT_METHODS } from "./constants";

// Strip control chars & angle brackets from free text (React escapes on render; this keeps stored data clean).
const clean = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F<>]/g, ""));

export const kenyanPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeKenyanPhone(v);
    if (!n) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid Kenyan phone number, e.g. 0712 345 678" });
      return z.NEVER;
    }
    return n;
  });

export const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(160);

export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const registerSchema = z.object({
  name: clean(80).pipe(z.string().min(2, "Enter your full name")),
  email,
  phone: kenyanPhone.optional().or(z.literal("").transform(() => undefined)),
  password,
});

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });

export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password });

export const profileSchema = z.object({
  name: clean(80).pipe(z.string().min(2)),
  phone: kenyanPhone.optional().or(z.literal("").transform(() => undefined)),
  currentPassword: z.string().max(128).optional(),
  newPassword: password.optional().or(z.literal("").transform(() => undefined)),
});

export const addressSchema = z.object({
  label: clean(30).default("Home"),
  fullName: clean(80).pipe(z.string().min(2)),
  phone: kenyanPhone,
  location: clean(80).pipe(z.string().min(2, "Enter the delivery area")),
  address: clean(200).pipe(z.string().min(3, "Enter the street / building / landmark")),
  isDefault: z.boolean().default(false),
});

export const cartAddSchema = z.object({
  productId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(999).default(1),
});
export const cartUpdateSchema = z.object({ productId: z.string().min(1).max(40), quantity: z.number().int().min(0).max(999) });

export const checkoutSchema = z
  .object({
    customerName: clean(80).pipe(z.string().min(2, "Enter your full name")),
    phone: kenyanPhone,
    email,
    fulfilment: z.enum(["DELIVERY", "PICKUP"]),
    deliveryLocation: clean(80),
    deliveryAddress: clean(250),
    notes: clean(500).default(""),
    paymentMethod: z.enum(PAYMENT_METHODS),
    mpesaPhone: kenyanPhone.optional(),
    saveAddress: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment === "DELIVERY") {
      if (v.deliveryLocation.length < 2) ctx.addIssue({ code: "custom", path: ["deliveryLocation"], message: "Enter the delivery area" });
      if (v.deliveryAddress.length < 3) ctx.addIssue({ code: "custom", path: ["deliveryAddress"], message: "Enter the delivery address" });
    }
  });

export const trackSchema = z.object({ orderNumber: z.string().trim().toUpperCase().min(6).max(30), phone: kenyanPhone });

export const reviewSchema = z.object({
  productId: z.string().min(1).max(40),
  rating: z.number().int().min(1).max(5),
  title: clean(80).pipe(z.string().min(2)),
  body: clean(1500).pipe(z.string().min(5)),
});

export const contactSchema = z.object({
  name: clean(80).pipe(z.string().min(2)),
  email,
  phone: z.string().trim().max(20).default(""),
  subject: clean(120).default(""),
  message: clean(3000).pipe(z.string().min(5, "Please enter a message")),
});

export const newsletterSchema = z.object({ email });

export const productSchema = z
  .object({
    name: clean(140).pipe(z.string().min(3)),
    sku: z.string().trim().toUpperCase().min(3).max(40).regex(/^[A-Z0-9-]+$/, "SKU may contain letters, numbers and dashes"),
    categoryId: z.string().min(1),
    description: clean(5000).pipe(z.string().min(10)),
    shortDescription: clean(300).default(""),
    price: z.number().int().min(1).max(10_000_000),
    discountPrice: z.number().int().min(1).max(10_000_000).nullable().optional(),
    stock: z.number().int().min(0).max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(100_000).default(10),
    unit: clean(40).default("piece"),
    specs: z.record(clean(60), clean(200)).default({}),
    tags: clean(500).default(""),
    images: z.array(z.object({ url: z.string().max(500), alt: clean(200).default("") })).max(10).default([]),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isDemo: z.boolean().default(false),
  })
  .refine((v) => v.discountPrice == null || v.discountPrice < v.price, {
    path: ["discountPrice"],
    message: "Discount price must be lower than the regular price",
  })
  .refine((v) => v.images.every((i) => i.url.startsWith("/") || i.url.startsWith("https://")), {
    path: ["images"],
    message: "Image URLs must be site-relative or https",
  });

export const categorySchema = z.object({
  name: clean(80).pipe(z.string().min(2)),
  description: clean(500).default(""),
  keywords: clean(1000).default(""),
  icon: z.string().max(30).default("box"),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const orderUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  note: clean(300).default(""),
  paymentStatus: z.enum(["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  deliveryFee: z.number().int().min(0).max(1_000_000).optional(),
});

export const inventorySchema = z.object({
  productId: z.string().min(1),
  change: z.number().int().min(-100000).max(100000).refine((n) => n !== 0, "Change cannot be zero"),
  type: z.enum(["RESTOCK", "ADJUSTMENT"]),
  reason: clean(200).default(""),
});

export const chatSchema = z.object({
  sessionId: z.string().max(40).optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) }))
    .min(1)
    .max(30),
});

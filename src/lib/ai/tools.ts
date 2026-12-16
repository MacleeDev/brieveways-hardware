import "server-only";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { prisma } from "../db";
import { availabilityOf, AVAILABILITY_LABEL, effectivePrice, normalizeKenyanPhone, parseSpecs } from "../format";
import { searchProducts, type SearchProduct, type SortKey } from "../search/engine";
import { getSettings } from "../settings";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus } from "../constants";

export type ChatLink = { label: string; href: string };

/** Per-request context: products & links the assistant chose to show as cards. */
export type ToolContext = {
  sessionId: string;
  shownProducts: SearchProduct[];
  links: ChatLink[];
  lastResults: Map<string, SearchProduct>;
};

const placeholder = (v: string) => !v || /\[add|\[opening|\[closing|\[hours/i.test(v);

function compact(p: SearchProduct) {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    category: p.category.name,
    category_slug: p.category.slug,
    price_kes: p.effectivePrice,
    regular_price_kes: p.discountPrice != null ? p.price : undefined,
    on_offer: p.discountPrice != null,
    unit: p.unit,
    availability: AVAILABILITY_LABEL[p.availability],
    units_in_stock: p.stock,
    summary: p.shortDescription,
    url: `/products/${p.slug}`,
  };
}

export const TOOLS: Anthropic.Beta.Messages.BetaTool[] = [
  {
    name: "search_products",
    description:
      "Search the live BRIEVEWAYS HARDWARE product database. Understands natural language, synonyms (e.g. mabati → roofing sheets, kango → rotary hammer), typos and price phrases. Use this before stating ANY product name, price, stock level or specification. Returns products with current prices in KES and stock availability, plus the category the query maps to.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What the customer is looking for, in plain words, e.g. 'affordable drill for home use' or 'pvc pipes'." },
        category_slug: { type: "string", description: "Optional: restrict to one category slug from list_categories." },
        max_price: { type: "number", description: "Optional maximum price in KES." },
        min_price: { type: "number", description: "Optional minimum price in KES." },
        in_stock_only: { type: "boolean", description: "Only return items currently in stock." },
        sort: { type: "string", enum: ["relevance", "price_asc", "price_desc", "newest"] },
        limit: { type: "integer", description: "Max results (1-12, default 8)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_product_details",
    description:
      "Get full details for one product: description, technical specifications, current price, stock and genuine customer review summary, plus in-stock alternatives from the same category. Use when explaining specifications, checking availability, or suggesting alternatives for an out-of-stock item.",
    input_schema: {
      type: "object",
      properties: { product_id: { type: "string", description: "Product id from search results." } },
      required: ["product_id"],
      additionalProperties: false,
    },
  },
  {
    name: "compare_products",
    description: "Side-by-side comparison (price, stock, specifications) of 2-4 products from the database.",
    input_schema: {
      type: "object",
      properties: { product_ids: { type: "array", items: { type: "string" }, description: "2 to 4 product ids." } },
      required: ["product_ids"],
      additionalProperties: false,
    },
  },
  {
    name: "list_categories",
    description: "List all store categories with their slugs, descriptions, related terms, product counts and page links.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_store_info",
    description:
      "Get the store's official information on a topic. Use this instead of guessing about delivery, payment options, contact details, opening hours, location, how to order, returns or guest checkout.",
    input_schema: {
      type: "object",
      properties: {
        topic: { type: "string", enum: ["delivery", "payment", "contact", "hours", "location", "ordering", "returns", "accounts"] },
      },
      required: ["topic"],
      additionalProperties: false,
    },
  },
  {
    name: "check_order_status",
    description: "Look up an order's progress. Requires BOTH the order number (e.g. BW-261216-ABCDE) and the phone number used at checkout.",
    input_schema: {
      type: "object",
      properties: { order_number: { type: "string" }, phone: { type: "string" } },
      required: ["order_number", "phone"],
      additionalProperties: false,
    },
  },
  {
    name: "show_products",
    description:
      "Display product cards (image, live price, stock, Add to Cart button) in the chat for the customer. Call this whenever you recommend or mention specific products, with the ids in your preferred order. Optionally include a category_slug to add a 'Browse category' link.",
    input_schema: {
      type: "object",
      properties: {
        product_ids: { type: "array", items: { type: "string" }, description: "Up to 6 product ids from tool results." },
        category_slug: { type: "string", description: "Optional category to link to." },
      },
      required: ["product_ids"],
      additionalProperties: false,
    },
  },
];

const searchInput = z.object({
  query: z.string().max(300),
  category_slug: z.string().max(80).optional(),
  max_price: z.number().nonnegative().optional(),
  min_price: z.number().nonnegative().optional(),
  in_stock_only: z.boolean().optional(),
  sort: z.enum(["relevance", "price_asc", "price_desc", "newest"]).optional(),
  limit: z.number().int().min(1).max(12).optional(),
});

async function productsByIds(ids: string[]): Promise<SearchProduct[]> {
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  const byId = new Map<string, SearchProduct>(
    rows.map((p) => [
      p.id,
      {
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        price: p.price,
        discountPrice: p.discountPrice,
        effectivePrice: effectivePrice(p),
        stock: p.stock,
        availability: availabilityOf(p),
        unit: p.unit,
        image: p.images[0]?.url ?? null,
        shortDescription: p.shortDescription,
        category: { name: p.category.name, slug: p.category.slug },
        isFeatured: p.isFeatured,
        createdAt: p.createdAt.toISOString(),
      },
    ]),
  );
  return ids.map((id) => byId.get(id)).filter((p): p is SearchProduct => !!p);
}

export async function executeTool(name: string, input: unknown, ctx: ToolContext): Promise<unknown> {
  switch (name) {
    case "search_products": {
      const a = searchInput.parse(input);
      const r = await searchProducts({
        query: a.query,
        category: a.category_slug,
        maxPrice: a.max_price,
        minPrice: a.min_price,
        inStockOnly: a.in_stock_only,
        sort: a.sort as SortKey | undefined,
        limit: a.limit ?? 8,
      });
      for (const p of r.products) ctx.lastResults.set(p.id, p);
      await prisma.searchLog.create({
        data: { query: a.query.slice(0, 300), source: "CHAT", resultsCount: r.total, detectedCategory: r.interpretation.category?.name },
      });
      return {
        matched_category: r.interpretation.category
          ? { ...r.interpretation.category, url: `/categories/${r.interpretation.category.slug}` }
          : null,
        interpretation: r.interpretation.summary || undefined,
        spelling_corrections: r.interpretation.corrections.length ? r.interpretation.corrections : undefined,
        total_matches: r.total,
        products: r.products.map(compact),
        note:
          r.total === 0
            ? "No matching products exist in the database. Tell the customer honestly and suggest related categories."
            : "Prices are current database values in KES. Catalogue prices are indicative demo prices until confirmed by the store.",
      };
    }

    case "get_product_details": {
      const { product_id } = z.object({ product_id: z.string().max(40) }).parse(input);
      const p = await prisma.product.findFirst({
        where: { OR: [{ id: product_id }, { slug: product_id }], isActive: true },
        include: { category: true, reviews: { where: { approved: true }, select: { rating: true } } },
      });
      if (!p) return { error: "Product not found in the database." };
      await prisma.productInterest.create({ data: { productId: p.id, source: "CHAT" } });
      const alternatives = await prisma.product.findMany({
        where: { categoryId: p.categoryId, id: { not: p.id }, isActive: true, stock: { gt: 0 } },
        include: { category: true, images: { take: 1, orderBy: { sortOrder: "asc" } } },
        take: 4,
        orderBy: { price: "asc" },
      });
      const alts = await productsByIds(alternatives.map((a) => a.id));
      for (const a of alts) ctx.lastResults.set(a.id, a);
      const [full] = await productsByIds([p.id]);
      if (full) ctx.lastResults.set(full.id, full);
      const ratings = p.reviews.map((r) => r.rating);
      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category.name,
        category_url: `/categories/${p.category.slug}`,
        price_kes: effectivePrice(p),
        regular_price_kes: p.discountPrice != null ? p.price : undefined,
        unit: p.unit,
        availability: AVAILABILITY_LABEL[availabilityOf(p)],
        units_in_stock: p.stock,
        description: p.description,
        specifications: parseSpecs(p.specs),
        reviews: ratings.length
          ? { count: ratings.length, average_rating: +(ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) }
          : "No customer reviews yet",
        url: `/products/${p.slug}`,
        in_stock_alternatives_same_category: alts.map(compact),
      };
    }

    case "compare_products": {
      const { product_ids } = z.object({ product_ids: z.array(z.string().max(40)).min(2).max(4) }).parse(input);
      const rows = await prisma.product.findMany({ where: { id: { in: product_ids }, isActive: true } });
      const list = await productsByIds(rows.map((r) => r.id));
      for (const a of list) ctx.lastResults.set(a.id, a);
      return rows.map((p) => ({
        id: p.id,
        name: p.name,
        price_kes: effectivePrice(p),
        availability: AVAILABILITY_LABEL[availabilityOf(p)],
        unit: p.unit,
        specifications: parseSpecs(p.specs),
        summary: p.shortDescription,
      }));
    }

    case "list_categories": {
      const cats = await prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      });
      return cats.map((c) => ({
        name: c.name,
        slug: c.slug,
        description: c.description,
        related_terms: c.keywords.split(",").slice(0, 12).join(", "),
        product_count: c._count.products,
        url: `/categories/${c.slug}`,
      }));
    }

    case "get_store_info": {
      const { topic } = z.object({ topic: z.string() }).parse(input);
      const s = await getSettings();
      const unpublished = "Not yet published by the store – suggest the Contact page (/contact).";
      const info: Record<string, unknown> = {
        delivery: { details: s.deliveryInfo, pickup: "Customers can choose free collection at the Joska store during checkout." },
        payment: {
          methods: [
            s.mpesaEnabled === "true" && "M-PESA (STK Push prompt sent to your phone at checkout)",
            s.cardEnabled === "true" && "Debit/credit card via secure payment gateway",
            s.codEnabled === "true" && "Cash on Delivery / pay on collection",
          ].filter(Boolean),
          currency: "Kenyan Shillings (KES)",
        },
        contact: {
          phone: placeholder(s.storePhone) ? unpublished : s.storePhone,
          email: placeholder(s.storeEmail) ? unpublished : s.storeEmail,
          whatsapp: s.whatsappNumber ? `https://wa.me/${s.whatsappNumber}` : unpublished,
          contact_page: "/contact",
        },
        hours: { opening_hours: placeholder(s.openingHours) ? unpublished : s.openingHours },
        location: { location: "Joska, Nairobi, Kenya", directions: "See the map on /contact" },
        ordering: {
          steps: [
            "Browse /shop or ask me to find products",
            "Click 'Add to Cart' (in chat or on the product page)",
            "Open the cart (/cart) and click Checkout",
            "Enter name, phone, email and choose delivery or store pickup",
            "Pay with M-PESA, card or cash on delivery (if enabled)",
            "You receive an order number – track it any time at /track",
          ],
          guest_checkout: s.allowGuestCheckout === "true" ? "Allowed – no account needed" : "Customers must sign in or register first",
        },
        returns: { policy_page: "/returns", note: "Full return conditions are on the Return Policy page." },
        accounts: { register: "/account/register", login: "/account/login", benefits: "Order history, saved addresses, faster checkout" },
      };
      return info[topic] ?? { error: "Unknown topic" };
    }

    case "check_order_status": {
      const a = z.object({ order_number: z.string().max(40), phone: z.string().max(20) }).parse(input);
      const phone = normalizeKenyanPhone(a.phone);
      if (!phone) return { error: "Invalid phone number format." };
      const order = await prisma.order.findFirst({
        where: { orderNumber: a.order_number.trim().toUpperCase(), phone },
        include: { items: true },
      });
      if (!order) return { error: "No order found with that order number and phone number combination." };
      return {
        order_number: order.orderNumber,
        status: ORDER_STATUS_LABEL[order.status as OrderStatus] ?? order.status,
        payment: `${PAYMENT_METHOD_LABEL[order.paymentMethod as keyof typeof PAYMENT_METHOD_LABEL] ?? order.paymentMethod} – ${PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}`,
        total_kes: order.total,
        items: order.items.map((i) => `${i.quantity} × ${i.productName}`),
        placed: order.createdAt.toISOString(),
        tracking_page: `/track?order=${order.orderNumber}`,
      };
    }

    case "show_products": {
      const a = z.object({ product_ids: z.array(z.string().max(40)).max(6), category_slug: z.string().max(80).optional() }).parse(input);
      const products = await productsByIds(a.product_ids);
      for (const p of products) if (!ctx.shownProducts.some((s) => s.id === p.id)) ctx.shownProducts.push(p);
      if (products.length) {
        await prisma.productInterest.createMany({ data: products.map((p) => ({ productId: p.id, source: "CHAT" })) });
      }
      if (a.category_slug) {
        const c = await prisma.category.findUnique({ where: { slug: a.category_slug } });
        if (c && !ctx.links.some((l) => l.href.endsWith(c.slug))) ctx.links.push({ label: `Browse ${c.name}`, href: `/categories/${c.slug}` });
      }
      const missing = a.product_ids.length - products.length;
      return { displayed: products.length, ...(missing ? { warning: `${missing} id(s) were not found and were not shown.` } : {}) };
    }

    default:
      return { error: `Unknown tool ${name}` };
  }
}

import "server-only";
import { prisma } from "../db";
import { searchProducts, normalize } from "../search/engine";
import { getSettings } from "../settings";
import { formatKES } from "../format";
import type { ChatLink } from "./tools";
import type { SearchProduct } from "../search/engine";

/**
 * Database-only assistant used when no LLM is configured or the AI service fails.
 * Answers come exclusively from the product database and store settings.
 */
export async function fallbackReply(message: string, sessionId: string): Promise<{ reply: string; products: SearchProduct[]; links: ChatLink[] }> {
  void sessionId;
  const text = normalize(message);
  const s = await getSettings();

  if (/^(hi|hello|hey|habari|jambo|good (morning|afternoon|evening)|sasa|niaje)\b/.test(text) && text.split(" ").length <= 4) {
    return {
      reply: "Hello! Tell me what you're building or fixing, or name a product — for example “cement”, “PVC pipes” or “cordless drill” — and I'll find it in our catalogue.",
      products: [],
      links: [{ label: "Browse all categories", href: "/categories" }],
    };
  }
  if (/\b(track|where is my order|order status|my order)\b/.test(text)) {
    return {
      reply: "You can check your order's progress on the Track Order page using your order number (e.g. BW-261216-ABCDE) and the phone number you used at checkout.",
      products: [],
      links: [{ label: "Track my order", href: "/track" }],
    };
  }
  if (/\b(how (do|can) i (order|buy|checkout|pay)|place an order|checkout|payment|pay|mpesa|m pesa|card|cash on delivery)\b/.test(text)) {
    const methods = [s.mpesaEnabled === "true" && "M-PESA", s.cardEnabled === "true" && "card", s.codEnabled === "true" && "cash on delivery"].filter(Boolean);
    return {
      reply: `Ordering is simple:\n- Add products to your cart\n- Open the cart and click Checkout\n- Enter your details and choose delivery or pickup at our Joska store\n- Pay with ${methods.join(", ")}\nYou'll get an order number to track your order.`,
      products: [],
      links: [{ label: "View cart", href: "/cart" }],
    };
  }
  if (/\b(deliver|delivery|transport|shipping|pickup|collect)\b/.test(text)) {
    return { reply: s.deliveryInfo, products: [], links: [{ label: "Contact us", href: "/contact" }] };
  }
  if (/\b(contact|phone|call|email|whatsapp|location|where are you|open|hours)\b/.test(text)) {
    return {
      reply: "We're located in Joska, Nairobi. Our contact details, opening hours and map are on the Contact page.",
      products: [],
      links: [{ label: "Contact page", href: "/contact" }],
    };
  }

  const r = await searchProducts({ query: message, limit: 6 });
  await prisma.searchLog.create({
    data: { query: message.slice(0, 300), source: "CHAT", resultsCount: r.total, detectedCategory: r.interpretation.category?.name },
  });
  const links: ChatLink[] = [];
  if (r.interpretation.category) links.push({ label: `Browse ${r.interpretation.category.name}`, href: `/categories/${r.interpretation.category.slug}` });

  if (r.products.length === 0) {
    return {
      reply: "I couldn't find that in our current catalogue. Try different words, or browse our categories — our team can also advise on special orders via the Contact page.",
      products: [],
      links: [{ label: "All categories", href: "/categories" }, { label: "Contact us", href: "/contact" }],
    };
  }
  await prisma.productInterest.createMany({ data: r.products.map((p) => ({ productId: p.id, source: "CHAT" })) });
  const cheapest = [...r.products].filter((p) => p.stock > 0).sort((a, b) => a.effectivePrice - b.effectivePrice)[0];
  const intro = r.interpretation.category
    ? `You'll find these in our ${r.interpretation.category.name} category.`
    : "Here are the closest matches in our catalogue.";
  const fix = r.interpretation.corrections.length ? ` (I read “${r.interpretation.corrections.map((c) => c.from).join(", ")}” as “${r.interpretation.corrections.map((c) => c.to).join(", ")}”.)` : "";
  const cheap = cheapest ? ` The lowest-priced available option shown is ${cheapest.name} at ${formatKES(cheapest.effectivePrice)}.` : "";
  return {
    reply: `${intro}${fix} I found ${r.total} matching product${r.total === 1 ? "" : "s"}${r.interpretation.summary ? ` (${r.interpretation.summary})` : ""}.${cheap}`,
    products: r.products,
    links,
  };
}

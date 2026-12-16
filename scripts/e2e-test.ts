/**
 * End-to-end API test against a running server (npm run build && npm start, or npm run dev).
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 * Uses the demo/sandbox payment mode. It creates test data (a customer, orders, one product);
 * run `npm run db:reset` afterwards for a clean demo database.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const prisma = new PrismaClient();

let passed = 0;
const failures: string[] = [];

class Client {
  cookies = new Map<string, string>();
  async req(path: string, init: { method?: string; body?: unknown } = {}) {
    const res = await fetch(BASE + path, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        Origin: BASE,
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      redirect: "manual",
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      const v = kv.slice(i + 1);
      if (v) this.cookies.set(kv.slice(0, i), v);
      else this.cookies.delete(kv.slice(0, i));
    }
    const text = await res.text();
    let data: any = text;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, headers: res.headers };
  }
}

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  \x1b[31m✗ ${name}\x1b[0m\n      ${(e as Error).message}`);
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}
const stockOf = async (id: string) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stock;

async function main() {
  console.log(`\nBrieveways e2e against ${BASE}\n`);
  const guest = new Client();
  const user = new Client();
  const admin = new Client();
  const email = `e2e-${Date.now()}@example.com`;
  const phone = "0712345678";
  const inStock = await prisma.product.findFirstOrThrow({ where: { isActive: true, stock: { gt: 20 } }, orderBy: { name: "asc" } });
  const outOfStock = await prisma.product.findFirst({ where: { isActive: true, stock: 0 } });

  console.log("Pages");
  for (const p of ["/", "/shop", "/categories", "/categories/plumbing-sanitary", `/products/${inStock.slug}`, "/cart", "/checkout", "/track", "/about", "/contact", "/privacy", "/terms", "/returns", "/account/login", "/account/register", "/sitemap.xml", "/robots.txt", "/admin/login"]) {
    await test(`GET ${p} → 200`, async () => {
      const r = await guest.req(p);
      assert(r.status === 200, `status ${r.status}`);
    });
  }
  await test("unknown product → 404", async () => assert((await guest.req("/products/does-not-exist")).status === 404, "not 404"));
  await test("product page has JSON-LD + OG tags", async () => {
    const r = await guest.req(`/products/${inStock.slug}`);
    assert(String(r.data).includes("application/ld+json"), "no JSON-LD");
    assert(String(r.data).includes('property="og:title"'), "no og:title");
  });
  await test("admin pages redirect anonymous users", async () => {
    const r = await guest.req("/admin");
    assert(r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/admin/login"), `status ${r.status}`);
  });

  console.log("\nSmart search");
  const searches: [string, (d: any) => string | true][] = [
    ["cement", (d) => d.products.some((p: any) => /cement/i.test(p.name)) || "no cement"],
    ["I need cement for building a 3 bedroom house", (d) => d.products.some((p: any) => /cement/i.test(p.name)) || "no cement"],
    ["pvc pipes", (d) => d.products[0]?.category.slug === "plumbing-sanitary" || `top: ${d.products[0]?.name}`],
    ["plumbing materials under 5k", (d) => (d.products.length > 0 && d.products.every((p: any) => p.effectivePrice <= 5000)) || "price filter broken"],
    ["cemnt", (d) => d.products.some((p: any) => /cement/i.test(p.name)) || "typo not corrected"],
    ["drils", (d) => d.products.some((p: any) => /drill/i.test(p.name)) || "typo not corrected"],
    ["mabati", (d) => d.products.some((p: any) => p.category.slug === "roofing-materials") || "synonym failed"],
    ["nails", (d) => d.products[0]?.category.slug === "fasteners-accessories" || `top: ${d.products[0]?.name}`],
    ["cheapest electric drill", (d) => /drill/i.test(d.products[0]?.name ?? "") || `top: ${d.products[0]?.name}`],
    ["xyzzyqwerty", (d) => d.products.length === 0 || "should be empty"],
  ];
  for (const [q, check] of searches) {
    await test(`search "${q}"`, async () => {
      const r = await guest.req(`/api/search?q=${encodeURIComponent(q)}&log=0`);
      assert(r.status === 200, `status ${r.status}`);
      const ok = check(r.data);
      assert(ok === true, ok as string);
    });
  }

  console.log("\nCart");
  await test("add to cart", async () => {
    const r = await guest.req("/api/cart", { body: { productId: inStock.id, quantity: 2 } });
    assert(r.status === 200 && r.data.itemCount === 2, `got ${JSON.stringify(r.data).slice(0, 200)}`);
  });
  await test("cart persists via cookie", async () => {
    const r = await guest.req("/api/cart");
    assert(r.data.items?.[0]?.productId === inStock.id, "item missing");
  });
  await test("cannot exceed stock", async () => {
    const r = await guest.req("/api/cart", { method: "PATCH", body: { productId: inStock.id, quantity: inStock.stock + 5 } });
    assert(r.status === 400 || r.status === 409 || (r.status === 200 && r.data.items[0].quantity <= inStock.stock), `status ${r.status}`);
  });
  if (outOfStock)
    await test("cannot add out-of-stock product", async () => {
      const r = await guest.req("/api/cart", { body: { productId: outOfStock.id, quantity: 1 } });
      assert(r.status >= 400, `status ${r.status}`);
    });
  await test("update quantity + remove", async () => {
    let r = await guest.req("/api/cart", { method: "PATCH", body: { productId: inStock.id, quantity: 1 } });
    assert(r.data.itemCount === 1, `count ${r.data.itemCount}`);
    r = await guest.req("/api/cart", { method: "PATCH", body: { productId: inStock.id, quantity: 0 } });
    assert(r.data.itemCount === 0, `count ${r.data.itemCount}`);
  });

  console.log("\nGuest checkout — cash on delivery");
  let codOrder = "";
  const before = await stockOf(inStock.id);
  await test("checkout validates input", async () => {
    await guest.req("/api/cart", { body: { productId: inStock.id, quantity: 3 } });
    const r = await guest.req("/api/checkout", { body: { customerName: "E2E Guest", phone: "123", email: "bad", fulfilment: "DELIVERY", deliveryLocation: "", deliveryAddress: "", paymentMethod: "COD" } });
    assert(r.status === 400, `status ${r.status}`);
  });
  await test("COD order placed, stock reserved", async () => {
    const r = await guest.req("/api/checkout", { body: { customerName: "E2E Guest", phone, email, fulfilment: "DELIVERY", deliveryLocation: "Joska", deliveryAddress: "Test lane", paymentMethod: "COD" } });
    assert(r.status === 201, `status ${r.status} ${JSON.stringify(r.data)}`);
    codOrder = r.data.orderNumber;
    assert(/^BW-\d{6}-[A-Z0-9]{5}$/.test(codOrder), `order number ${codOrder}`);
    assert((await stockOf(inStock.id)) === before - 3, "stock not decremented");
    assert((await guest.req("/api/cart")).data.itemCount === 0, "cart not cleared");
  });
  await test("order page needs access token", async () => {
    const order = await prisma.order.findUniqueOrThrow({ where: { orderNumber: codOrder } });
    assert(order.paymentStatus === "UNPAID" && order.status === "PENDING", `${order.status}/${order.paymentStatus}`);
    const anon = new Client();
    const r = await anon.req(`/order/${codOrder}`);
    assert(r.status === 404 || String(r.data).includes("Track"), "order visible without token");
  });
  await test("tracking with order number + phone", async () => {
    const r = await guest.req("/api/orders/track", { body: { orderNumber: codOrder, phone: "+254712345678" } });
    assert(r.status === 200 && r.data.status === "PENDING", `status ${r.status}`);
    const bad = await guest.req("/api/orders/track", { body: { orderNumber: codOrder, phone: "0799999999" } });
    assert(bad.status === 404, "wrong phone should 404");
  });

  console.log("\nAccounts");
  await test("register", async () => {
    const r = await user.req("/api/auth/register", { body: { name: "E2E Customer", email, phone, password: "Passw0rd!x" } });
    assert(r.status === 200 || r.status === 201, `status ${r.status} ${JSON.stringify(r.data)}`);
  });
  await test("duplicate registration rejected", async () => {
    const r = await new Client().req("/api/auth/register", { body: { name: "Dup", email, password: "Passw0rd!x" } });
    assert(r.status === 409 || r.status === 400, `status ${r.status}`);
  });
  await test("logout + wrong password + login", async () => {
    await user.req("/api/auth/logout", { body: {} });
    assert((await user.req("/account")).status >= 300, "account reachable after logout");
    assert((await user.req("/api/auth/login", { body: { email, password: "wrong-pass1" } })).status === 401, "wrong password accepted");
    const r = await user.req("/api/auth/login", { body: { email, password: "Passw0rd!x" } });
    assert(r.status === 200, `status ${r.status}`);
    assert((await user.req("/account")).status === 200, "account page not reachable");
  });
  await test("profile + address book", async () => {
    let r = await user.req("/api/account/profile", { method: "PATCH", body: { name: "E2E Customer Renamed", phone } });
    assert(r.status === 200, `profile ${r.status} ${JSON.stringify(r.data)}`);
    r = await user.req("/api/account/addresses", { body: { label: "Site", fullName: "E2E", phone, location: "Joska", address: "Plot 1", isDefault: true } });
    assert(r.status === 200 || r.status === 201, `address ${r.status} ${JSON.stringify(r.data)}`);
  });
  await test("password reset flow", async () => {
    const r = await new Client().req("/api/auth/forgot-password", { body: { email } });
    assert(r.status === 200, `status ${r.status}`);
    const tokens = await prisma.passwordResetToken.count({ where: { user: { email } } });
    assert(tokens === 1, `tokens ${tokens}`);
  });

  console.log("\nM-PESA (sandbox)");
  let mpesaOrder = "", mpesaToken = "";
  await test("logged-in M-PESA order", async () => {
    await user.req("/api/cart", { body: { productId: inStock.id, quantity: 1 } });
    const r = await user.req("/api/checkout", { body: { customerName: "E2E Customer", phone, email, fulfilment: "PICKUP", deliveryLocation: "", deliveryAddress: "", paymentMethod: "MPESA" } });
    assert(r.status === 201, `status ${r.status} ${JSON.stringify(r.data)}`);
    mpesaOrder = r.data.orderNumber;
    mpesaToken = r.data.token;
  });
  await test("STK push (demo) + failed attempt", async () => {
    let r = await user.req("/api/payments/mpesa/initiate", { body: { orderNumber: mpesaOrder, phone, t: mpesaToken } });
    assert(r.status === 200 && r.data.mode === "demo", `initiate ${r.status} ${JSON.stringify(r.data)}`);
    r = await user.req("/api/payments/mpesa/simulate", { body: { paymentId: r.data.paymentId, outcome: "cancelled", t: mpesaToken } });
    assert(r.status === 200, `simulate ${r.status}`);
    const o = await prisma.order.findUniqueOrThrow({ where: { orderNumber: mpesaOrder } });
    assert(o.paymentStatus !== "PAID", "cancelled payment marked paid");
  });
  await test("STK push (demo) success → paid, flagged as sandbox", async () => {
    let r = await user.req("/api/payments/mpesa/initiate", { body: { orderNumber: mpesaOrder, phone, t: mpesaToken } });
    const pid = r.data.paymentId;
    r = await user.req("/api/payments/mpesa/simulate", { body: { paymentId: pid, outcome: "success", t: mpesaToken } });
    assert(r.status === 200, `simulate ${r.status}`);
    r = await user.req(`/api/payments/status?order=${mpesaOrder}&t=${mpesaToken}`);
    assert(r.data.paymentStatus === "PAID" && r.data.payment.isDemo === true, JSON.stringify(r.data));
    const o = await prisma.order.findUniqueOrThrow({ where: { orderNumber: mpesaOrder } });
    assert(o.status === "PAYMENT_CONFIRMED", `status ${o.status}`);
  });
  await test("paid order cannot be paid twice", async () => {
    const r = await user.req("/api/payments/mpesa/initiate", { body: { orderNumber: mpesaOrder, phone, t: mpesaToken } });
    assert(r.status === 409, `status ${r.status}`);
  });
  await test("order history shows order", async () => {
    const r = await user.req("/account/orders");
    assert(String(r.data).includes(mpesaOrder), "order not in history");
  });

  console.log("\nCard (sandbox)");
  await test("card order: decline then approve", async () => {
    await guest.req("/api/cart", { body: { productId: inStock.id, quantity: 1 } });
    let r = await guest.req("/api/checkout", { body: { customerName: "E2E Card", phone, email, fulfilment: "PICKUP", deliveryLocation: "", deliveryAddress: "", paymentMethod: "CARD" } });
    assert(r.status === 201, `checkout ${r.status}`);
    const { orderNumber, token } = r.data;
    r = await guest.req("/api/payments/card/initiate", { body: { orderNumber, t: token } });
    assert(r.status === 200 && r.data.redirectUrl.includes("card-sandbox"), JSON.stringify(r.data));
    const ref = new URL(BASE + r.data.redirectUrl).searchParams.get("ref")!;
    r = await guest.req("/api/payments/card/simulate", { body: { reference: ref, approve: false, t: token } });
    assert(r.data.status === "FAILED", `decline ${JSON.stringify(r.data)}`);
    r = await guest.req("/api/payments/card/initiate", { body: { orderNumber, t: token } });
    const ref2 = new URL(BASE + r.data.redirectUrl).searchParams.get("ref")!;
    r = await guest.req("/api/payments/card/simulate", { body: { reference: ref2, approve: true, t: token } });
    assert(r.data.status === "SUCCESS", `approve ${JSON.stringify(r.data)}`);
    const o = await prisma.order.findUniqueOrThrow({ where: { orderNumber } });
    assert(o.paymentStatus === "PAID", o.paymentStatus);
  });
  await test("payment endpoints reject wrong access token", async () => {
    const r = await new Client().req(`/api/payments/status?order=${mpesaOrder}&t=nope`);
    assert(r.status === 404, `status ${r.status}`);
  });

  console.log("\nAI assistant");
  await test("chat answers from catalogue", async () => {
    const r = await guest.req("/api/chat", { body: { messages: [{ role: "user", content: "Where can I find PVC pipes?" }] } });
    assert(r.status === 200, `status ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
    assert(typeof r.data.reply === "string" && r.data.reply.length > 0, "empty reply");
    const ids = (r.data.products ?? []).map((p: any) => p.id);
    if (ids.length) {
      const real = await prisma.product.count({ where: { id: { in: ids } } });
      assert(real === ids.length, "assistant returned unknown products");
    }
    console.log(`      mode=${r.data.mode}, ${ids.length} product cards`);
  });
  await test("chat order tracking intent", async () => {
    const r = await guest.req("/api/chat", { body: { messages: [{ role: "user", content: `Track order ${codOrder} phone 0712345678` }] } });
    assert(r.status === 200 && r.data.reply.length > 0, `status ${r.status}`);
  });

  console.log("\nAdmin");
  await test("customer cannot use admin API", async () => {
    const r = await user.req("/api/admin/settings", { method: "PATCH", body: { codEnabled: "true" } });
    assert(r.status === 403 || r.status === 401, `status ${r.status}`);
  });
  await test("admin login", async () => {
    const r = await admin.req("/api/auth/login", { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
    assert(r.status === 200 && r.data.user.role === "ADMIN", `status ${r.status}`);
  });
  for (const p of ["/admin", "/admin/orders", "/admin/products", "/admin/products/new", "/admin/categories", "/admin/inventory", "/admin/customers", "/admin/analytics", "/admin/ai", "/admin/messages", "/admin/settings"]) {
    await test(`GET ${p} → 200`, async () => {
      const r = await admin.req(p);
      assert(r.status === 200, `status ${r.status}`);
    });
  }
  let newProductId = "";
  await test("create + edit product (searchable immediately)", async () => {
    const cat = await prisma.category.findFirstOrThrow({ where: { slug: "hand-tools" } });
    const sku = `E2E-${Date.now()}`;
    const body = { name: "E2E Zebrawood Spirit Level", sku, categoryId: cat.id, description: "Test product created by the e2e suite.", price: 1500, stock: 7, images: [] };
    let r = await admin.req("/api/admin/products", { body });
    assert(r.status === 201, `create ${r.status} ${JSON.stringify(r.data)}`);
    newProductId = r.data.id;
    r = await admin.req(`/api/admin/products/${newProductId}`, { method: "PATCH", body: { ...body, price: 1400, discountPrice: 1200 } });
    assert(r.status === 200, `edit ${r.status} ${JSON.stringify(r.data)}`);
    r = await guest.req("/api/search?q=zebrawood&log=0");
    assert(r.data.products[0]?.id === newProductId && r.data.products[0].effectivePrice === 1200, "not searchable / price wrong");
  });
  await test("inventory restock + cannot go negative", async () => {
    let r = await admin.req("/api/admin/inventory", { body: { productId: newProductId, change: 5, type: "RESTOCK" } });
    assert(r.status === 200 && r.data.stock === 12, JSON.stringify(r.data));
    r = await admin.req("/api/admin/inventory", { body: { productId: newProductId, change: -50, type: "ADJUSTMENT" } });
    assert(r.status === 400, `status ${r.status}`);
  });
  await test("order status update + cancel restores stock", async () => {
    const o = await prisma.order.findUniqueOrThrow({ where: { orderNumber: codOrder } });
    const s0 = await stockOf(inStock.id);
    let r = await admin.req(`/api/admin/orders/${o.id}`, { method: "PATCH", body: { status: "PROCESSING", deliveryFee: 300, note: "Fee agreed by phone" } });
    assert(r.status === 200, `confirm ${r.status} ${JSON.stringify(r.data)}`);
    const o2 = await prisma.order.findUniqueOrThrow({ where: { id: o.id } });
    assert(o2.total === o2.subtotal + 300, "delivery fee not applied");
    r = await admin.req(`/api/admin/orders/${o.id}`, { method: "PATCH", body: { status: "CANCELLED", note: "e2e" } });
    assert(r.status === 200, `cancel ${r.status}`);
    assert((await stockOf(inStock.id)) === s0 + 3, "stock not restored");
    r = await admin.req(`/api/admin/orders/${o.id}`, { method: "PATCH", body: { status: "CANCELLED" } });
    assert((await stockOf(inStock.id)) === s0 + 3, "stock restored twice");
    const t = await guest.req("/api/orders/track", { body: { orderNumber: codOrder, phone } });
    assert(t.data.status === "CANCELLED", t.data.status);
  });
  await test("category create/edit/delete", async () => {
    let r = await admin.req("/api/admin/categories", { body: { name: `E2E Cat ${Date.now()}`, keywords: "zz-test" } });
    assert(r.status === 201, `create ${r.status} ${JSON.stringify(r.data)}`);
    const id = r.data.id;
    r = await admin.req(`/api/admin/categories/${id}`, { method: "PATCH", body: { name: r.data.name, keywords: "zz-test, other" } });
    assert(r.status === 200, `edit ${r.status}`);
    r = await admin.req(`/api/admin/categories/${id}`, { method: "DELETE" });
    assert(r.status === 200, `delete ${r.status}`);
  });
  await test("settings validation + toggle guest checkout", async () => {
    let r = await admin.req("/api/admin/settings", { method: "PATCH", body: { codEnabled: "false", mpesaEnabled: "false", cardEnabled: "false" } });
    assert(r.status === 400, "allowed disabling all payment methods");
    r = await admin.req("/api/admin/settings", { method: "PATCH", body: { allowGuestCheckout: "false" } });
    assert(r.status === 200, `status ${r.status}`);
    await guest.req("/api/cart", { body: { productId: inStock.id, quantity: 1 } });
    const c = await guest.req("/api/checkout", { body: { customerName: "Guest", phone, email, fulfilment: "PICKUP", deliveryLocation: "", deliveryAddress: "", paymentMethod: "COD" } });
    await admin.req("/api/admin/settings", { method: "PATCH", body: { allowGuestCheckout: "true" } });
    assert(c.status === 401, `guest checkout allowed while disabled (${c.status})`);
  });
  await test("contact + newsletter", async () => {
    let r = await guest.req("/api/contact", { body: { name: "E2E", email, message: "Hello from the e2e suite" } });
    assert(r.status === 200 || r.status === 201, `contact ${r.status}`);
    r = await guest.req("/api/newsletter", { body: { email } });
    assert(r.status === 200 || r.status === 201, `newsletter ${r.status}`);
  });
  await test("archive product with order history / delete without", async () => {
    const r = await admin.req(`/api/admin/products/${newProductId}`, { method: "DELETE" });
    assert(r.status === 200 && r.data.archived === false, JSON.stringify(r.data));
  });
  await test("cross-origin POST blocked", async () => {
    const res = await fetch(BASE + "/api/cart", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: JSON.stringify({ productId: inStock.id, quantity: 1 }) });
    assert(res.status === 403, `status ${res.status}`);
  });

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log(failures.map((f) => `  - ${f}`).join("\n"));
    process.exitCode = 1;
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());

# BRIEVEWAYS HARDWARE — e-commerce store

A full-stack online store for a hardware shop in Joska, Nairobi. It covers the shop with smart search, cart, checkout (M-PESA STK Push, card and cash on delivery), customer accounts, order tracking, an admin dashboard, and the **Brieveways AI Assistant** chat.

Built with Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Prisma and Zod. Local development uses SQLite. Use PostgreSQL in production.

> **Before going live, read [Going live checklist](#going-live-checklist).** The store ships with demo inventory, sandbox payments and placeholder contact details on purpose.

---

## Screenshots

> The store runs on demo inventory. The admin dashboard screenshots use temporary sample orders so the charts have data to show.

### Storefront

| Home | Smart search ("plumbing under 5k") |
|---|---|
| ![Home page](docs/screenshots/home.png) | ![Smart search results](docs/screenshots/smart-search.png) |
| **Product page** | **AI shopping assistant** |
| ![Product page](docs/screenshots/product.png) | ![Brieveways AI Assistant](docs/screenshots/ai-assistant.png) |
| **Categories** | **Cart** |
| ![Categories](docs/screenshots/categories.png) | ![Cart](docs/screenshots/cart.png) |
| **Checkout** | **Mobile** |
| ![Checkout](docs/screenshots/checkout.png) | <img src="docs/screenshots/mobile-home.png" alt="Mobile home page" width="260"> |

Full-length home page: [docs/screenshots/home-full.png](docs/screenshots/home-full.png)

### Admin dashboard

| Overview | Sales analytics |
|---|---|
| ![Admin overview](docs/screenshots/admin-overview.png) | ![Sales analytics](docs/screenshots/admin-analytics.png) |
| **Orders** | **Products** |
| ![Orders](docs/screenshots/admin-orders.png) | ![Products](docs/screenshots/admin-products.png) |
| **Inventory** | **AI assistant settings** |
| ![Inventory](docs/screenshots/admin-inventory.png) | ![AI assistant settings](docs/screenshots/admin-ai-assistant.png) |
| **Store settings** | |
| ![Settings](docs/screenshots/admin-settings.png) | |

---

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET (see below)
npx prisma migrate deploy     # create the database
npm run db:seed               # categories, 79 demo products, images, admin user
npm run dev                   # http://localhost:3000
```

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Admin dashboard:** http://localhost:3000/admin/login. Before seeding, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters) in `.env`; the seed creates that administrator if they don't already exist. There are no built-in default credentials.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | TypeScript type check |
| `npm run db:migrate` | Create a new migration after editing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed categories, demo products and admin |
| `npm run db:reset` | **Deletes all data**, re-migrates and re-seeds (development only) |
| `npm run images` | Regenerate the product/category illustrations |
| `npm run test:e2e` | End-to-end test against a running server (see [Testing](#testing)) |

---

## Environment variables

All secrets are read **on the server only**. Nothing secret uses the `NEXT_PUBLIC_` prefix, so none of it reaches the browser. See `.env.example` for the full annotated list.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | `file:./dev.db` (SQLite) or a PostgreSQL URL |
| `NEXT_PUBLIC_SITE_URL` | yes | Public URL, used for payment callbacks, sitemap, emails and OG tags |
| `AUTH_SECRET` | yes | ≥32 random chars; signs sessions and order-access links |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seed | Initial administrator (no defaults; password 10+ characters) |
| `ANTHROPIC_API_KEY`, `AI_MODEL` | no | AI assistant ([details](#ai-assistant)) |
| `PAYMENT_MODE` | yes | `demo` (sandbox) or `live` |
| `MPESA_*` | live M-PESA | Daraja credentials and callback secret |
| `PAYSTACK_SECRET_KEY` | live card | Paystack secret key |
| `CLOUDINARY_*` | no | Product image uploads; otherwise saved to `public/uploads` |
| `SMTP_*`, `MAIL_FROM` | no | Email; otherwise emails are written to the server log |

---

## Payments

### Sandbox / demo mode (default)

When `PAYMENT_MODE` is not `live`, or a provider's credentials are missing, that payment method runs in **sandbox mode**:

- The checkout and payment pages show a clear **SANDBOX — no real money** banner.
- The M-PESA panel offers *Simulate success / cancelled / insufficient funds*. The simulated result goes through the same callback-processing code as a real Daraja callback.
- The card sandbox page collects **no card details**. It only offers Approve or Decline.
- Every sandbox payment is stored with `isDemo = true`, labelled **SANDBOX** in the admin, and **excluded from revenue** in analytics.
- The simulation endpoints refuse to run once live mode is configured for that method.

### M-PESA (Daraja STK Push)

1. Create an app at https://developer.safaricom.co.ke and enable *Lipa Na M-PESA Online*.
2. Set `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` and `MPESA_TRANSACTION_TYPE` (`CustomerPayBillOnline` for a Paybill, `CustomerBuyGoodsOnline` for a Till). Use `MPESA_ENV=sandbox` for Safaricom's test environment and `production` once Safaricom approves you to go live.
3. Set a long random `MPESA_CALLBACK_SECRET`. The callback URL sent to Safaricom is
   `NEXT_PUBLIC_SITE_URL/api/payments/mpesa/callback/<MPESA_CALLBACK_SECRET>`. It must be public HTTPS, so for local testing use a tunnel (e.g. ngrok) and set `NEXT_PUBLIC_SITE_URL` to it.
4. Set `PAYMENT_MODE=live`.

Callbacks are never trusted alone. The amount must match the order, and the result is re-verified with Daraja's STK Query API before an order is marked paid. The payment page also polls the query API, so a lost callback doesn't leave an order stuck. Admins can press **Verify payment with gateway** on an order.

### Card (Paystack)

1. Create a Paystack account (supports KES), and copy the **secret** key into `PAYSTACK_SECRET_KEY`.
2. In the Paystack dashboard, set the webhook URL to `NEXT_PUBLIC_SITE_URL/api/payments/card/webhook`. Webhooks are verified with HMAC-SHA512, and every transaction is re-verified with Paystack's API.
3. Set `PAYMENT_MODE=live`.

### Cash on delivery

Orders are created as *Pending / Unpaid*. Staff mark them paid in **Admin → Orders → (order) → Payment** when cash is received.

Each payment method can be switched on or off in **Admin → Settings**. Guest checkout can be switched on or off there too.

---

## AI assistant

The floating **Brieveways AI Assistant** appears on every store page. It answers **only from the live database**, through tools (product search, product details, comparison, categories, store info, order status). It can't invent products, prices, stock, discounts, specifications or delivery terms. Product cards in the chat come from the database, and their Add to Cart buttons use the normal cart API.

- **Set up:** set `ANTHROPIC_API_KEY` in `.env` (create a key at https://console.anthropic.com). The app switches to AI mode only when this variable is set, so a deployed server needs it. Optionally set `AI_MODEL`; the default is `claude-opus-5-5`.
- **No key / API error:** the chat keeps working in **smart-search mode**, a database-only responder built on the same search engine as the site. Ordinary site search never depends on the AI.
- **Implementation:** the Anthropic Messages API with a self-hosted tool loop (`src/lib/ai/`), with a cached system prompt and server-side refusal fallbacks enabled for supported models.
- **Admin → AI assistant:** connection status (the key is never shown), on/off switch, welcome message, suggested questions, usage stats, recent queries, searches with no results, and frequently requested products.

Smart search (`src/lib/search/`) handles typos ("cemnt", "drils"), Kenyan/trade synonyms ("mabati", "kango", "iron sheets"), price phrases ("under 5k", "between 1,000 and 3,000"), "cheapest", "in stock", and category detection. Category routing words can be edited per category in **Admin → Categories**.

---

## Images

No product photography was supplied, so the seed generates **labelled SVG illustrations** for each product (3 views) and category (`scripts/art.ts`). Replace them with real photos in **Admin → Products → Edit**. Uploads go to Cloudinary if configured, otherwise to `public/uploads` (validated by file signature, 5 MB max). For production on a serverless host, use Cloudinary, because the local filesystem is not persistent there.

---

## Moving to PostgreSQL

1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` to your Postgres URL.
3. Delete `prisma/migrations`, then run `npx prisma migrate dev --name init` to create a Postgres baseline. Commit it.
4. In production, run `npm run db:deploy && npm run db:seed`.

The schema uses only portable types: money is stored as integer KES, and specs are stored as JSON strings.

---

## Deployment

Any Node.js 20 host works (Vercel, Railway, Render, a VPS).

```bash
npm ci
npm run db:deploy
npm run db:seed        # first deploy only
npm run build
npm start
```

- Set every variable from `.env.example` in the host's environment, with `NEXT_PUBLIC_SITE_URL` set to the real HTTPS domain.
- **Rate limiting** is in-memory per server instance. If you run several instances, swap `src/lib/rate-limit.ts` for a shared store such as Redis/Upstash.
- Security headers, CSRF origin checks, httpOnly + SameSite session cookies, bcrypt (cost 12) password hashing, Zod validation of all input, and server-side price/stock checks are built in. Session revocation happens on password change and logout.

---

## Testing

Start the app, then run the end-to-end suite:

```bash
npm run build && npm start          # in one terminal
npm run test:e2e                    # in another (BASE_URL defaults to http://localhost:3000)
```

The suite has 75 checks:

- storefront pages, SEO tags and 404s
- smart search quality, including typos, synonyms and price limits
- cart stock limits
- guest COD checkout, stock reservation and order tracking
- registration, login and logout, password reset, profile and addresses
- M-PESA sandbox (failed, then successful, then double-payment blocked)
- card sandbox (decline, then approve)
- the AI assistant
- every admin page
- product create and edit, inventory limits, order status changes, cancel restoring stock exactly once, categories, settings validation, the guest-checkout toggle
- CSRF blocking

The suite writes test records (a customer, orders, messages). Run `npm run db:reset` afterwards for a clean demo database.

---

## Going live checklist

- [ ] **Contact details:** in Admin → Settings, replace the `[Add phone number]` / `[Add email address]` placeholders and set opening hours, the WhatsApp number, social links and the exact map location. No address or coordinates are invented.
- [ ] **Delivery information:** confirm the delivery text in Settings. The assistant quotes it word for word.
- [ ] **Demo inventory:** seeded products are flagged *Demo* and their prices are illustrative. Edit or replace them with real stock, prices and photos, and untick "Demo data (price not yet confirmed)".
- [ ] **Legal pages:** have the Privacy, Terms and Returns templates reviewed and completed.
- [ ] **Accounts:** change the admin password and set a strong `AUTH_SECRET`.
- [ ] **Payments:** configure Daraja and/or Paystack, set `PAYMENT_MODE=live`, and make a small real test payment.
- [ ] **Email:** configure SMTP so password-reset and order emails are delivered.
- [ ] **Infrastructure:** switch to PostgreSQL, and configure Cloudinary for uploads.
- [ ] **About page and testimonials:** About-page claims are deliberately generic. Testimonials appear only once genuine customer reviews exist.

## Project structure

```
prisma/            schema, migrations, demo catalogue + seed
scripts/           illustration generator, e2e test
src/app/(store)/   storefront pages
src/app/admin/     admin dashboard
src/app/api/       route handlers (auth, cart, checkout, payments, admin, chat, search)
src/components/    UI (shop, checkout, account, chat, admin)
src/lib/           auth, cart, orders, payments, search engine, AI assistant, settings
```

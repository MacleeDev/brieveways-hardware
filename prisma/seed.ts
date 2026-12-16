import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATEGORIES, PRODUCTS } from "./catalog";
import { generateImages } from "../scripts/generate-images";
import { slugify } from "../src/lib/format";

const prisma = new PrismaClient();

async function main() {
  generateImages();

  for (const c of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, icon: c.icon, sortOrder: c.sortOrder },
      create: { slug: c.slug, name: c.name, description: c.description, icon: c.icon, sortOrder: c.sortOrder, keywords: c.keywords },
    });
  }
  const cats = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.slug, c.id]));

  let created = 0;
  // Stagger createdAt so "newest arrivals" sorting is meaningful.
  const now = Date.now();
  for (const [i, p] of PRODUCTS.entries()) {
    const slug = slugify(p.name);
    const exists = await prisma.product.findUnique({ where: { slug } });
    if (exists) continue;
    const prefix = p.cat.split("-").map((w) => w[0]).join("").toUpperCase().slice(0, 3);
    const sku = `BW-${prefix}-${String(i + 1).padStart(4, "0")}`;
    const product = await prisma.product.create({
      data: {
        name: p.name,
        slug,
        sku,
        categoryId: cats[p.cat],
        description: p.description,
        shortDescription: p.short,
        price: p.price,
        discountPrice: p.discount ?? null,
        stock: p.stock,
        lowStockThreshold: p.low ?? 10,
        unit: p.unit,
        specs: JSON.stringify(p.specs),
        tags: p.tags ?? "",
        art: p.art,
        isFeatured: !!p.featured,
        isDemo: true,
        createdAt: new Date(now - (PRODUCTS.length - i) * 36e5 * 7),
        images: {
          create: [1, 2, 3].map((n) => ({
            url: `/images/products/${slug}-${n}.svg`,
            alt: `${p.name}${n === 3 ? " – specifications" : n === 2 ? " – alternate view" : ""}`,
            sortOrder: n,
          })),
        },
      },
    });
    await prisma.inventoryTransaction.create({
      data: { productId: product.id, change: p.stock, type: "INITIAL", reason: "Demo inventory seed", balanceAfter: p.stock },
    });
    created++;
  }

  // No built-in default credentials: the administrator is created only from values you set in .env.
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) {
    console.warn("Skipped creating the administrator: set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env, then run `npm run db:seed` again.");
  } else if (!(await prisma.user.findUnique({ where: { email } }))) {
    await prisma.user.create({
      data: {
        email,
        name: "Store Administrator",
        role: "ADMIN",
        passwordHash: await bcrypt.hash(password, 12),
        admin: { create: {} },
      },
    });
    console.log(`Created administrator ${email}`);
  }
  console.log(`Seeded ${CATEGORIES.length} categories, ${created} new demo products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

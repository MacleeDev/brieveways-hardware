// Generates demo SVG imagery for every catalogue product & category into /public/images.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, PRODUCTS } from "../prisma/catalog";
import { categoryImage, productImage, productImageAlt, productSpecImage } from "./art";
import { slugify } from "../src/lib/format";

export function generateImages(root = process.cwd()) {
  const pDir = path.join(root, "public", "images", "products");
  const cDir = path.join(root, "public", "images", "categories");
  mkdirSync(pDir, { recursive: true });
  mkdirSync(cDir, { recursive: true });
  for (const p of PRODUCTS) {
    const slug = slugify(p.name);
    writeFileSync(path.join(pDir, `${slug}-1.svg`), productImage(p.art));
    writeFileSync(path.join(pDir, `${slug}-2.svg`), productImageAlt(p.art));
    writeFileSync(path.join(pDir, `${slug}-3.svg`), productSpecImage(p.name, p.specs, p.art));
  }
  for (const c of CATEGORIES) writeFileSync(path.join(cDir, `${c.slug}.svg`), categoryImage(c.icon));
  return { products: PRODUCTS.length, categories: CATEGORIES.length };
}

if (process.argv[1]?.includes("generate-images")) {
  const r = generateImages();
  console.log(`Generated images for ${r.products} products and ${r.categories} categories.`);
}

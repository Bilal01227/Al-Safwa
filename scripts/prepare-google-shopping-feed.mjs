import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const site = "https://alsafwaoman.com";
const supabaseUrl = String(process.env.VITE_SUPABASE_URL || "").trim().replace(/\/$/, "");
const apiKey = String(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) || !apiKey) {
  throw new Error("Google Shopping feed generation requires the production Supabase URL and publishable key.");
}

async function fetchRows(table, select) {
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const url = new URL(supabaseUrl + "/rest/v1/" + table);
    url.searchParams.set("select", select);
    url.searchParams.set("limit", String(pageSize));
    url.searchParams.set("offset", String(offset));
    const response = await fetch(url, {
      headers: { apikey: apiKey, Authorization: "Bearer " + apiKey, Accept: "application/json" },
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error("Supabase " + table + " query failed (" + response.status + "): " + detail.slice(0, 500));
    }
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error("Unexpected Supabase response for " + table);
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

function xml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function cleanText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function publicProductImage(storagePath) {
  if (!storagePath) return "";
  if (/^https:\/\//i.test(storagePath)) return storagePath;
  if (/^http:\/\//i.test(storagePath)) return "";
  const encoded = String(storagePath).split("/").map(encodeURIComponent).join("/");
  return supabaseUrl + "/storage/v1/object/public/product-images/" + encoded;
}

const [products, brands, categories, images] = await Promise.all([
  fetchRows("products", "id,name,slug,brand_id,category_id,subcategory_id,model_number,sku,short_description,full_description,price,currency,price_type,availability_status,verified,active"),
  fetchRows("brands", "id,name"),
  fetchRows("categories", "id,name,parent_id"),
  fetchRows("product_images", "product_id,storage_path,is_primary,sort_order"),
]);
const brandById = new Map(brands.map((x) => [x.id, x]));
const categoryById = new Map(categories.map((x) => [x.id, x]));
const imagesByProduct = new Map();
for (const image of images) {
  const current = imagesByProduct.get(image.product_id) || [];
  current.push(image);
  imagesByProduct.set(image.product_id, current);
}

const eligible = [];
const exclusions = { inactive: 0, unverified: 0, no_fixed_price: 0, invalid_price: 0, not_in_stock: 0, missing_brand: 0, missing_image: 0, missing_title_or_slug: 0 };
for (const p of products) {
  if (!p.active) { exclusions.inactive++; continue; }
  if (!p.verified) { exclusions.unverified++; continue; }
  if (p.price_type !== "fixed") { exclusions.no_fixed_price++; continue; }
  const price = Number(p.price);
  if (!Number.isFinite(price) || price <= 0 || String(p.currency || "").toUpperCase() !== "OMR") { exclusions.invalid_price++; continue; }
  if (!/^in[ _-]?stock$/i.test(String(p.availability_status || "").trim())) { exclusions.not_in_stock++; continue; }
  const brand = brandById.get(p.brand_id);
  if (!brand?.name) { exclusions.missing_brand++; continue; }
  const productImage = (imagesByProduct.get(p.id) || [])
    .sort((a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || Number(a.sort_order || 0) - Number(b.sort_order || 0))
    .map((x) => publicProductImage(x.storage_path)).find(Boolean);
  if (!productImage) { exclusions.missing_image++; continue; }
  if (!p.name || !p.slug) { exclusions.missing_title_or_slug++; continue; }
  const category = categoryById.get(p.category_id);
  const subcategory = categoryById.get(p.subcategory_id);
  const description = cleanText(p.full_description || p.short_description || p.name).slice(0, 5000);
  eligible.push({
    id: String(p.sku || p.slug),
    title: cleanText(p.name).slice(0, 150),
    description,
    link: site + "/products/" + encodeURIComponent(p.slug) + "/",
    image: productImage,
    price: price.toFixed(3) + " OMR",
    brand: brand.name,
    mpn: cleanText(p.model_number || ""),
    productType: [category?.name, subcategory?.name].filter(Boolean).join(" > "),
  });
}
eligible.sort((a, b) => a.id.localeCompare(b.id));
const items = eligible.map((p) => `  <item>
    <g:id>${xml(p.id)}</g:id>
    <g:title>${xml(p.title)}</g:title>
    <g:description>${xml(p.description)}</g:description>
    <g:link>${xml(p.link)}</g:link>
    <g:image_link>${xml(p.image)}</g:image_link>
    <g:availability>in_stock</g:availability>
    <g:price>${xml(p.price)}</g:price>
    <g:brand>${xml(p.brand)}</g:brand>
    ${p.mpn && p.mpn !== "—" ? "<g:mpn>" + xml(p.mpn) + "</g:mpn>" : ""}
    ${p.productType ? "<g:product_type>" + xml(p.productType) + "</g:product_type>" : ""}
  </item>`).join("\n");
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>Al Safwa Trading Oman - Google Shopping</title>
  <link>${site}/</link>
  <description>Verified, priced and available products from Al Safwa Trading in Oman.</description>
${items}
</channel>
</rss>
`;
const output = path.resolve("dist/feeds/google-shopping.xml");
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, feed, "utf8");
const report = {
  generatedAt: new Date().toISOString(),
  source: "Supabase active products",
  totalActiveProducts: products.filter((p) => p.active).length,
  includedProducts: eligible.length,
  excluded: exclusions,
  feedUrl: site + "/feeds/google-shopping.xml",
};
await writeFile(path.resolve("dist/feeds/google-shopping-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
console.log("Google Shopping feed generated:", JSON.stringify(report));
if (eligible.length === 0) console.warn("No products currently meet the strict Google feed requirements. The feed is valid but empty; verify prices, stock, images, brands and product verification in Admin.");

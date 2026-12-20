import { readFile, stat, readdir } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const rootDocument = await readFile(path.join(dist, "index.html"), "utf8");
const sitemapIndex = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const requiredSitemaps = [
  "sitemap-products-en.xml",
  "sitemap-pages.xml",
];
const allowedSitemaps = new Set([...requiredSitemaps, "sitemap-products-ar.xml"]);

if (!/<sitemapindex\b/i.test(sitemapIndex)) {
  throw new Error("sitemap.xml must be a sitemap index.");
}
const sitemapFiles = Array.from(
  sitemapIndex.matchAll(/<loc>https:\/\/alsafwaoman\.com\/([^<]+)<\/loc>/g),
  (match) => match[1],
);
for (const filename of requiredSitemaps) {
  if (!sitemapFiles.includes(filename)) throw new Error("Sitemap index is missing " + filename);
}
for (const filename of sitemapFiles) {
  if (!allowedSitemaps.has(filename)) throw new Error("Sitemap index contains an unexpected file: " + filename);
  await stat(path.join(dist, filename));
}

const queryGuard = [
  'id="parameterized-url-robots-guard"',
  "new URLSearchParams(window.location.search)",
  "noindex, follow",
  "window.location.origin + window.location.pathname + window.location.search",
  'link[rel="canonical"]',
  'link[rel="alternate"][hreflang]',
];
for (const required of queryGuard) {
  if (!rootDocument.includes(required)) throw new Error("Query robots/canonical guard is incomplete: " + required);
}
for (const route of [
  "products/index.html",
  "ar/products/index.html",
  "request-quote/index.html",
  "ar/request-quote/index.html",
]) {
  const html = await readFile(path.join(dist, route), "utf8");
  if (!html.includes('id="parameterized-url-robots-guard"')) {
    throw new Error("Parameterized URL robots guard missing from " + route);
  }
}

const robotsTxt = await readFile(path.join(dist, "robots.txt"), "utf8");
for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot"]) {
  if (!robotsTxt.includes("User-agent: " + bot)) throw new Error("robots.txt is missing " + bot);
}
for (const rule of ["Disallow: /admin/", "Disallow: /api/"]) {
  if (!robotsTxt.includes(rule)) throw new Error("robots.txt is missing " + rule);
}
if (robotsTxt.includes("Disallow: /*?*")) {
  throw new Error("robots.txt must not block query URLs whose noindex directives need to be crawled.");
}

const sitemapByFile = new Map();
const allUrls = [];
for (const filename of sitemapFiles) {
  const xml = await readFile(path.join(dist, filename), "utf8");
  if (!/<urlset\b/i.test(xml)) throw new Error(filename + " is not a URL set.");
  const urls = Array.from(xml.matchAll(/<loc>(https:\/\/alsafwaoman\.com[^<]*)<\/loc>/g), (match) => match[1]);
  if (!urls.length) throw new Error("Sitemap index must not reference an empty URL set: " + filename);
  sitemapByFile.set(filename, urls);
  allUrls.push(...urls);
}
const uniqueUrls = new Set(allUrls);
if (!allUrls.length) throw new Error("Sitemaps are empty.");
if (uniqueUrls.size !== allUrls.length) throw new Error("Sitemap files contain duplicate URLs.");

const readRoute = async (pathname) => {
  const route = pathname === "/" ? "" : pathname.replace(/^\/+|\/+$/g, "");
  const filename = path.join(dist, route, "index.html");
  await stat(filename);
  return readFile(filename, "utf8");
};
const canonicalOf = (html) => Array.from(
  html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?\s*>/gi),
  (match) => match[1],
);
const isNoindex = (html) => /<meta\s+name="robots"\s+content="noindex,\s*follow"/i.test(html);
const isIndexFollow = (html) => /<meta\s+name="robots"\s+content="index,\s*follow/i.test(html);
const routeInSitemap = (url) => uniqueUrls.has(url);

for (const url of allUrls) {
  const parsed = new URL(url);
  if (parsed.origin !== origin || parsed.search || parsed.hash) throw new Error("Non-canonical URL in sitemap: " + url);
  if (parsed.pathname !== "/" && !parsed.pathname.endsWith("/")) throw new Error("Sitemap URL is missing trailing slash: " + url);
  const html = await readRoute(parsed.pathname);
  const canonicals = canonicalOf(html);
  if (canonicals.length !== 1 || canonicals[0] !== url) {
    throw new Error("Canonical mismatch or duplicate canonical: " + url + " -> " + canonicals.join(", "));
  }
  if (!/<title>[^<]+<\/title>/i.test(html)) throw new Error("Missing title: " + url);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) throw new Error("Missing description: " + url);
  if (isNoindex(html) || !isIndexFollow(html)) throw new Error("Indexable sitemap URL must have index, follow: " + url);
  const marker = html.match(/<meta name="al-safwa-indexability" content="(indexable|noindex)" data-route="([^"]+)" \/>/);
  if (!marker || marker[1] !== "indexable" || marker[2] !== parsed.pathname) {
    throw new Error("Sitemap route is missing its matching static indexability marker: " + url);
  }
  for (const anchor of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)"/gi)) {
    const target = new URL(anchor[1], origin);
    if (target.pathname !== "/" && !target.pathname.endsWith("/")) {
      throw new Error("Internal anchor points to a non-trailing-slash URL: " + url + " -> " + anchor[1]);
    }
  }
  for (const lang of ["en", "x-default"]) {
    if (!new RegExp('rel="alternate" hreflang="' + lang + '"').test(html)) {
      throw new Error("Missing " + lang + " hreflang link: " + url);
    }
  }
  if (parsed.pathname.startsWith("/ar/") &&
      !/<html\b(?=[^>]*\blang="ar-OM")(?=[^>]*\bdir="rtl")[^>]*>/i.test(html)) {
    throw new Error("Arabic route missing Arabic language and RTL attributes: " + url);
  }
  const parts = parsed.pathname.split("/").filter(Boolean);
  const isProduct = parts.length === 2 && parts[0] === "products";
  const isArabicProduct = parts.length === 3 && parts[0] === "ar" && parts[1] === "products";
  if (isProduct || isArabicProduct) {
    if (!html.includes('id="static-product-content"')) throw new Error("Product HTML is not pre-rendered: " + url);
    if (!html.includes('"@type":"Product"') || !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Product or BreadcrumbList schema is missing: " + url);
    }
    if (!html.includes('class="quick-technical-summary"')) {
      throw new Error("Product quick technical summary is missing: " + url);
    }
    if (html.includes("Source product handle") || html.includes("Manufacturer / catalogue vendor")) {
      throw new Error("Internal catalogue provenance leaked into HTML: " + url);
    }
    if (html.includes("Real product photo not assigned yet") || html.includes("Image unavailable")) {
      throw new Error("Image placeholder text leaked into HTML: " + url);
    }
    if (html.includes('"@type":"FAQPage"') !== html.includes('class="product-faq"')) {
      throw new Error("Product FAQ markup and FAQPage schema do not match: " + url);
    }
    if (html.includes("How can I confirm this model is suitable for my requirement?")) {
      throw new Error("Repeated generic fallback FAQ must not be copied across product pages: " + url);
    }
  }

  const collection = parsed.pathname.match(/^\/(ar\/)?(brands|categories)\/([A-Za-z0-9-]+)\/$/);
  if (collection) {
    if (!html.includes('id="static-route-content"') ||
        !html.includes('"@type":"CollectionPage"') ||
        !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Brand/category static body or schema is missing: " + url);
    }
    if (html.includes('"@type":"FAQPage"') !== html.includes('class="product-faq"')) {
      throw new Error("Collection FAQ markup and FAQPage schema do not match: " + url);
    }
  }
}

const productEnUrls = sitemapByFile.get("sitemap-products-en.xml");
const productArUrls = sitemapByFile.get("sitemap-products-ar.xml") || [];
if (!productEnUrls.length) throw new Error("English product sitemap is empty.");
const productArSet = new Set(productArUrls);
const productSlugs = productEnUrls.map((url) => new URL(url).pathname.split("/").filter(Boolean).at(-1));

for (const slug of productSlugs) {
  const enUrl = origin + "/products/" + slug + "/";
  const arUrl = origin + "/ar/products/" + slug + "/";
  const enHtml = await readRoute("/products/" + slug + "/");
  const arHtml = await readRoute("/ar/products/" + slug + "/");
  if (canonicalOf(enHtml).length !== 1 || canonicalOf(enHtml)[0] !== enUrl || !isIndexFollow(enHtml)) {
    throw new Error("English product must be index, follow with a self-canonical: " + slug);
  }
  if (canonicalOf(arHtml).length !== 1 || canonicalOf(arHtml)[0] !== arUrl) {
    throw new Error("Arabic product must have a self-referencing canonical: " + slug);
  }
  const arIsNoindex = isNoindex(arHtml);
  if (arIsNoindex) {
    if (productArSet.has(arUrl)) throw new Error("Untranslated Arabic product must not appear in sitemap: " + slug);
    if (/hreflang="ar"[^>]*href="[^"]*\/ar\/products\//.test(enHtml)) {
      throw new Error("English product hreflang points to an untranslated noindex Arabic page: " + slug);
    }
  } else {
    if (!productArSet.has(arUrl) || !isIndexFollow(arHtml)) {
      throw new Error("Translated Arabic product must be index, follow and included in its sitemap: " + slug);
    }
    const enId = enHtml.match(/"@id":"([^"]+#product)"/)?.[1];
    const arId = arHtml.match(/"@id":"([^"]+#product)"/)?.[1];
    if (!enId || enId !== arId || enId !== enUrl + "#product") {
      throw new Error("EN/AR product pages do not share the same product entity id: " + slug);
    }
    const enHeading = enHtml.match(/<main id="static-product-content"[^>]*>[\s\S]*?<h1>([^<]+)<\/h1>/)?.[1] || "";
    const arHeading = arHtml.match(/<main id="static-product-content"[^>]*>[\s\S]*?<h1>([^<]+)<\/h1>/)?.[1] || "";
    if (!enHeading || !arHeading || enHeading === arHeading || !/[\u0600-\u06FF]/.test(arHeading)) {
      throw new Error("Translated Arabic product heading is missing or not distinct: " + slug);
    }
  }
}

// Audit every generated product route, including deliberately noindexed
// catalogue records. Each product must have a self-canonical, and sitemap
// membership must agree with the rendered robots directive.
async function auditProductDirectory(relativeDirectory, prefix) {
  const directory = path.join(dist, relativeDirectory);
  const entries = await readdir(directory, { withFileTypes: true });
  const slugs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const slug of slugs) {
    const pathname = prefix + "/products/" + slug + "/";
    const url = origin + pathname;
    const html = await readRoute(pathname);
    const canonicals = canonicalOf(html);
    if (canonicals.length !== 1 || canonicals[0] !== url) {
      throw new Error("Product route must keep exactly one self-canonical: " + url);
    }
    if (!html.includes('id="static-product-content"') ||
        !html.includes('"@type":"Product"') ||
        !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Product route is missing its static content or schema: " + url);
    }
    for (const boilerplate of [
      "Product listing for equipment supply in Oman",
      "Product specifications should be confirmed against the exact manufacturer model",
      "Contact us in Oman for product details and a quotation",
      "This listing uses the model identification",
    ]) {
      if (html.includes(boilerplate)) {
        throw new Error("Imported catalogue boilerplate is still visible on a product page: " + url);
      }
    }
    const marker = html.match(/<meta name="al-safwa-indexability" content="(indexable|noindex)" data-route="([^"]+)" \/>/);
    const noindex = isNoindex(html);
    if (!marker || marker[2] !== pathname || marker[1] !== (noindex ? "noindex" : "indexable")) {
      throw new Error("Product route static indexability marker does not match its robots directive: " + url);
    }
    if (noindex) {
      if (routeInSitemap(url)) throw new Error("Noindex product must not appear in a sitemap: " + url);
    } else if (!isIndexFollow(html) || !routeInSitemap(url)) {
      throw new Error("Indexable product must be index, follow and listed in a sitemap: " + url);
    }
  }
  return slugs;
}
const englishProductDirectories = await auditProductDirectory("products", "");
const arabicProductDirectories = await auditProductDirectory("ar/products", "/ar");

// Audit every generated English category and brand route, not only a few fixtures.
async function auditCollectionDirectory(relativeDirectory, routeType) {
  const directory = path.join(dist, relativeDirectory);
  const entries = await readdir(directory, { withFileTypes: true });
  const slugs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const slug of slugs) {
    const pathname = "/" + routeType + "/" + slug + "/";
    const url = origin + pathname;
    const html = await readRoute(pathname);
    const marker = html.match(/<meta name="al-safwa-indexability" content="(indexable|noindex)" data-route="([^"]+)" \/>/);
    if (!marker || marker[2] !== pathname || marker[1] !== (isNoindex(html) ? "noindex" : "indexable")) {
      throw new Error("Collection route static indexability marker does not match its robots directive: " + url);
    }
    if (!html.includes('id="static-route-content"') ||
        !html.includes('"@type":"CollectionPage"') ||
        !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Collection page is missing its static HTML or structured data: " + url);
    }
    if (isNoindex(html)) {
      if (routeInSitemap(url)) throw new Error("Noindex collection must not appear in a sitemap: " + url);
    } else if (!isIndexFollow(html) || !routeInSitemap(url)) {
      throw new Error("Active collection must be indexable and listed in sitemap: " + url);
    }
  }
  return slugs;
}
const englishCategoryDirectories = await auditCollectionDirectory("categories", "categories");
const englishBrandDirectories = await auditCollectionDirectory("brands", "brands");

// Regression fixtures: enriched product pages remain indexable, including
// catalogue records that previously received generic imported descriptions.
for (const slug of [
  "fg-wilson-generator-p18-6",
  "generac-industrial-generator-sd1250",
  "cat-diesel-generator-650",
  "ideal-is0632-spanner-set",
  "imperial-imp-ear-corded-earplugs",
  "mitsubishi-generator-mgs2000hv",
  "perkins-404d-22t",
  "18v50-gs-60hz",
  "32-gs-60hz",
  "9l26-gs-60hz",
  "bosch-gbl-800-e",
  "ingco-ed550382-electric-drill",
  "ingco-id6808-impact-drill",
  "chicago-pneumatic-angle-grinders-cp3349-salavetcp3349-salavel",
  "dewalt-d28715-gb-2200w-355mm-high-performance-chopsaw",
  "stanley-sfmcs500b-xj",
  "stanley-sfmcs500d1k-gb",
  "makita-ub005g-40v-xgt-cordless-blower-vacuum",
  "makita-80v-40v-40v-max-vc003gl",
  "makita-40v-max-vc004gl",
  "makita-a-tw001g",
  "cummins-b45-marine-genset",
  "cummins-c200d5",
  "fg-wilson-p7-5-1s",
  "fg-wilson-p150-5",
  "stanley-sdh600",
  "stanley-sbh20s2k",
  "dewalt-dwd024-b5-701w-13mm-percussion-drill",
  "mitsubishi-generator-mgs2800b",
  "mitsubishi-generator-mgs2700b",
  "mitsubishi-generator-mgs2500b",
  "mitsubishi-generator-mgs2000b",
  "mitsubishi-generator-mgs1400b",
  "mitsubishi-generator-mgs1200b",
  "mitsubishi-generator-mgs0900b",
  "mitsubishi-generator-mgs0700b",
  "mitsubishi-generator-mgs0650b",
  "mitsubishi-generator-mgs0600b",
  "mitsubishi-generator-mgs0500b",
  "mitsubishi-generator-mgs0450b",
  "mitsubishi-generator-mgs0700r",
]) {
  const url = origin + "/products/" + slug + "/";
  const html = await readRoute("/products/" + slug + "/");
  if (!isIndexFollow(html) || !routeInSitemap(url)) {
    throw new Error("Active catalogue product must stay indexable and listed in sitemap: " + url);
  }
  if (!html.includes("manufacturer-reference") && !html.includes("category-selection-guide")) {
    throw new Error("Product page is missing its manufacturer/category enrichment block: " + url);
  }
}
for (const slug of [
  "12v32-gs-60hz",
  "ingco-gpt361-1",
  "ingco-dbh1211804",
  "id-cdc250-electric-core-drill-machine-g-240v-26551",
  "makita-4100nh-marble-cutter",
  "texmo-motors-tspp-2-0-swimming-pool-pump-tspp-2-0",
  "cat-diesel-generator-de150e0",
]) {
  const url = origin + "/products/" + slug + "/";
  const html = await readRoute("/products/" + slug + "/");
  if (!isIndexFollow(html) || !routeInSitemap(url)) {
    throw new Error("Substantive product must remain indexable and in the sitemap: " + url);
  }
}
for (const pathname of [
  "/brands/dongcheng/",
  "/categories/screwdrivers/",
  "/categories/generators/",
  "/categories/power-tools/",
  "/categories/industrial-equipment/",
]) {
  const url = origin + pathname;
  const html = await readRoute(pathname);
  const marker = html.match(/<meta name="al-safwa-indexability" content="(indexable|noindex)" data-route="([^"]+)" \/>/);
  if (!isIndexFollow(html) || !routeInSitemap(url) ||
      !marker || marker[1] !== "indexable" || marker[2] !== pathname) {
    throw new Error("Active product category/brand must be indexable and in sitemap: " + url);
  }
  if (!html.includes("Listed products")) {
    throw new Error("Collection page is missing its product listing section: " + url);
  }
}
for (const slug of ["generators", "power-tools"]) {
  const url = origin + "/categories/" + slug + "/";
  if (!routeInSitemap(url)) {
    throw new Error("Substantial category landing page missing from the sitemap: " + url);
  }
}
if (englishProductDirectories.length < productEnUrls.length ||
    arabicProductDirectories.length < 1) {
  throw new Error("Generated product route inventory is inconsistent with sitemap outputs.");
}

const requiredIndexablePages = [
  "/", "/products/", "/brands/", "/rental/", "/services/", "/repair/",
  "/request-quote/", "/contact/", "/about/", "/catalogue-qr/", "/industrial-tools-nizwa/",
  "/brands/generac/", "/brands/ingco/", "/categories/generators/",
];
const pagesSitemap = new Set(sitemapByFile.get("sitemap-pages.xml"));
for (const pathname of requiredIndexablePages) {
  const url = origin + pathname;
  if (!pagesSitemap.has(url)) throw new Error("Required English/core page missing from sitemap: " + url);
  const html = await readRoute(pathname);
  if (!isIndexFollow(html) || isNoindex(html)) {
    throw new Error("Canonical English/core page must be index, follow: " + url);
  }
}

// Arabic collection pages are generated even before localization, but are
// excluded from indexable sitemaps until the full Arabic fields are available.
for (const englishUrl of sitemapByFile.get("sitemap-pages.xml")) {
  const pathname = new URL(englishUrl).pathname;
  const match = pathname.match(/^\/(brands|categories)\/([A-Za-z0-9-]+)\/$/);
  if (!match) continue;
  const arabicPath = "/ar/" + match[1] + "/" + match[2] + "/";
  const arabicUrl = origin + arabicPath;
  const arabicHtml = await readRoute(arabicPath);
  if (canonicalOf(arabicHtml).length !== 1 || canonicalOf(arabicHtml)[0] !== arabicUrl) {
    throw new Error("Arabic brand/category must keep its own canonical: " + arabicUrl);
  }
  if (isNoindex(arabicHtml) && routeInSitemap(arabicUrl)) {
    throw new Error("Untranslated Arabic brand/category page must not appear in sitemap: " + arabicUrl);
  }
  if (!isNoindex(arabicHtml)) {
    if (!routeInSitemap(arabicUrl)) throw new Error("Indexable Arabic brand/category page missing from sitemap: " + arabicUrl);
    const englishHtml = await readRoute(pathname);
    const kind = match[1];
    const sharedId = origin + "/" + kind + "/" + match[2] + "/#" + (kind === "brands" ? "brand" : "category");
    const englishId = englishHtml.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
    const arabicId = arabicHtml.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
    if (englishId !== sharedId || arabicId !== sharedId) {
      throw new Error("English and Arabic collection page entity IDs do not match: " + arabicUrl);
    }
  }
}

const generacUrl = origin + "/brands/generac/";
const ingcoUrl = origin + "/brands/ingco/";
if (!pagesSitemap.has(generacUrl) || !pagesSitemap.has(ingcoUrl)) {
  throw new Error("Required Generac and Ingco brand pages are missing.");
}
for (const filename of ["llms.txt", "llms-full.txt"]) {
  const text = await readFile(path.join(dist, filename), "utf8");
  if (!text.includes("Al Safwa Trading") || !text.includes("alsafwaoman.com")) {
    throw new Error(filename + " is missing the business directory.");
  }
}
const llmsFull = await readFile(path.join(dist, "llms-full.txt"), "utf8");
if (!llmsFull.includes("/products/cat-diesel-generator-650/")) {
  throw new Error("llms-full.txt is missing the CAT Diesel Generator Set 650 listing.");
}

console.log(
  "SEO validation passed: " + allUrls.length + " indexable canonical URLs; " +
  productEnUrls.length + " English product pages; " + productArUrls.length +
  " fully localized Arabic product pages; " + pagesSitemap.size + " core/brand/category pages."
);

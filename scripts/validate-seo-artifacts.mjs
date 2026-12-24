import { readFile, stat, readdir } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const rootDocument = await readFile(path.join(dist, "index.html"), "utf8");
const supabaseBuildConfig = JSON.parse(await readFile(path.join(dist, "supabase-build-config.json"), "utf8"));
if (supabaseBuildConfig.configured !== true ||
    supabaseBuildConfig.provider !== "supabase" ||
    !supabaseBuildConfig.projectRef ||
    !supabaseBuildConfig.host.endsWith(".supabase.co") ||
    supabaseBuildConfig.publishableKeyConfigured !== true ||
    supabaseBuildConfig.placeholderFallbackConfigured !== false) {
  throw new Error("Production build does not contain a valid non-placeholder Supabase configuration.");
}
const businessConfigSource = await readFile(path.join(process.cwd(), "src/lib/business.ts"), "utf8");
for (const forbidden of ["alsafwa-trading.example", "pending final verification"]) {
  if (businessConfigSource.toLowerCase().includes(forbidden)) {
    throw new Error("src/lib/business.ts contains forbidden placeholder: " + forbidden);
  }
}
const businessConfigLower = businessConfigSource.toLowerCase();
if (businessConfigLower.includes("aggregaterating") ||
    businessConfigLower.includes("review:") ||
    businessConfigLower.includes("reviews:") ||
    businessConfigLower.includes('"@type": "review"')) {
  throw new Error("src/lib/business.ts must not contain fake review/rating structured data.");
}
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
  "const cleanPath = window.location.pathname.toLowerCase()",
  "canonical.href = window.location.origin + (cleanPath === \"/\"",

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

for (const [pathname, heading, requiredLink] of [
  ["/faq/", "Industrial Equipment FAQs", 'href="/request-quote/"'],
  ["/ar/faq/", "الأسئلة الشائعة حول المعدات الصناعية", 'href="/ar/request-quote/"'],
]) {
  const url = origin + pathname;
  const html = await readRoute(pathname);
  const questionCount = (html.match(/<details class="faq-answer">/g) || []).length;
  const groupCount = (html.match(/class="faq-group"/g) || []).length;
  if (!routeInSitemap(url)) throw new Error("FAQ page is missing from the sitemap: " + url);
  if (!isIndexFollow(html) || isNoindex(html)) throw new Error("FAQ page must be index, follow: " + url);
  if (!canonicalOf(html).includes(url)) throw new Error("FAQ page is missing its self-canonical: " + url);
  if (!html.includes('id="static-route-content"') || !html.includes(heading)) {
    throw new Error("FAQ page is missing its pre-rendered heading/content: " + url);
  }
  if (groupCount !== 6 || questionCount !== 30) {
    throw new Error("FAQ page must render six groups and 30 answered questions: " + url +
      " (groups=" + groupCount + ", questions=" + questionCount + ")");
  }
  if (!html.includes(requiredLink)) throw new Error("FAQ page is missing its quotation CTA: " + url);
}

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
    const routeJsonLdPayload = html.split('<script id="route-jsonld" type="application/ld+json">')[1]?.split("</script>")[0];
    if (!routeJsonLdPayload) throw new Error("Product route JSON-LD is missing: " + url);
    if (!html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Product route BreadcrumbList is missing: " + url);
    }
    let routeJsonLd;
    try { routeJsonLd = JSON.parse(routeJsonLdPayload); } catch (error) {
      throw new Error("Invalid product JSON-LD: " + url + " — " + String(error));
    }
    const schemaNodes = Array.isArray(routeJsonLd) ? routeJsonLd : [routeJsonLd];
    const productNode = schemaNodes.find((node) => node && node["@type"] === "Product");
    const webPageNode = schemaNodes.find((node) => node && node["@type"] === "WebPage");
    if (productNode) {
      const offer = productNode.offers;
      if (offer) {
        const price = Number(offer.price);
        if (offer["@type"] !== "Offer" || offer.priceCurrency !== "OMR" ||
            !Number.isFinite(price) || price <= 0 ||
            !["https://schema.org/InStock", "https://schema.org/OutOfStock"].includes(offer.availability) ||
            !html.includes("OMR " + String(price))) {
          throw new Error("Product Offer must contain a real, visibly rendered OMR price and availability: " + url);
        }
      }
    } else if (!webPageNode) {
      throw new Error("Quote-only product must use WebPage schema rather than Product without an Offer: " + url);
    }
    if (schemaNodes.some((node) => node && (node.aggregateRating || node.review || node["@type"] === "AggregateRating" || node["@type"] === "Review")) ||
        html.toLowerCase().includes('itemtype="https://schema.org/product') ||
        html.toLowerCase().includes("itemtype='https://schema.org/product")) {
      throw new Error("Unverified review/rating or Product microdata is forbidden: " + url);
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

  const routeParts = parsed.pathname.split("/").filter(Boolean);
  const collection = routeParts.length === 2 && ["brands", "categories"].includes(routeParts[0])
    ? [null, routeParts[0], routeParts[1]]
    : routeParts.length === 3 && routeParts[0] === "ar" && ["brands", "categories"].includes(routeParts[1])
      ? ["ar", routeParts[1], routeParts[2]]
      : null;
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

const productEnUrls = sitemapByFile.get("sitemap-products-en.xml") || [];
const productArUrls = sitemapByFile.get("sitemap-products-ar.xml") || [];
if (!productEnUrls.length) throw new Error("English product sitemap must be populated.");
const productArSet = new Set(productArUrls);
const productSlugs = productEnUrls.map((url) => new URL(url).pathname.split("/").filter(Boolean).at(-1));
for (const slug of productSlugs) {
  const enUrl = origin + "/products/" + slug + "/";
  const arUrl = origin + "/ar/products/" + slug + "/";
  const enHtml = await readRoute("/products/" + slug + "/");
  const arHtml = await readRoute("/ar/products/" + slug + "/");
  if (!isIndexFollow(enHtml) || canonicalOf(enHtml).length !== 1 || canonicalOf(enHtml)[0] !== enUrl || !routeInSitemap(enUrl)) {
    throw new Error("English product must be index, follow with self-canonical and sitemap entry: " + slug);
  }
  if (canonicalOf(arHtml).length !== 1 || canonicalOf(arHtml)[0] !== arUrl) {
    throw new Error("Arabic product must keep a self-canonical: " + slug);
  }
  const arIsIndexable = isIndexFollow(arHtml) && !isNoindex(arHtml);
  const enHref = enHtml.match(/hreflang="ar"[^>]*href="([^"]+)"/)?.[1];
  const arHref = arHtml.match(/hreflang="en"[^>]*href="([^"]+)"/)?.[1];
  if (arIsIndexable) {
    if (!productArSet.has(arUrl) || enHref !== arUrl || arHref !== enUrl) {
      throw new Error("Translated Arabic product must be indexed, listed and have reciprocal EN/AR hreflang: " + slug);
    }
  } else {
    if (!isNoindex(arHtml) || productArSet.has(arUrl) || enHref || arHref) {
      throw new Error("Untranslated Arabic product must be noindex, absent from sitemap and excluded from hreflang: " + slug);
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
        !html.includes('"@type":"BreadcrumbList"') ||
        (!html.includes('"@type":"Product"') && !html.includes('"@type":"WebPage"'))) {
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
  "/", "/products/", "/brands/", "/categories/", "/ar/categories/",
  "/rental/", "/services/", "/repair/", "/contact/", "/about/",
  "/catalogue-qr/", "/industrial-tools-nizwa/",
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
  if (pathname === "/categories/" || pathname === "/ar/categories/") {
    if (!html.includes('id="static-route-content"') ||
        !html.includes("All product categories") && !html.includes("جميع فئات المنتجات")) {
      throw new Error("Category hub must have a real pre-rendered category listing: " + url);
    }
  }
}

// Published Arabic brand/category children are indexable regardless of translation-field completeness.
for (const englishUrl of sitemapByFile.get("sitemap-pages.xml")) {
  const pathname = new URL(englishUrl).pathname;
  const routeParts = pathname.split("/").filter(Boolean);
  if (routeParts.length !== 2 || !["brands", "categories"].includes(routeParts[0])) continue;
  const match = [null, routeParts[0], routeParts[1]];
  if (!match) continue;
  const englishHtml = await readRoute(pathname);
  const arabicPath = "/ar/" + match[1] + "/" + match[2] + "/";
  const arabicUrl = origin + arabicPath;
  const arabicHtml = await readRoute(arabicPath);
  if (!isIndexFollow(arabicHtml) || canonicalOf(arabicHtml).length !== 1 ||
      canonicalOf(arabicHtml)[0] !== arabicUrl || !routeInSitemap(arabicUrl)) {
    throw new Error("Arabic brand/category page must be indexable, self-canonical and listed: " + arabicUrl);
  }
  const enId = englishHtml.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
  const arId = arabicHtml.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
  if (!enId || enId !== arId) throw new Error("EN/AR collection entity IDs do not match: " + arabicUrl);
}

const titleReport = JSON.parse(await readFile(path.join(dist, "seo-title-length-report.json"), "utf8"));
const titleRows = Array.isArray(titleReport.rows) ? titleReport.rows : [];
const englishTitleRows = titleRows.filter((row) => !row.route.startsWith("/ar/"));
const arabicTitleRows = titleRows.filter((row) => row.route.startsWith("/ar/"));
const englishOver60 = englishTitleRows.filter((row) => row.length > 60);
const arabicOver60 = arabicTitleRows.filter((row) => row.length > 60);
if (titleRows.length !== englishProductDirectories.length + arabicProductDirectories.length) {
  throw new Error("SEO title audit route count differs from the generated EN/AR product route counts.");
}
if (englishOver60.length || arabicOver60.length) {
  throw new Error("Product title length audit failed: EN " + englishOver60.length +
    " over 60; AR " + arabicOver60.length + " over 60.");
}
console.log("PRODUCT TITLE LENGTH AUDIT");
console.log("English product titles: " + englishTitleRows.length + " | >60 chars: " + englishOver60.length);
console.log("Arabic product titles: " + arabicTitleRows.length + " | >60 chars: " + arabicOver60.length);
console.log("Maximum product title length: " + titleReport.maxLength);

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
const workerSource = await readFile(path.join(dist, "_worker.js"), "utf8");
const allowStart = workerSource.indexOf("const SITEMAP_XML_PATHS = new Set([");
const allowEnd = workerSource.indexOf("]);", allowStart);
if (allowStart < 0 || allowEnd < 0 ||
    !workerSource.includes("SITEMAP_XML_PATHS.has(pathname)") ||
    !workerSource.includes('headers.set("X-Robots-Tag", "noindex, follow")') ||
    workerSource.includes("HTMLRewriter") || workerSource.includes(".on(")) {
  throw new Error("Worker must be pass-through for HTML and apply X-Robots-Tag only to exact sitemap paths.");
}
const workerPaths = workerSource.slice(allowStart, allowEnd).split("\n")
  .map((line) => line.trim())
  .filter((line) => line.startsWith('"'))
  .map((line) => line.slice(1, line.indexOf('"', 1)));
const expectedWorkerPaths = ["/sitemap.xml", "/sitemap-products-en.xml", "/sitemap-products-ar.xml", "/sitemap-pages.xml"];
if (workerPaths.length !== expectedWorkerPaths.length ||
    expectedWorkerPaths.some((pathname) => !workerPaths.includes(pathname))) {
  throw new Error("Worker allowlist must contain exactly sitemap.xml and its three generated split XML files.");
}
for (const contentPath of [
  "/products/", "/ar/products/", "/categories/", "/ar/categories/", "/brands/", "/ar/brands/",
]) {
  if (workerPaths.includes(contentPath)) {
    throw new Error("Worker X-Robots-Tag must never apply to content path: " + contentPath);
  }
}

const llmsFull = await readFile(path.join(dist, "llms-full.txt"), "utf8");
if (!llmsFull.includes("/products/cat-diesel-generator-650/")) {
  throw new Error("llms-full.txt is missing the CAT Diesel Generator Set 650 listing.");
}

console.log(
  "SEO validation passed: " + allUrls.length + " indexable canonical URLs; " +
  productEnUrls.length + " English product pages; " + productArUrls.length +
  " Arabic product pages; " + pagesSitemap.size + " core/brand/category pages."
);

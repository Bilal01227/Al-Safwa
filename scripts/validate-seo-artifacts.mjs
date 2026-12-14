import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const rootDocument = await readFile(path.join(dist, "index.html"), "utf8");
const sitemapIndex = await readFile(path.join(dist, "sitemap.xml"), "utf8");

if (!/<sitemapindex\b/i.test(sitemapIndex)) {
  throw new Error("sitemap.xml must be a sitemap index.");
}
const sitemapFiles = Array.from(
  sitemapIndex.matchAll(/<loc>https:\/\/alsafwaoman\.com\/([^<]+)<\/loc>/g),
  (match) => match[1],
);
const expectedSitemaps = [
  "sitemap-products-en.xml",
  "sitemap-products-ar.xml",
  "sitemap-pages.xml",
];
for (const file of expectedSitemaps) {
  if (!sitemapFiles.includes(file)) throw new Error("Sitemap index is missing " + file);
  await stat(path.join(dist, file));
}

const parameterGuardRoutes = [
  "products/index.html",
  "ar/products/index.html",
  "request-quote/index.html",
  "ar/request-quote/index.html",
];
for (const route of parameterGuardRoutes) {
  const html = await readFile(path.join(dist, route), "utf8");
  if (!html.includes('id="parameterized-url-robots-guard"')) {
    throw new Error("Parameterized URL robots guard missing from " + route);
  }
}
for (const expected of [
  'route === "/products"',
  'route === "/ar/products"',
  'route === "/request-quote"',
  'route === "/ar/request-quote"',
  '"page"',
  "noindex, follow",
]) {
  if (!rootDocument.includes(expected)) {
    throw new Error("Parameterized URL robots guard is incomplete: " + expected);
  }
}
const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot"]) {
  if (!robots.includes("User-agent: " + bot)) throw new Error("robots.txt is missing " + bot);
}
for (const pathRule of ["Disallow: /admin/", "Disallow: /api/"]) {
  if (!robots.includes(pathRule)) throw new Error("robots.txt is missing " + pathRule);
}
if (robots.includes("Disallow: /*?*")) {
  throw new Error("robots.txt blocks query URLs whose noindex meta tags must be crawled.");
}

const urls = [];
const sitemapByFile = new Map();
for (const file of expectedSitemaps) {
  const xml = await readFile(path.join(dist, file), "utf8");
  if (!/<urlset\b/i.test(xml)) throw new Error(file + " is not a URL set.");
  const fileUrls = Array.from(xml.matchAll(/<loc>(https:\/\/alsafwaoman\.com[^<]*)<\/loc>/g), (m) => m[1]);
  sitemapByFile.set(file, fileUrls);
  urls.push(...fileUrls);
}
const unique = new Set(urls);
if (!urls.length) throw new Error("Sitemaps are empty.");
if (unique.size !== urls.length) throw new Error("Sitemap files contain duplicate URLs.");

for (const url of urls) {
  const parsed = new URL(url);
  if (parsed.origin !== origin || parsed.search || parsed.hash) {
    throw new Error("Non-canonical URL in sitemap: " + url);
  }
  if (parsed.pathname !== "/" && !parsed.pathname.endsWith("/")) {
    throw new Error("Sitemap URL is missing a trailing slash: " + url);
  }
  const route = parsed.pathname === "/" ? "" : parsed.pathname.replace(/^\/+|\/+$/g, "");
  const file = path.join(dist, route, "index.html");
  try { await stat(file); } catch { throw new Error("Sitemap URL has no generated HTML: " + url); }
  const html = await readFile(file, "utf8");
  const canonicals = Array.from(html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?\s*>/gi), (m) => m[1]);
  if (canonicals.length !== 1 || canonicals[0] !== url) {
    throw new Error("Canonical mismatch or duplicate canonical: " + url + " -> " + canonicals.join(", "));
  }
  if (!/<title>[^<]+<\/title>/i.test(html)) throw new Error("Missing title: " + url);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) throw new Error("Missing meta description: " + url);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) throw new Error("Noindex URL listed in sitemap: " + url);
  for (const anchor of html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/gi)) {
    const target = new URL(anchor[1], origin);
    if (target.pathname !== "/" && !target.pathname.endsWith("/")) {
      throw new Error("Internal anchor points to a non-trailing-slash URL: " + url + " -> " + anchor[1]);
    }
  }
  for (const lang of ["en", "ar", "x-default"]) {
    if (!new RegExp('rel="alternate" hreflang="' + lang + '"').test(html)) {
      throw new Error("Missing " + lang + " hreflang link: " + url);
    }
  }
  if (parsed.pathname.startsWith("/ar/") && !/<html\b(?=[^>]*\blang="ar-OM")(?=[^>]*\bdir="rtl")[^>]*>/i.test(html)) {
    throw new Error("Arabic route missing Arabic language and RTL attributes: " + url);
  }

  const pathParts = parsed.pathname.split("/").filter(Boolean);
  const isEnglishProduct = pathParts.length === 2 && pathParts[0] === "products";
  const isArabicProduct = pathParts.length === 3 && pathParts[0] === "ar" && pathParts[1] === "products";
  if (isEnglishProduct || isArabicProduct) {
    const marker = html.indexOf('id="static-product-content"');
    if (marker < 0) throw new Error("Product route is missing pre-rendered product content: " + url);
    const snapshot = html.indexOf('<div id="static-product-prerender">');
    const root = html.indexOf('<div id="root"></div>');
    if (snapshot < 0 || root < 0 || snapshot > root) throw new Error("Product pre-render must be outside #root: " + url);
    if (!html.includes('class="static-product-prerender-active"') || !html.includes('id="static-product-prerender-styles"')) {
      throw new Error("Product pre-render initial guard is missing: " + url);
    }
    if (!html.includes('"@type":"Product"') || !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("Product or BreadcrumbList structured data is missing: " + url);
    }
    if (!html.includes('class="quick-technical-summary"') ||
        !html.includes('<table class="product-specifications">')) {
      throw new Error("Product quick summary or semantic specification table is missing: " + url);
    }
    if (!html.includes('"@type":"FAQPage"') || !html.includes('class="product-faq"')) {
      throw new Error("Visible FAQ or FAQPage schema missing: " + url);
    }
    if (html.includes("Source product handle") || html.includes("Manufacturer / catalogue vendor")) {
      throw new Error("Internal catalogue provenance leaked into HTML: " + url);
    }
    if (html.includes("Real product photo not assigned yet") || html.includes("Image unavailable")) {
      throw new Error("Image placeholder text leaked into HTML: " + url);
    }
  }

  const collection = parsed.pathname.match(/^\/(ar\/)?(brands|categories)\/([A-Za-z0-9-]+)\/$/);
  if (collection) {
    if (!html.includes('id="static-route-content"')) throw new Error("Brand/category page is missing static body content: " + url);
    if (!html.includes('"@type":"CollectionPage"') || !html.includes('"@type":"BreadcrumbList"')) {
      throw new Error("CollectionPage or BreadcrumbList schema missing: " + url);
    }
    const kind = collection[2];
    const slug = collection[3];
    const sharedId = origin + "/" + kind + "/" + slug + "/#" + (kind === "brands" ? "brand" : "category");
    const oppositePath = parsed.pathname.startsWith("/ar/")
      ? "/" + kind + "/" + slug + "/"
      : "/ar/" + kind + "/" + slug + "/";
    const oppositeUrl = origin + oppositePath;
    if (!unique.has(oppositeUrl)) throw new Error("English/Arabic collection page pair is missing: " + url);
    const oppositeRoute = oppositePath.replace(/^\/+|\/+$/g, "");
    const oppositeHtml = await readFile(path.join(dist, oppositeRoute, "index.html"), "utf8");
    const entityId = html.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
    const oppositeEntityId = oppositeHtml.match(/"@id":"([^"]+#(?:brand|category))"/)?.[1];
    if (entityId !== sharedId || oppositeEntityId !== sharedId) {
      throw new Error("English/Arabic collection pages do not share the same entity id: " + url);
    }
    if (!html.includes('"@type":"FAQPage"') || !html.includes("Frequently Asked Questions") && !html.includes("الأسئلة الشائعة")) {
      throw new Error("Collection FAQ schema or visible FAQ block missing: " + url);
    }
  }
}

const generalPageUrls = sitemapByFile.get("sitemap-pages.xml");
for (const url of generalPageUrls) {
  const pathname = new URL(url).pathname;
  const parts = pathname.split("/").filter(Boolean);
  const isCollection = /^\/(ar\/)?(brands|categories)\/[^/]+\/$/.test(pathname);
  const isRootOrIndex =
    pathname === "/" || pathname === "/ar/" ||
    pathname === "/products/" || pathname === "/ar/products/" ||
    pathname === "/brands/" || pathname === "/ar/brands/";
  const route = pathname === "/" ? "" : pathname.replace(/^\/+|\/+$/g, "");
  const html = await readFile(path.join(dist, route, "index.html"), "utf8");
  if (!isCollection && !isRootOrIndex && !html.includes('id="static-route-content"')) {
    throw new Error("Core route is missing a meaningful static HTML body: " + url);
  }
  if ((isRootOrIndex || isCollection) && !html.includes('id="static-route-content"') && !html.includes('id="static-product-content"')) {
    throw new Error("Index/collection page is missing meaningful static HTML: " + url);
  }
}

const productEnUrls = sitemapByFile.get("sitemap-products-en.xml");
const productArUrls = sitemapByFile.get("sitemap-products-ar.xml");
if (productEnUrls.length !== productArUrls.length || !productEnUrls.length) {
  throw new Error("English and Arabic product sitemap counts do not match.");
}
const productSlugs = productEnUrls.map((url) => new URL(url).pathname.split("/").filter(Boolean).at(-1));
for (const slug of productSlugs) {
  const enUrl = origin + "/products/" + slug + "/";
  const arUrl = origin + "/ar/products/" + slug + "/";
  if (!unique.has(enUrl) || !unique.has(arUrl)) throw new Error("English/Arabic product pair missing: " + slug);
  const enHtml = await readFile(path.join(dist, "products", slug, "index.html"), "utf8");
  const arHtml = await readFile(path.join(dist, "ar", "products", slug, "index.html"), "utf8");
  const enId = enHtml.match(/"@id":"([^"]+#product)"/)?.[1];
  const arId = arHtml.match(/"@id":"([^"]+#product)"/)?.[1];
  if (!enId || enId !== arId || enId !== enUrl + "#product") {
    throw new Error("EN/AR product pages do not share the same product entity id: " + slug);
  }
  const enHeading = enHtml.match(/<main id="static-product-content"[^>]*>[\s\S]*?<h1>([^<]+)<\/h1>/)?.[1] || "";
  const arHeading = arHtml.match(/<main id="static-product-content"[^>]*>[\s\S]*?<h1>([^<]+)<\/h1>/)?.[1] || "";
  if (!enHeading || !arHeading || enHeading === arHeading) throw new Error("Product translation is not visibly distinct: " + slug);
  if (!/[\u0600-\u06FF]/.test(arHeading)) throw new Error("Arabic product H1 is not Arabic: " + slug);
}

for (const slug of ["cat-diesel-generator-650", "dewalt-dw621-2-hp-corded-electric-electronic-variable-speed-plunge-router"]) {
  if (!productSlugs.includes(slug)) throw new Error("Required product route missing from sitemap: " + slug);
}
const generacUrl = origin + "/brands/generac/";
const ingcoUrl = origin + "/brands/ingco/";
if (!unique.has(generacUrl) || !unique.has(ingcoUrl)) throw new Error("Required brand pages are missing.");
for (const filename of ["llms.txt", "llms-full.txt"]) {
  const text = await readFile(path.join(dist, filename), "utf8");
  if (!text.includes("Al Safwa Trading") || !text.includes("alsafwaoman.com")) throw new Error(filename + " is missing the business directory.");
}
const fullDirectory = await readFile(path.join(dist, "llms-full.txt"), "utf8");
if (!fullDirectory.includes("/products/cat-diesel-generator-650/")) {
  throw new Error("llms-full.txt is missing the CAT Diesel Generator Set 650 listing.");
}

console.log(
  "SEO validation passed: " + urls.length + " canonical URLs; " +
  productEnUrls.length + " shared English/Arabic product entities; " +
  sitemapByFile.get("sitemap-pages.xml").length + " general/brand/category page URLs."
);

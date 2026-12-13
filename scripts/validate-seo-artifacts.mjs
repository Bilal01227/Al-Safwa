import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const sitemapPath = path.join(dist, "sitemap.xml");
const xml = await readFile(sitemapPath, "utf8");
const urls = Array.from(xml.matchAll(/<loc>(https:\/\/alsafwaoman\.com[^<]*)<\/loc>/g), (m) => m[1]);
const unique = new Set(urls);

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
const rootDocument = await readFile(path.join(dist, "index.html"), "utf8");
for (const expected of [
  'route === "/products"',
  'route === "/ar/products"',
  'route === "/request-quote"',
  'route === "/ar/request-quote"',
  '"noindex,follow"',
]) {
  if (!rootDocument.includes(expected)) {
    throw new Error("Parameterized URL robots guard is incomplete: " + expected);
  }
}
if (!urls.length) throw new Error("Sitemap is empty.");
if (unique.size !== urls.length) throw new Error("Sitemap contains duplicate URLs.");

for (const url of urls) {
  const parsed = new URL(url);
  if (parsed.origin !== "https://alsafwaoman.com" || parsed.search || parsed.hash) {
    throw new Error("Non-canonical URL in sitemap: " + url);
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
  const hreflangCount = (html.match(/rel="alternate" hreflang=/g) || []).length;
  if (hreflangCount < 3) throw new Error("Missing complete hreflang set: " + url);
  if (parsed.pathname.startsWith("/ar/") && !/<html\\b(?=[^>]*\\blang="ar-OM")(?=[^>]*\\bdir="rtl")[^>]*>/i.test(html)) {
    throw new Error("Arabic route missing Arabic language and RTL attributes: " + url);
  }
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  const isEnglishProductDetail = pathParts.length === 2 && pathParts[0] === "products";
  const isArabicProductDetail = pathParts.length === 3 && pathParts[0] === "ar" && pathParts[1] === "products";
  if (isEnglishProductDetail || isArabicProductDetail) {
    const marker = html.indexOf('id="static-product-content"');
    if (marker < 0) {
      throw new Error("Product route is missing pre-rendered product content: " + url);
    }
    // The pre-render must be outside #root. ReactDOM.createRoot() replaces the
    // contents of #root; keeping this HTML separate preserves the SEO fallback
    // while the client retrieves the live product record from Supabase.
    const prerenderContainer = html.indexOf('<div id="static-product-prerender">');
    const rootMount = html.indexOf('<div id="root"></div>');
    if (prerenderContainer < 0 || rootMount < 0 || prerenderContainer > rootMount) {
      throw new Error("Product pre-render is not preserved outside the React root: " + url);
    }
    if (!html.includes('class="static-product-prerender-active"') ||
        !html.includes('id="static-product-prerender-styles"')) {
      throw new Error("Product pre-render fallback is missing its initial loading guard: " + url);
    }
    const headingStart = html.indexOf("<h1>", marker);
    const headingEnd = html.indexOf("</h1>", headingStart);
    const heading = headingStart >= 0 && headingEnd > headingStart
      ? html.slice(headingStart + 4, headingEnd).trim()
      : "";
    if (!heading) throw new Error("Product route is missing its pre-rendered H1: " + url);
    const containsArabic = Array.from(heading).some((character) => {
      const point = character.codePointAt(0) || 0;
      return point >= 0x0600 && point <= 0x06FF;
    });
    if (isArabicProductDetail && !containsArabic) {
      throw new Error("Arabic product route has no Arabic-language H1: " + url);
    }
  }
}

const productDir = path.join(dist, "products");
const productEntries = await import("node:fs/promises").then(({ readdir }) => readdir(productDir, { withFileTypes: true }));
const productSlugs = [];
for (const entry of productEntries) {
  if (!entry.isDirectory()) continue;
  try { await stat(path.join(productDir, entry.name, "index.html")); productSlugs.push(entry.name); } catch {}
}
if (!productSlugs.length) throw new Error("No static product pages were generated.");
for (const slug of productSlugs) {
  const en = "https://alsafwaoman.com/products/" + slug + "/";
  const ar = "https://alsafwaoman.com/ar/products/" + slug + "/";
  if (!unique.has(en) || !unique.has(ar)) throw new Error("English/Arabic product URL pair missing from sitemap: " + slug);
  const enHtml = await readFile(path.join(dist, "products", slug, "index.html"), "utf8");
  const arHtml = await readFile(path.join(dist, "ar", "products", slug, "index.html"), "utf8");
  function readHeading(html) {
    const marker = html.indexOf('id="static-product-content"');
    if (marker < 0) return "";
    const start = html.indexOf("<h1>", marker);
    const end = html.indexOf("</h1>", start);
    return start >= 0 && end > start ? html.slice(start + 4, end).trim() : "";
  }
  const enHeading = readHeading(enHtml);
  const arHeading = readHeading(arHtml);
  if (!enHeading || !arHeading || enHeading === arHeading) {
    throw new Error("English and Arabic product pages do not have distinct pre-rendered headings: " + slug);
  }
}
const dewaltSlug = "dewalt-dw621-2-hp-corded-electric-electronic-variable-speed-plunge-router";
const dewaltEnglishUrl = "https://alsafwaoman.com/products/" + dewaltSlug + "/";
const dewaltArabicUrl = "https://alsafwaoman.com/ar/products/" + dewaltSlug + "/";
if (!unique.has(dewaltEnglishUrl) || !unique.has(dewaltArabicUrl)) {
  throw new Error("The active DeWalt DW621 English/Arabic product pair is missing from the sitemap.");
}
const dewaltArabicHtml = await readFile(path.join(dist, "ar", "products", dewaltSlug, "index.html"), "utf8");
if (!dewaltArabicHtml.includes("DW621") || !dewaltArabicHtml.includes("DeWalt") ||
    !dewaltArabicHtml.includes('id="static-product-content"')) {
  throw new Error("The Arabic DeWalt DW621 page is missing its pre-rendered product content.");
}
const dewaltHeadingStart = dewaltArabicHtml.indexOf("<h1>", dewaltArabicHtml.indexOf('id="static-product-content"'));
const dewaltHeadingEnd = dewaltArabicHtml.indexOf("</h1>", dewaltHeadingStart);
const dewaltHeading = dewaltHeadingStart >= 0 && dewaltHeadingEnd > dewaltHeadingStart
  ? dewaltArabicHtml.slice(dewaltHeadingStart + 4, dewaltHeadingEnd)
  : "";
if (!Array.from(dewaltHeading).some((character) => {
  const point = character.codePointAt(0) || 0;
  return point >= 0x0600 && point <= 0x06FF;
})) {
  throw new Error("The Arabic DeWalt DW621 page does not have an Arabic H1.");
}
const dewaltEnglishHtml = await readFile(path.join(dist, "products", dewaltSlug, "index.html"), "utf8");
for (const [label, html] of [["English", dewaltEnglishHtml], ["Arabic", dewaltArabicHtml]]) {
  if (/"@type"\s*:\s*"Product"/i.test(html)) {
    throw new Error(label + " DeWalt page emits Product rich-result markup without a verified Offer or review.");
  }
  if (/\[object Object\]/i.test(html)) {
    throw new Error(label + " DeWalt page contains an unserialized object in visible or structured content.");
  }
  if (!html.includes('"@type":"BreadcrumbList"')) {
    throw new Error(label + " DeWalt page is missing BreadcrumbList structured data.");
  }
}
for (const term of ["Product Type", "Router", "Cordless or Corded", "Corded", "Maximum Speed"]) {
  if (!dewaltArabicHtml.includes(term)) {
    throw new Error("Arabic DeWalt page is missing normalized technical property: " + term);
  }
}

console.log("SEO artifact audit passed: " + urls.length + " canonical sitemap URLs, " + productSlugs.length + " English product pages and matching Arabic product URLs.");

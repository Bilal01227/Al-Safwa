import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const failures = [];
const counts = { html: 0, sitemapUrls: 0, arabicIndexable: 0, arabicNoindex: 0, quoteLinks: 0 };
const fail = (message) => failures.push(message);

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

function routeForFile(file) {
  const relative = path.relative(dist, file).replace(/\\/g, "/");
  if (relative === "index.html") return "/";
  if (relative.endsWith("/index.html")) return "/" + relative.slice(0, -"index.html".length);
  return "/" + relative;
}

function robotsOf(html) {
  return html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1]?.toLowerCase() || "";
}
function canonicalOf(html) {
  return html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || "";
}
function arabicCount(html) {
  const visible = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|amp|quot|lt|gt);/gi, " ")
    .replace(/\s+/g, " ");
  return (visible.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || []).length;
}

const htmlFiles = await walk(dist);
const htmlByPath = new Map();
for (const file of htmlFiles) {
  const route = routeForFile(file);
  const html = await readFile(file, "utf8");
  htmlByPath.set(route, { file, html, url: origin + (route === "/" ? "/" : route) });
}
counts.html = htmlFiles.length;

const sitemapIndex = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const childSitemaps = Array.from(
  sitemapIndex.matchAll(/<loc>(https:\/\/alsafwaoman\.com\/(sitemap[^<]+\.xml))<\/loc>/gi),
  (match) => match[2],
);
if (!childSitemaps.length) fail("sitemap.xml has no child sitemap entries.");

const sitemapUrls = new Set();
const sitemapHreflangTargets = [];
for (const filename of childSitemaps) {
  const xml = await readFile(path.join(dist, filename), "utf8");
  for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const body = block[1];
    const location = body.match(/<loc>([^<]+)<\/loc>/i)?.[1]?.trim();
    if (!location) {
      fail(filename + " contains a URL entry without loc.");
      continue;
    }
    const parsed = new URL(location);
    if (parsed.origin !== origin || parsed.search || parsed.hash ||
        (parsed.pathname !== "/" && !parsed.pathname.endsWith("/"))) {
      fail("Noncanonical sitemap URL: " + location);
      continue;
    }
    if (sitemapUrls.has(location)) fail("Duplicate sitemap URL: " + location);
    sitemapUrls.add(location);
    for (const alternate of body.matchAll(/<xhtml:link\b[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"/gi)) {
      sitemapHreflangTargets.push({ source: location, language: alternate[1], target: alternate[2] });
    }
  }
}
counts.sitemapUrls = sitemapUrls.size;

for (const url of sitemapUrls) {
  const route = new URL(url).pathname;
  const page = htmlByPath.get(route);
  if (!page) {
    fail("Sitemap URL has no prerendered HTML: " + url);
    continue;
  }
  if (robotsOf(page.html).includes("noindex")) fail("noindex URL included in sitemap: " + url);
  if (!robotsOf(page.html).startsWith("index, follow")) fail("Sitemap URL is not index, follow: " + url);
  if (canonicalOf(page.html) !== url) fail("Sitemap URL is missing a self-canonical: " + url);
}

for (const alternate of sitemapHreflangTargets) {
  if (!sitemapUrls.has(alternate.target)) {
    fail("Sitemap hreflang points to a URL absent from all sitemaps: " +
      alternate.source + " -> " + alternate.target);
  }
}

for (const [route, page] of htmlByPath) {
  if (!sitemapUrls.has(page.url) && robotsOf(page.html).includes("noindex") === false &&
      /^(?:\/ar\/)?(?:products|categories|brands)\//i.test(route) &&
      !page.html.includes('content="noindex')) {
    // Product/collection routes that are indexable must be listed.
    if (page.html.includes('name="al-safwa-indexability" content="indexable"')) {
      fail("Indexable catalogue route missing from sitemap: " + page.url);
    }
  }

  for (const alternate of page.html.matchAll(
    /<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*\/?>/gi
  )) {
    if (!sitemapUrls.has(alternate[2])) {
      fail("HTML hreflang points to an absent or non-indexable sitemap URL: " +
        page.url + " -> " + alternate[2]);
    }
  }

  for (const match of page.html.matchAll(/<a\b[^>]*href="([^"]*(?:request-quote)\/?[^"]*)"[^>]*>/gi)) {
    counts.quoteLinks += 1;
    const rel = match[0].match(/\brel="([^"]+)"/i)?.[1] || "";
    if (!rel.toLowerCase().split(/\s+/).includes("nofollow")) {
      fail("Quote link is missing rel=nofollow: " + page.url + " -> " + match[1]);
    }
  }

  if (/<a\b[^>]*href="[^"]*[?&]cat=[^"]*"[^>]*>/i.test(page.html)) {
    fail("Internal ?cat= URL found in prerendered HTML: " + page.url);
  }
}

const arabicCatalogueRoutes = Array.from(htmlByPath.entries()).filter(([route]) =>
  /^\/ar\/(?:products|categories|brands)\//i.test(route)
);
for (const [route, page] of arabicCatalogueRoutes) {
  const marker = page.html.match(/<meta name="al-safwa-indexability" content="(indexable|noindex)" data-route="([^"]+)"\s*\/>/i);
  const noindex = robotsOf(page.html).includes("noindex");
  if (!marker || marker[2] !== route || (marker[1] === "noindex") !== noindex) {
    fail("Arabic catalogue indexability marker disagrees with robots meta: " + page.url);
  }
  if (!/<html\b(?=[^>]*\blang="ar-OM")(?=[^>]*\bdir="rtl")[^>]*>/i.test(page.html)) {
    fail("Arabic catalogue route is missing lang=ar-OM or dir=rtl: " + page.url);
  }
  if (arabicCount(page.html) < 80) {
    fail("Arabic catalogue page has insufficient visible Arabic content: " + page.url);
  }
  if (noindex) {
    counts.arabicNoindex += 1;
    if (sitemapUrls.has(page.url)) fail("Noindex Arabic catalogue URL is in sitemap: " + page.url);
  } else {
    counts.arabicIndexable += 1;
    if (!sitemapUrls.has(page.url)) fail("Indexable Arabic catalogue URL is missing from sitemap: " + page.url);
    if (!/<link\s+rel="alternate"\s+hreflang="en"/i.test(page.html) ||
        !/<link\s+rel="alternate"\s+hreflang="ar"/i.test(page.html) ||
        !/<link\s+rel="alternate"\s+hreflang="x-default"/i.test(page.html)) {
      fail("Indexable Arabic catalogue page is missing reciprocal language alternates: " + page.url);
    }
  }
}

// Parameterised quotation routes remain intentionally noindex and excluded.
for (const route of ["/request-quote/", "/ar/request-quote/"]) {
  const page = htmlByPath.get(route);
  if (!page) {
    fail("Missing quotation route: " + route);
    continue;
  }
  if (!robotsOf(page.html).includes("noindex")) fail("Quotation route must stay noindex: " + route);
  if (sitemapUrls.has(page.url)) fail("Quotation route must be excluded from XML sitemaps: " + route);
}


/* Regression coverage for the December 2026 Arabic catalogue enrichment.
 * These model pages have manufacturer-sourced Arabic specifications and should
 * be indexable; empty catalogue taxonomies and quotation routes remain noindex.
 */
const enrichedIndexableArabicRoutes = [
  ["/ar/products/cat-diesel-generator-de150e0/", "DE150E0"],
  ["/ar/products/fg-wilson-generator-p1500-1/", "P1500-1"],
  ["/ar/products/atlas-copco-generator-p-6500/", "P 6500"],
  ["/ar/products/baudouin-4m11/", "4M11"],
  ["/ar/brands/makita/", "ماكيتا"],
  ["/ar/brands/caterpillar-cat/", "CAT"],
  ["/ar/brands/mtu/", "إم تي يو"],
  ["/ar/categories/torque-wrenches/", "مفاتيح عزم الدوران"],
  ["/ar/categories/heavy-machinery/", "المعدات الثقيلة"],
];
for (const [route, contentToken] of enrichedIndexableArabicRoutes) {
  const page = htmlByPath.get(route);
  if (!page) {
    fail("Missing enriched Arabic catalogue route: " + route);
    continue;
  }
  if (robotsOf(page.html).includes("noindex")) {
    fail("Enriched Arabic catalogue route should be indexable: " + route);
  }
  if (!sitemapUrls.has(page.url)) {
    fail("Enriched Arabic catalogue route missing from sitemap: " + route);
  }
  if (!page.html.includes(contentToken)) {
    fail("Enriched Arabic catalogue route is missing its expected content token: " + route);
  }
  if (arabicCount(page.html) < 120) {
    fail("Enriched Arabic catalogue route needs substantive visible Arabic content: " + route);
  }
}

for (const route of ["/ar/categories/ear-protection/", "/ar/request-quote/"]) {
  const page = htmlByPath.get(route);
  if (!page) {
    fail("Missing intentionally excluded Arabic route: " + route);
    continue;
  }
  if (!robotsOf(page.html).includes("noindex")) {
    fail("Empty or lead-form route must stay noindex: " + route);
  }
  if (sitemapUrls.has(page.url)) {
    fail("Empty or lead-form route must stay out of the sitemap: " + route);
  }
}

if (failures.length) {
  console.error("Arabic catalogue verification failed (" + failures.length + " issues).");
  for (const item of failures.slice(0, 60)) console.error(" - " + item);
  process.exit(1);
}

console.log("Arabic catalogue verification passed.");
console.log("HTML routes: " + counts.html);
console.log("Sitemap URLs: " + counts.sitemapUrls);
console.log("Arabic catalogue routes: " + arabicCatalogueRoutes.length);
console.log("Arabic indexable: " + counts.arabicIndexable);
console.log("Arabic intentionally noindex: " + counts.arabicNoindex);
console.log("Quotation links checked for rel=nofollow: " + counts.quoteLinks);

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const productSlugs = [
  "ideal-id-js670c",
  "makita-cordless-finishing-sander-dbo380",
  "dewalt-dced473b-60v-max-powerattach-8-edger-tool-only",
  "7l25df-gs-50hz",
  "mtu-power-generation-16v-4000-b14s",
  "borewell-submersible-pump-100-hhf-1312-12-5-hp-three-phase-415-volts-size-50-mm",
  "cat-diesel-generator-d100-gc",
  "self-priming-sewage-dewatering-pump-sp-2h-cs-3-hp-three-phase-415-volts-size-50-mm-x-50-mm",
];
const requiredRoutes = [
  ...productSlugs.map((slug) => "/products/" + slug + "/"),
  "/ar/brands/prakash/",
  "/faq/",
  "/ar/faq/",
  "/categories/",
  "/ar/categories/",
];
const fail = (message) => { throw new Error("[verify-gsc-10] " + message); };
const decode = (value) => String(value).replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const getMeta = (html, name) => decode(html.match(new RegExp('<meta\\s+name="' + name + '"\\s+content="([^"]*)"', "i"))?.[1] || "");
const getCanonicals = (html) => Array.from(html.matchAll(/<link\\s+rel="canonical"\\s+href="([^"]+)"\\s*\\/?\\s*>/gi), (m) => m[1]);
const routeFile = (route) => path.join(dist, route.replace(/^\\/+/, ""), "index.html");
async function readRoute(route) {
  try { return await readFile(routeFile(route), "utf8"); }
  catch { fail("missing pre-rendered route " + route); }
}
function assertHtmlRoute(html, route) {
  const url = origin + route;
  const title = decode(html.match(/<title>([^<]+)<\\/title>/i)?.[1] || "");
  const description = getMeta(html, "description");
  const canonicals = getCanonicals(html);
  const robots = getMeta(html, "robots").toLowerCase();
  if (!title || title.length > 65) fail("title missing or over 65 characters on " + route + " (" + title.length + ")");
  if (!description || description.length > 155) fail("description missing or over 155 characters on " + route + " (" + description.length + ")");
  if (canonicals.length !== 1 || canonicals[0] !== url) fail("canonical is not uniquely self-referencing on " + route);
  if (!robots.startsWith("index, follow")) fail("route must be index, follow: " + route);
  if (!html.includes('hreflang="en"') || !html.includes('hreflang="x-default"')) fail("missing English/x-default hreflang: " + route);
  if (route.startsWith("/ar/") && !/<html\\b(?=[^>]*\\blang="ar(?:-OM)?")(?=[^>]*\\bdir="rtl")[^>]*>/i.test(html)) {
    fail("Arabic route must set Arabic language and RTL direction: " + route);
  }
  const visible = decode(html.replace(/<[^>]+>/g, " "));
  if (/\\bUAE\\b/i.test(visible)) fail("visible UAE text leaked: " + route);
  for (const word of [
    "sales@alsafwa-trading.example",
    "pending final verification",
    "contact_for_availability",
    "product_family",
    "Source product handle",
    "Real product photo not assigned yet",
    "Manufacturer / catalogue vendor",
  ]) {
    if (html.toLowerCase().includes(word.toLowerCase())) fail("placeholder/scraper content leaked (" + word + "): " + route);
  }
  if (/<a\\b[^>]*\\bhref=["'][^"']+\\.xml(?:[?#][^"']*)?["']/i.test(html)) fail("HTML link points at XML: " + route);
}
async function listHtmlFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listHtmlFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

const sitemapIndex = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const sitemapFiles = Array.from(sitemapIndex.matchAll(/<loc>(https:\\/\\/alsafwaoman\\.com\\/[^<]+\\.xml)<\\/loc>/g), (m) => new URL(m[1]).pathname.slice(1));
if (!sitemapFiles.length) fail("sitemap.xml has no split sitemap files.");
const sitemapUrls = new Set();
for (const sitemap of sitemapFiles) {
  const xml = await readFile(path.join(dist, sitemap), "utf8");
  for (const match of xml.matchAll(/<loc>(https:\\/\\/alsafwaoman\\.com[^<]+)<\\/loc>/g)) sitemapUrls.add(match[1]);
}
for (const route of requiredRoutes) {
  const html = await readRoute(route);
  assertHtmlRoute(html, route);
  if (!sitemapUrls.has(origin + route)) fail("priority URL missing from split sitemap: " + route);
}

for (const route of ["/faq/", "/ar/faq/"]) {
  const html = await readRoute(route);
  const jsonText = html.match(/<script id="route-jsonld" type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/)?.[1];
  if (!jsonText) fail("FAQ route is missing route JSON-LD: " + route);
  let nodes;
  try { nodes = JSON.parse(jsonText); } catch (error) { fail("invalid FAQ JSON-LD on " + route + ": " + String(error)); }
  const faq = (Array.isArray(nodes) ? nodes : [nodes]).find((node) => node?.["@type"] === "FAQPage");
  const visibleCount = (html.match(/<details class="faq-answer">/g) || []).length;
  if (!faq || !Array.isArray(faq.mainEntity)) fail("FAQPage JSON-LD is missing: " + route);
  if (visibleCount !== 30 || faq.mainEntity.length !== visibleCount) fail("FAQ schema and visible question counts differ: " + route);
  if ((html.match(/class="faq-group"/g) || []).length !== 6) fail("expected six FAQ groups: " + route);
  for (const item of faq.mainEntity) {
    const visibleBlock = '<summary>' + escape(item.name || "") + '</summary><p>' +
      escape(item.acceptedAnswer?.text || "") + '</p>';
    if (!item.name || !item.acceptedAnswer?.text || !html.includes(visibleBlock)) {
      fail("FAQPage JSON-LD question/answer does not match visible HTML: " + route);
    }
  }
  const counterpart = route === "/faq/" ? "/ar/faq/" : "/faq/";
  const opposite = await readRoute(counterpart);
  if (!html.includes('hreflang="ar" href="' + origin + "/ar/faq/" + '"') ||
      !html.includes('hreflang="en" href="' + origin + "/faq/" + '"') ||
      !html.includes('hreflang="x-default" href="' + origin + "/faq/" + '"')) {
    fail("FAQ page must publish all reciprocal hreflang values: " + route);
  }
  if (!opposite.includes('hreflang="' + (route === "/faq/" ? "en" : "ar") + '"')) {
    fail("FAQ hreflang counterpart is not reciprocal: " + route);
  }
}

const categorySlugs = (await readdir(path.join(dist, "categories"), { withFileTypes: true }))
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
if (categorySlugs.length !== 70) fail("expected 70 generated category detail directories; found " + categorySlugs.length);
for (const [route, prefix] of [["/categories/", "/categories/"], ["/ar/categories/", "/ar/categories/"]]) {
  const html = await readRoute(route);
  const linked = new Set(Array.from(html.matchAll(new RegExp('href="' + prefix.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + '([^"/]+)/"', "g")), (m) => m[1]));
  for (const slug of categorySlugs) if (!linked.has(slug)) fail("static category hub missing " + prefix + slug + "/");
}

for (const url of sitemapUrls) {
  const parsed = new URL(url);
  if (parsed.origin !== origin || parsed.search || parsed.hash || (parsed.pathname !== "/" && !parsed.pathname.endsWith("/"))) {
    fail("sitemap contains a non-canonical URL: " + url);
  }
  const filename = routeFile(parsed.pathname);
  try { await stat(filename); } catch { fail("sitemap URL has no built HTML file: " + url); }
  const html = await readFile(filename, "utf8");
  const canonicals = getCanonicals(html);
  if (canonicals.length !== 1 || canonicals[0] !== url || !getMeta(html, "robots").toLowerCase().startsWith("index, follow")) {
    fail("sitemap contains a non-canonical or non-indexable route: " + url);
  }
}
const htmlFiles = await listHtmlFiles(dist);
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  if (/<a\\b[^>]*\\bhref=["'][^"']+\\.xml(?:[?#][^"']*)?["']/i.test(html)) fail("HTML includes XML sitemap link: " + path.relative(dist, file));
}
const robotsTxt = await readFile(path.join(dist, "robots.txt"), "utf8");
const sitemapLines = robotsTxt.split(/\\r?\\n/).filter((line) => /^Sitemap:/i.test(line));
if (sitemapLines.length !== 1 || sitemapLines[0].trim() !== "Sitemap: " + origin + "/sitemap.xml") fail("robots.txt must have one sitemap directive.");
const worker = await readFile(path.join(dist, "_worker.js"), "utf8");
for (const file of ["/sitemap.xml", "/sitemap-products-en.xml", "/sitemap-products-ar.xml", "/sitemap-pages.xml"]) {
  if (!worker.includes('"' + file + '"')) fail("Worker does not explicitly handle " + file);
}
if (!worker.includes('headers.set("X-Robots-Tag", "noindex, follow")') || worker.includes("HTMLRewriter")) {
  fail("Worker must set noindex, follow only on exact sitemap XML paths and leave HTML untouched.");
}
const titleReport = JSON.parse(await readFile(path.join(dist, "seo-title-length-report.json"), "utf8"));
if (!Array.isArray(titleReport.rows) || titleReport.rows.some((row) => row.length > 65)) fail("generated product title report exceeds 65 characters.");
console.log("verify-gsc-10 passed: 9 priority GSC HTML URLs, both FAQ pages/schema, both 70-category hubs, canonical/indexable sitemap URLs, metadata limits, and zero XML links/placeholders.");

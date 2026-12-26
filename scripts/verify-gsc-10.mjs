import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const origin = "https://alsafwaoman.com";
const routes = [
  "/products/ideal-id-js670c/",
  "/products/makita-cordless-finishing-sander-dbo380/",
  "/products/dewalt-dced473b-60v-max-powerattach-8-edger-tool-only/",
  "/products/7l25df-gs-50hz/",
  "/products/mtu-power-generation-16v-4000-b14s/",
  "/products/borewell-submersible-pump-100-hhf-1312-12-5-hp-three-phase-415-volts-size-50-mm/",
  "/products/cat-diesel-generator-d100-gc/",
  "/products/self-priming-sewage-dewatering-pump-sp-2h-cs-3-hp-three-phase-415-volts-size-50-mm-x-50-mm/",
  "/brands/american-safety/", "/ar/brands/prakash/", "/faq/", "/ar/faq/", "/categories/", "/ar/categories/",
];
const fail = (message) => { throw new Error("[verify-gsc-10] " + message); };

const appSource = await readFile(path.resolve("src/App.tsx"), "utf8");
if (!appSource.includes("function CanonicalInternalLinks()") ||
    !appSource.includes("<CanonicalInternalLinks />") ||
    !appSource.includes('target.pathname = pathname + "/"') ||
    !appSource.includes("return () => observer.disconnect();")) {
  fail("runtime internal-link canonicalizer is missing or not mounted");
}
if (!appSource.includes('rel.includes("nofollow")')) {
  fail("request-quote links must retain nofollow during client-side normalization");
}
for (const [file, invalidHref] of [
  ["src/pages/Home.tsx", 'to="/services"'],
  ["src/pages/Contact.tsx", 'to="/request-quote"'],
  ["src/components/Layout.tsx", 'to="/request-quote"'],
]) {
  const source = await readFile(path.resolve(file), "utf8");
  if (source.includes(invalidHref)) fail("slashless internal CTA remains in " + file + ": " + invalidHref);
}
const htmlPath = (route) => path.join(dist, route.slice(1), "index.html");
const readRoute = async (route) => {
  try { return await readFile(htmlPath(route), "utf8"); }
  catch { fail("missing built HTML route " + route); }
};
const titleOf = (html) => html.split("<title>")[1]?.split("</title>")[0] || "";
const descriptionOf = (html) => html.split('name="description"')[1]?.split('content="')[1]?.split('"')[0] || "";
const canonicalOf = (html) => html.split('rel="canonical"')[1]?.split('href="')[1]?.split('"')[0] || "";
const check = (route, html) => {
  const title = titleOf(html);
  const description = descriptionOf(html);
  if (!title || title.length > 65) fail("title missing or >65 chars on " + route + ": " + title.length);
  if (!description || description.length > 155) fail("description missing or >155 chars on " + route);
  if (canonicalOf(html) !== origin + route) fail("canonical mismatch on " + route);
  if (!html.includes('hreflang="en"') || !html.includes('hreflang="x-default"')) fail("hreflang missing on " + route);
  if (route.startsWith("/ar/") && (!html.includes('lang="ar-OM"') || !html.includes('dir="rtl"'))) fail("Arabic lang/RTL missing on " + route);
  for (const bad of ["sales@alsafwa-trading.example", "pending final verification", "contact_for_availability", "product_family", "Real product photo not assigned yet", "Manufacturer / catalogue vendor", "UAE"]) {
    if (html.toLowerCase().includes(bad.toLowerCase())) fail("placeholder/scraper/UAE string found on " + route + ": " + bad);
  }
  if (html.includes(".xml</a>") || html.includes(".xml\">")) fail("HTML link points to sitemap XML on " + route);
  if (!html.includes('name="robots"') || !html.includes("index, follow")) fail("route not indexable " + route);
};
const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const splitFiles = ["sitemap-products-en.xml", "sitemap-products-ar.xml", "sitemap-pages.xml"].filter((name) => sitemap.includes(name));
if (!splitFiles.length) fail("sitemap index has no child sitemap references");
const sitemapContents = await Promise.all(splitFiles.map((name) => readFile(path.join(dist, name), "utf8")));
for (const route of routes) {
  const html = await readRoute(route);
  check(route, html);
  if (!sitemapContents.some((xml) => xml.includes(origin + route))) fail("priority route missing from sitemap: " + route);
}
for (const route of ["/faq/", "/ar/faq/"]) {
  const html = await readRoute(route);
  if (!html.includes('"@type":"FAQPage"') && !html.includes('"@type": "FAQPage"')) fail("FAQPage JSON-LD missing: " + route);
  if (!html.includes("faq-answer")) fail("visible FAQ answers missing: " + route);
}
const categoryDirs = (await readdir(path.join(dist, "categories"), { withFileTypes: true })).filter((x) => x.isDirectory()).map((x) => x.name);
if (categoryDirs.length !== 70) fail("expected 70 category pages, got " + categoryDirs.length);
for (const route of ["/categories/", "/ar/categories/"]) {
  const html = await readRoute(route);
  for (const slug of categoryDirs) if (!html.includes('href="/' + route.replace(/^\//, "") + slug + '/"')) fail("category hub missing static link: " + slug + " in " + route);
}
const allHtml = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.endsWith(".html")) allHtml.push(full);
  }
}
await walk(dist);
for (const file of allHtml) {
  const html = await readFile(file, "utf8");
  if (html.includes(".xml</a>") || html.includes(".xml\">")) fail("HTML XML link detected: " + path.relative(dist, file));
}
const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
if (robots.split("Sitemap:").length !== 2 || !robots.includes("Sitemap: " + origin + "/sitemap.xml")) fail("robots.txt must have one canonical sitemap directive");
const report = JSON.parse(await readFile(path.join(dist, "seo-title-length-report.json"), "utf8"));
if (!Array.isArray(report.rows) || report.rows.some((row) => row.length > 65)) fail("generated title report has >65 character title");
for (const url of sitemapContents.join("\\n").split("<loc>").slice(1).map((x) => x.split("</loc>")[0])) {
  if (!url.startsWith(origin) || url.includes("?") || !url.endsWith("/")) fail("sitemap URL is noncanonical: " + url);
  const route = new URL(url).pathname;
  try { await stat(htmlPath(route)); } catch { fail("sitemap URL has no built HTML: " + url); }
}
console.log("verify-gsc-10 passed: GSC routes, EN/AR FAQ pages, category hubs, titles/descriptions, canonicals/hreflang, sitemap and placeholder checks.");

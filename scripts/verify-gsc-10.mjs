import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { canonicalPathRedirect } from "../public/_worker.js";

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

const redirectCases = [
  { url: "https://alsafwaoman.com/rental", expected: "https://alsafwaoman.com/rental/" },
  { url: "https://alsafwaoman.com/services?intent=repair", expected: "https://alsafwaoman.com/services/?intent=repair" },
  { url: "https://alsafwaoman.com/brands/Ingco/", expected: "https://alsafwaoman.com/brands/ingco/" },
  { url: "https://alsafwaoman.com/brands/ongco", expected: "https://alsafwaoman.com/brands/ingco/" },
  { url: "https://alsafwaoman.com/ar/contact", expected: "https://alsafwaoman.com/ar/contact/" },
];
for (const item of redirectCases) {
  const response = canonicalPathRedirect(new Request(item.url));
  if (!response || response.status !== 301 || response.headers.get("Location") !== item.expected) {
    fail("noncanonical URL did not receive the expected 301: " + item.url);
  }
}
for (const url of [
  "https://alsafwaoman.com/",
  "https://alsafwaoman.com/403",
  "https://alsafwaoman.com/admin/",
  "https://alsafwaoman.com/api/enquiry",
  "https://alsafwaoman.com/robots.txt",
  "https://alsafwaoman.com/sitemap.xml",
]) {
  if (canonicalPathRedirect(new Request(url)) !== null) fail("canonical redirect must skip " + url);
}
if (canonicalPathRedirect(new Request("https://alsafwaoman.com/request-quote", { method: "POST" })) !== null) {
  fail("non-GET/HEAD methods must not be redirected");
}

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
const homeHtml = await readRoute("/");
const routeMain = (html) => html.match(/<main id="static-route-content"[\s\S]*?<\/main>/i)?.[0] || "";
const homeStatic = routeMain(homeHtml);
for (const term of ['href="tel:+96890167345"', "Request a quotation", "Where is Al Safwa Trading located?", "Nizwa, Sinaya"]) {
  if (!homeStatic.includes(term)) fail("homepage static contact/AIO element missing: " + term);
}
if (!homeStatic.includes('class="static-home-enquiry"')) fail("homepage static enquiry section missing");
if (!homeStatic.includes('<form class="static-quote-start"')) fail("homepage static enquiry starter form missing");
if (!homeStatic.includes('name="product"') || !homeStatic.includes('name="model"')) fail("homepage static form must pass product and model into the full RFQ form");
const contactHtml = await readRoute("/contact/");
const contactStatic = routeMain(contactHtml);
if (!contactStatic.includes('<form class="static-quote-start"')) fail("contact static progressive quotation form missing");
if (!contactStatic.includes('href="tel:+96890167345"')) fail("contact static tap-to-call link missing");
if (!contactStatic.includes('action="/request-quote/"')) fail("contact quote-start form must route to the working RFQ form");
const indexSource = await readFile(path.resolve("index.html"), "utf8");
const businessSchema = indexSource.split('<script type="application/ld+json">')[1]?.split("</script>")[0] || "";
if (!businessSchema.includes('"@type": ["Organization", "HardwareStore"]')) fail("LocalBusiness/Organization entity schema missing");
if (!businessSchema.includes('"latitude": __BUSINESS_LATITUDE__') || !businessSchema.includes('"longitude": __BUSINESS_LONGITUDE__')) fail("verified store coordinates missing from business schema");
for (const unsupported of ['"name": "Muscat"','"name": "Sohar"','"name": "Salalah"','"name": "Duqm"','"name": "Gulf Cooperation Council (GCC)"']) {
  if (businessSchema.includes(unsupported)) fail("unverified branch/market claim remains in business schema: " + unsupported);
}

const staticContentChecks = [
  ["/", "Industrial tools and equipment supplier in Nizwa", "Does the catalogue show live inventory?"],
  ["/contact/", "exact model or part number", "quotation request"],
  ["/rental/", "rental start date", "written quotation"],
  ["/repair/", "fault symptoms", "before repair work begins"],
  ["/return-policy/", "proof of purchase", "applicable Omani law"],
  ["/catalogue-qr/", "Scan the QR code", "live stock"],
  ["/services/", "preventive maintenance", "spare-parts sourcing"],
  ["/services/equipment-repair/", "Fault diagnosis", "before a booking or work begins"],
  ["/brands/genmac/", "active catalogue listing", "authorised-distributor relationship"],
];
for (const [route, requiredOne, requiredTwo] of staticContentChecks) {
  const html = await readRoute(route);
  const staticMatch = html.match(/<main id="static-route-content"[\s\S]*?<\/main>/i);
  if (!staticMatch) fail("static prerender content missing on " + route);
  const staticText = staticMatch[0].replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  const wordCount = staticText.trim().split(" ").filter(Boolean).length;
  if (wordCount < 140) fail("static prerender content remains too short on " + route + ": " + wordCount);
  if (!staticMatch[0].toLowerCase().includes(requiredOne.toLowerCase())) fail("expected static answer-engine context missing on " + route + ": " + requiredOne);
  if (!staticMatch[0].toLowerCase().includes(requiredTwo.toLowerCase())) fail("expected conversion/trust context missing on " + route + ": " + requiredTwo);
}
const genmacHtml = await readRoute("/brands/genmac/");
if (!genmacHtml.includes('"@type":"ItemList"') && !genmacHtml.includes('"@type": "ItemList"')) {
  fail("brand/category collection ItemList schema missing");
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
console.log("verify-gsc-10 passed: canonical routes, EN/AR FAQ pages, static conversion links, home/contact answer content, entity geography, collection schema, titles/descriptions, hreflang and sitemap checks.");

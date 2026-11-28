const SITE = "https://alsafwaoman.com";

const ROUTES = {
  "/products/chicago-pneumatic-screwdrivers-cp2612": {
    title: "Chicago Pneumatic CP2612 Screwdriver | Al Safwa Trading",
    description: "Explore the Chicago Pneumatic CP2612 screwdriver listed by Al Safwa Trading in Oman. Contact our team to confirm specifications, availability and quotation.",
    english: "/products/chicago-pneumatic-screwdrivers-cp2612",
    arabic: "/ar/products/chicago-pneumatic-screwdrivers-cp2612"
  },
  "/ar/brands/american-safety": {
    title: "أمريكان سيفتي | العلامات التجارية | الصفوة للتجارة",
    description: "تعرّف على منتجات American Safety المدرجة لدى الصفوة للتجارة في سلطنة عُمان. تواصل معنا لتأكيد المنتجات والتوفر وطلب عرض سعر.",
    english: "/brands/american-safety",
    arabic: "/ar/brands/american-safety"
  },
  "/ar/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913": {
    title: "Makita Reversible Glue Joint Router Bit D-48913 | الصفوة للتجارة",
    description: "تفاصيل لقمة راوتر Makita D-48913 لدى الصفوة للتجارة في سلطنة عُمان. يرجى التواصل لتأكيد المواصفات والتوفر وطلب عرض سعر.",
    english: "/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913",
    arabic: "/ar/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913"
  },
  "/products/makita-cordless-percussion-driver-drill-dhp484": {
    title: "Makita DHP484 Cordless Percussion Driver Drill | Al Safwa Trading",
    description: "View the Makita DHP484 cordless percussion driver drill listed by Al Safwa Trading in Oman. Contact us to verify specifications, availability and pricing.",
    english: "/products/makita-cordless-percussion-driver-drill-dhp484",
    arabic: "/ar/products/makita-cordless-percussion-driver-drill-dhp484"
  },
  "/products/makita-80v-40v-40v-max-vc003gl": {
    title: "Makita VC003GL 80V/40V Max | Al Safwa Trading",
    description: "Explore the Makita VC003GL listed by Al Safwa Trading in Oman. Contact our team to confirm the exact configuration, specifications and availability.",
    english: "/products/makita-80v-40v-40v-max-vc003gl",
    arabic: "/ar/products/makita-80v-40v-40v-max-vc003gl"
  },
  "/products/makita-makita-router-bit-v-groove-bit-d-68177": {
    title: "Makita V-Groove Router Bit D-68177 | Al Safwa Trading",
    description: "View the Makita D-68177 V-groove router bit listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and quotation.",
    english: "/products/makita-makita-router-bit-v-groove-bit-d-68177",
    arabic: "/ar/products/makita-makita-router-bit-v-groove-bit-d-68177"
  },
  "/products/makita-cordless-finishing-sander-dbo380": {
    title: "Makita DBO380 Cordless Finishing Sander | Al Safwa Trading",
    description: "Explore the Makita DBO380 cordless finishing sander listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and pricing.",
    english: "/products/makita-cordless-finishing-sander-dbo380",
    arabic: "/ar/products/makita-cordless-finishing-sander-dbo380"
  },
  "/products/chicago-pneumatic-percussive-tools-cp7165k": {
    title: "Chicago Pneumatic CP7165K Percussive Tool | Al Safwa Trading",
    description: "View the Chicago Pneumatic CP7165K percussive tool listed by Al Safwa Trading in Oman. Contact our team for specifications, availability and a quotation.",
    english: "/products/chicago-pneumatic-percussive-tools-cp7165k",
    arabic: "/ar/products/chicago-pneumatic-percussive-tools-cp7165k"
  },
  "/products/makita-cordless-angle-grinder-dga452": {
    title: "Makita DGA452 Cordless Angle Grinder | Al Safwa Trading",
    description: "Explore the Makita DGA452 cordless angle grinder listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and pricing.",
    english: "/products/makita-cordless-angle-grinder-dga452",
    arabic: "/ar/products/makita-cordless-angle-grinder-dga452"
  },
  "/products/chicago-pneumatic-angle-grinders-cp3450-12aa5": {
    title: "Chicago Pneumatic CP3450-12AA5 Angle Grinder | Al Safwa Trading",
    description: "View the Chicago Pneumatic CP3450-12AA5 angle grinder listed by Al Safwa Trading in Oman. Contact our team to confirm specifications and availability.",
    english: "/products/chicago-pneumatic-angle-grinders-cp3450-12aa5",
    arabic: "/ar/products/chicago-pneumatic-angle-grinders-cp3450-12aa5"
  },
  "/products/makita-4100nh-marble-cutter": {
    title: "Makita 4100NH Marble Cutter | Al Safwa Trading",
    description: "Explore the Makita 4100NH marble cutter listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and quotation.",
    english: "/products/makita-4100nh-marble-cutter",
    arabic: "/ar/products/makita-4100nh-marble-cutter"
  }
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function upsertMeta(html, selector, content) {
  const escaped = escapeHtml(content);
  const pattern = new RegExp('<meta\\b(?=[^>]*\\b' + selector + ')[^>]*>', 'i');
  const replacement = '<meta ' + selector + ' content="' + escaped + '" />';
  return pattern.test(html) ? html.replace(pattern, replacement) : html.replace('</head>', replacement + '</head>');
}

function withSeo(html, pathname, route) {
  const canonicalPath = route ? (pathname.startsWith("/ar/") ? route.arabic : route.english) : pathname.replace(/\\/$/, "") || "/";
  const canonical = SITE + (canonicalPath === "/" ? "/" : canonicalPath + "/");
  const english = SITE + (route?.english || canonicalPath) + "/";
  const arabic = SITE + (route?.arabic || (canonicalPath === "/" ? "/ar" : "/ar" + canonicalPath)) + "/";
  html = html.replace(/<link\\b[^>]*rel=["']canonical["'][^>]*>/gi, "");
  html = html.replace(/<link\\b(?=[^>]*rel=["']alternate["'])(?=[^>]*hreflang=)[^>]*>/gi, "");
  html = html.replace(/<title>[^<]*<\\/title>/i, "<title>" + escapeHtml(route?.title || "Al Safwa Trading — Industrial Tools & Equipment in Oman") + "</title>");
  html = upsertMeta(html, 'name="description"', route?.description || "Industrial tools, equipment and machinery supplied by Al Safwa Trading in Oman.");
  html = upsertMeta(html, 'property="og:title"', route?.title || "Al Safwa Trading — Industrial Tools & Equipment in Oman");
  html = upsertMeta(html, 'property="og:description"', route?.description || "Industrial tools, equipment and machinery supplied by Al Safwa Trading in Oman.");
  html = upsertMeta(html, 'property="og:url"', canonical);
  const alternates = [
    '<link rel="canonical" href="' + canonical + '" />',
    '<link rel="alternate" hreflang="en-OM" href="' + english + '" />',
    '<link rel="alternate" hreflang="ar-OM" href="' + arabic + '" />',
    '<link rel="alternate" hreflang="x-default" href="' + english + '" />'
  ].join("");
  return html.replace("</head>", alternates + "</head>");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (request.method !== "GET" || !contentType.includes("text/html")) return response;
    const pathname = url.pathname.replace(/\\/$/, "") || "/";
    const route = ROUTES[pathname];
    const html = withSeo(await response.text(), pathname, route);
    const headers = new Headers(response.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    headers.set("cache-control", "public, max-age=0, s-maxage=300");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  }
};

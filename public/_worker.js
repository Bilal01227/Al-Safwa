const SITE = "https://alsafwaoman.com";
const ROUTES = {
  "/products/chicago-pneumatic-screwdrivers-cp2612": {
    title: "Chicago Pneumatic CP2612 Screwdriver | Al Safwa Trading",
    description: "Explore the Chicago Pneumatic CP2612 screwdriver listed by Al Safwa Trading in Oman. Contact our team to confirm specifications, availability and quotation.",
    en: "/products/chicago-pneumatic-screwdrivers-cp2612",
    ar: "/ar/products/chicago-pneumatic-screwdrivers-cp2612"
  },
  "/ar/brands/american-safety": {
    title: "أمريكان سيفتي | العلامات التجارية | الصفوة للتجارة",
    description: "تعرّف على منتجات American Safety المدرجة لدى الصفوة للتجارة في سلطنة عُمان. تواصل معنا لتأكيد المنتجات والتوفر وطلب عرض سعر.",
    en: "/brands/american-safety",
    ar: "/ar/brands/american-safety"
  },
  "/ar/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913": {
    title: "Makita Reversible Glue Joint Router Bit D-48913 | الصفوة للتجارة",
    description: "تفاصيل لقمة راوتر Makita D-48913 لدى الصفوة للتجارة في سلطنة عُمان. يرجى التواصل لتأكيد المواصفات والتوفر وطلب عرض سعر.",
    en: "/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913",
    ar: "/ar/products/makita-makita-router-bit-reversible-glue-joint-bit-straight-profile-d-48913"
  },
  "/products/makita-cordless-percussion-driver-drill-dhp484": {
    title: "Makita DHP484 Cordless Percussion Driver Drill | Al Safwa Trading",
    description: "View the Makita DHP484 cordless percussion driver drill listed by Al Safwa Trading in Oman. Contact us to verify specifications, availability and pricing.",
    en: "/products/makita-cordless-percussion-driver-drill-dhp484",
    ar: "/ar/products/makita-cordless-percussion-driver-drill-dhp484"
  },
  "/products/makita-80v-40v-40v-max-vc003gl": {
    title: "Makita VC003GL 80V/40V Max | Al Safwa Trading",
    description: "Explore the Makita VC003GL listed by Al Safwa Trading in Oman. Contact our team to confirm the exact configuration, specifications and availability.",
    en: "/products/makita-80v-40v-40v-max-vc003gl",
    ar: "/ar/products/makita-80v-40v-40v-max-vc003gl"
  },
  "/products/makita-makita-router-bit-v-groove-bit-d-68177": {
    title: "Makita V-Groove Router Bit D-68177 | Al Safwa Trading",
    description: "View the Makita D-68177 V-groove router bit listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and quotation.",
    en: "/products/makita-makita-router-bit-v-groove-bit-d-68177",
    ar: "/ar/products/makita-makita-router-bit-v-groove-bit-d-68177"
  },
  "/products/makita-cordless-finishing-sander-dbo380": {
    title: "Makita DBO380 Cordless Finishing Sander | Al Safwa Trading",
    description: "Explore the Makita DBO380 cordless finishing sander listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and pricing.",
    en: "/products/makita-cordless-finishing-sander-dbo380",
    ar: "/ar/products/makita-cordless-finishing-sander-dbo380"
  },
  "/products/chicago-pneumatic-percussive-tools-cp7165k": {
    title: "Chicago Pneumatic CP7165K Percussive Tool | Al Safwa Trading",
    description: "View the Chicago Pneumatic CP7165K percussive tool listed by Al Safwa Trading in Oman. Contact our team for specifications, availability and a quotation.",
    en: "/products/chicago-pneumatic-percussive-tools-cp7165k",
    ar: "/ar/products/chicago-pneumatic-percussive-tools-cp7165k"
  },
  "/products/makita-cordless-angle-grinder-dga452": {
    title: "Makita DGA452 Cordless Angle Grinder | Al Safwa Trading",
    description: "Explore the Makita DGA452 cordless angle grinder listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and pricing.",
    en: "/products/makita-cordless-angle-grinder-dga452",
    ar: "/ar/products/makita-cordless-angle-grinder-dga452"
  },
  "/products/chicago-pneumatic-angle-grinders-cp3450-12aa5": {
    title: "Chicago Pneumatic CP3450-12AA5 Angle Grinder | Al Safwa Trading",
    description: "View the Chicago Pneumatic CP3450-12AA5 angle grinder listed by Al Safwa Trading in Oman. Contact our team to confirm specifications and availability.",
    en: "/products/chicago-pneumatic-angle-grinders-cp3450-12aa5",
    ar: "/ar/products/chicago-pneumatic-angle-grinders-cp3450-12aa5"
  },
  "/products/makita-4100nh-marble-cutter": {
    title: "Makita 4100NH Marble Cutter | Al Safwa Trading",
    description: "Explore the Makita 4100NH marble cutter listed by Al Safwa Trading in Oman. Contact us to confirm specifications, availability and quotation.",
    en: "/products/makita-4100nh-marble-cutter",
    ar: "/ar/products/makita-4100nh-marble-cutter"
  }
};

// Ensure both language versions receive a server-rendered self-canonical and
// reciprocal hreflang links, even when only one locale was in the GSC report.
for (const route of Object.values(ROUTES)) {
  if (!ROUTES[route.en]) ROUTES[route.en] = route;
  if (!ROUTES[route.ar]) ROUTES[route.ar] = route;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/$/, "") || "/";
    const route = ROUTES[pathname];
    const response = await env.ASSETS.fetch(request);
    if (!route || request.method !== "GET" || !(response.headers.get("content-type") || "").includes("text/html")) return response;

    const canonical = SITE + route[pathname.startsWith("/ar/") ? "ar" : "en"] + "/";
    const english = SITE + route.en + "/";
    const arabic = SITE + route.ar + "/";
    const tags = '<link rel="canonical" href="' + canonical + '">' +
      '<link rel="alternate" hreflang="en-OM" href="' + english + '">' +
      '<link rel="alternate" hreflang="ar-OM" href="' + arabic + '">' +
      '<link rel="alternate" hreflang="x-default" href="' + english + '">';

    return new HTMLRewriter()
      .on('link[rel="canonical"]', { element(element) { element.remove(); } })
      .on('link[rel="alternate"][hreflang]', { element(element) { element.remove(); } })
      .on("title", { element(element) { element.setInnerContent(route.title); } })
      .on('meta[name="description"]', { element(element) { element.setAttribute("content", route.description); } })
      .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", route.title); } })
      .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", route.description); } })
      .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", canonical); } })
      .on("head", { element(element) { element.append(tags, { html: true }); } })
      .transform(response);
  }
};

import { readdir, readFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const site = "https://alsafwaoman.com";
// Keep the English/Arabic storefront policy and crawler-visible HTML in sync from one reviewed source.
const returnPolicyContent = JSON.parse(await readFile("src/lib/returnPolicyContent.json", "utf8"));
const supabaseBuildUrl = String(process.env.VITE_SUPABASE_URL || "").trim();
const supabaseBuildKey = String(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();
let supabaseBuildHost = "";
let supabaseProjectRef = "";
try {
  const parsedSupabaseUrl = new URL(supabaseBuildUrl);
  if (parsedSupabaseUrl.protocol !== "https:" ||
      !parsedSupabaseUrl.hostname.endsWith(".supabase.co") ||
      parsedSupabaseUrl.hostname === "placeholder.supabase.co" ||
      !supabaseBuildKey ||
      supabaseBuildKey === "placeholder-key") {
    throw new Error("Supabase production configuration is missing or invalid.");
  }
  supabaseBuildHost = parsedSupabaseUrl.hostname;
  supabaseProjectRef = parsedSupabaseUrl.hostname.split(".")[0];
} catch (error) {
  throw new Error("Production page generation requires a valid VITE_SUPABASE_URL and publishable/anon key: " + String(error));
}
const businessSource = await readFile("src/lib/business.ts", "utf8");
function businessString(field) {
  const match = businessSource.match(new RegExp("^\\s*" + field + ":\\s*[\"']([^\"']*)[\"']", "m"));
  if (!match) throw new Error("Missing public business field in src/lib/business.ts: " + field);
  return match[1];
}
function businessNumber(field) {
  const match = businessSource.match(new RegExp("^\\s*" + field + ":\\s*(-?\\d+(?:\\.\\d+)?)", "m"));
  if (!match) throw new Error("Missing numeric business field in src/lib/business.ts: " + field);
  const value = Number(match[1]);
  if (!Number.isFinite(value)) throw new Error("Invalid numeric business field in src/lib/business.ts: " + field);
  return value;
}
const businessConfig = {
  googleRating: businessNumber("googleRating"),
  googleReviewCount: businessNumber("googleReviewCount"),
  googleReviewsCheckedOn: businessString("googleReviewsCheckedOn"),
  latitude: businessNumber("latitude"),
  longitude: businessNumber("longitude"),
  name: businessString("name"),
  country: businessString("country"),
  phone: businessString("phone"),
  whatsappNumber: businessString("whatsappNumber"),
  email: businessString("email"),
  addressLine1: businessString("addressLine1"),
  addressLine2: businessString("addressLine2"),
  hours: businessString("hours"),
  googleMapsUrl: businessString("googleMapsUrl"),
};
if (!businessConfig.name || !businessConfig.phone || !businessConfig.whatsappNumber ||
    !businessConfig.addressLine1 || !businessConfig.addressLine2) {
  throw new Error("Required public business contact fields are empty in src/lib/business.ts.");
}
const businessPhoneHref = "tel:" + businessConfig.phone.replace(/[^+\d]/g, "");
const businessWhatsAppHref = "https://wa.me/" + businessConfig.whatsappNumber.replace(/\D/g, "");
const businessAddress = [businessConfig.addressLine1, businessConfig.addressLine2].filter(Boolean).join(", ");
const faqContentSource = await readFile("src/lib/faqContent.ts", "utf8");
const faqContentMatch = faqContentSource.match(/export const faqContent = ([\s\S]*?) as const;\s*$/);
if (!faqContentMatch) throw new Error("Could not parse shared bilingual FAQ content.");
const faqContent = JSON.parse(faqContentMatch[1]);
const pages = new Map([
  ["/", ["Power Tools in Nizwa | Al Safwa Trading", "Power tools, industrial equipment, safety gear, motors and pumps in Nizwa, Oman. Al Safwa Trading provides equipment rental, repair and maintenance across Oman."]],
  ["/about", ["About Al Safwa Trading — Industrial Supply in Oman", "Learn about Al Safwa Trading, an Oman-based supplier of industrial tools, equipment and machinery operating from Nizwa, Sinaya. Explore product, rental, repair and maintenance enquiries."]],
  ["/faq", ["Industrial Equipment FAQs in Oman | Al Safwa Trading", "Answers about industrial equipment supply, power tools, machinery rental, spare parts, repairs and quotations from Al Safwa Trading in Nizwa, Oman."]],
  ["/return-policy", ["Returns & Refunds Policy | Al Safwa Trading Oman", "Clear returns, refunds, defective product, warranty and business-order guidance from Al Safwa Trading in Nizwa, Oman."]],
  ["/products", ["Power Tools & Industrial Equipment Catalogue in Nizwa, Oman — Al Safwa Trading", "Browse industrial power tools, safety equipment, motors, pumps and spare parts in Nizwa, Oman. Al Safwa Trading supplies contractors across the Sultanate."]],
  ["/brands", ["Industrial & Power Tool Brands in Oman — Al Safwa Trading", "Explore power tool and industrial equipment brands listed by Al Safwa Trading in Nizwa, Oman. Contact the shop to confirm model availability and request a quotation."]],
  ["/rental", ["Equipment Rental Enquiries in Nizwa, Oman — Al Safwa Trading", "Request an equipment rental quotation from Al Safwa Trading in Nizwa, Oman. Enquire about listed tools, generators, pumps, compressors and site equipment; exact models, sourcing, availability, delivery and rental terms are confirmed per request."]],
  ["/services", ["Industrial Equipment Repair & Maintenance in Nizwa, Oman — Al Safwa Trading", "Explore Nizwa-based repair, power-tool servicing, maintenance and spare-parts enquiries from Al Safwa Trading. Site visits elsewhere in Oman are subject to scope, location and availability confirmation."]],
  ["/repair", ["Equipment Repair Enquiries in Nizwa, Oman — Al Safwa Trading", "Request power-tool and industrial-equipment repair from Al Safwa Trading in Nizwa, Oman. Send the exact model, fault and site location; the assessment route and quotation are confirmed before work begins."]],
  ["/request-quote", ["Request an Industrial Equipment Quote in Oman — Al Safwa Trading", "Request pricing for industrial tools, machinery, rental and spare parts from Al Safwa Trading in Nizwa, Oman. Prices are confirmed per enquiry."]],
  ["/contact", ["Contact Al Safwa Trading — Nizwa, Sinaya, Oman", "Contact Al Safwa Trading in Nizwa, Al Dakhiliyah, Oman by phone or WhatsApp, or open the verified Google Maps shop location for product, rental and repair enquiries."]],
  ["/catalogue-qr", ["Product Catalogue QR Code — Al Safwa Trading Nizwa, Oman", "Download or print the Al Safwa Trading product catalogue QR code in Nizwa, Oman. Share the live tools and equipment catalogue with customers and request a quotation."]],
  ["/industrial-tools-nizwa", ["Industrial Tools & Equipment in Nizwa & Nizwa Industrial Estate — Al Safwa Trading", "Find industrial tools and equipment listed by Al Safwa Trading in Nizwa, Sinaya, Oman, with supply enquiries for Nizwa Industrial Estate and Al Dakhiliyah projects. Browse power tools, hand tools, safety equipment, motors, pumps and spare parts, then request a quotation."]],
  ["/compliance", ["Vendor Onboarding & Supplier Registration in Oman | Al Safwa Trading", "Request current company registration and VAT documentation, supplier onboarding information, corporate LPO details and secure vendor-pack documents from Al Safwa Trading in Nizwa, Oman."]],
  ["/sectors/mep-contractors", ["MEP & Construction Supply in Oman | Al Safwa Trading", "Project supply enquiries for MEP, electrical, mechanical, plumbing and civil contractors in Oman. Submit a BOQ for power tools, site equipment, PPE, pumps, motors and spare parts." ]],
  ["/sectors/oil-gas", ["Oil, Gas & Industrial Maintenance Supply in Oman | Al Safwa Trading", "Industrial maintenance and MRO supply enquiries for Oman energy, oil and gas subcontractors. Request exact-model tools, safety equipment, pumps, motors, generators, spare parts and BOQ review. JSRS and operator approval status must be independently confirmed." ]],
  ["/locations/duqm", ["Industrial Supply for Duqm & SEZAD | Al Safwa Trading Oman", "Request industrial tools, contractor equipment, PPE, pumps, motors and maintenance supplies for Duqm projects. Lead times, transport and availability are confirmed per quotation from the Nizwa base." ]],
  ["/locations/sohar", ["Industrial Supply for Sohar & Sohar Freezone | Al Safwa Trading Oman", "Submit industrial, workshop and contractor supply requirements for Sohar and Sohar Freezone. Product availability, freight, site access and delivery times are confirmed per project quotation." ]],
  ["/locations/muscat", ["Industrial Supply for Muscat, Ghala & Rusayl | Al Safwa Trading Oman", "Request industrial tools, safety products, motors, pumps, generators and MRO supply for Muscat, Ghala and Rusayl. Al Safwa reviews requirements from its Nizwa base and confirms transport and lead times per order." ]],
  ["/ar", ["الصفوة للتجارة | الأدوات والمعدات والآلات الصناعية في عُمان", "الصفوة للتجارة في الصناعية، نزوى، سلطنة عُمان: توريد الأدوات والمعدات الصناعية ومستلزمات السلامة والمحركات والمضخات، مع خيارات التأجير والإصلاح والصيانة."]],
]);

async function collectTs(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) files.push(...await collectTs(full));
    else if (item.isFile() && item.name.endsWith(".ts")) files.push(full);
  }
  return files;
}
async function collectSlugs(dir) {
  const slugs = new Set();
  for (const file of await collectTs(dir)) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(/\bslug\s*:\s*["']([A-Za-z0-9-]+)["']/g)) slugs.add(match[1]);
  }
  return slugs;
}
async function collectOneFile(file) {
  const source = await readFile(file, "utf8");
  return new Set(Array.from(source.matchAll(/\bslug\s*:\s*["']([A-Za-z0-9-]+)["']/g), (match) => match[1]));
}
async function fetchSlugs(table) {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error('Supabase URL and publishable key are required for complete sitemap generation.');
  const result = [];
  for (let offset = 0; offset < 10000; offset += 250) {
    const url = new URL(base.replace(/\/$/, "") + "/rest/v1/" + table);
    url.searchParams.set("select", "slug");
    url.searchParams.set("active", "eq.true");
    url.searchParams.set("limit", "250");
    url.searchParams.set("offset", String(offset));
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(table + " HTTP " + response.status);
    const rows = await response.json();
    result.push(...rows.map((row) => row.slug).filter((slug) => typeof slug === "string" && /^[A-Za-z0-9-]+$/.test(slug)));
    if (rows.length < 250) break;
  }
  return result;
}

async function fetchProductRecords() {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("Supabase credentials are required for product metadata generation.");
  const records = [];
  for (let offset = 0; ; offset += 250) {
    const url = new URL(base.replace(/\/$/, "") + "/rest/v1/products");
    url.searchParams.set("select", "id,slug,name,brand_id,category_id,subcategory_id,model_number,sku,short_description,full_description,specifications,name_ar,description_ar,specifications_ar,faq_en,faq_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,price,currency,price_type,availability_status,verified,source_url,source_company");
    url.searchParams.set("active", "eq.true");
    url.searchParams.set("limit", "250");
    url.searchParams.set("offset", String(offset));
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key, Accept: "application/json" },
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) throw new Error("Product metadata HTTP " + response.status);
    const rows = await response.json();
    records.push(...rows.filter((row) => typeof row.slug === "string" && /^[A-Za-z0-9-]+$/.test(row.slug)));
    if (rows.length < 250) break;
  }
  return records;
}

async function fetchReferenceRows(table, select) {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("Supabase credentials are required for catalogue page generation.");
  const result = [];
  for (let offset = 0; ; offset += 1000) {
    const url = new URL(base.replace(/\/$/, "") + "/rest/v1/" + table);
    url.searchParams.set("select", select);
    url.searchParams.set("limit", "1000");
    url.searchParams.set("offset", String(offset));
    if (table !== "product_images") url.searchParams.set("active", "eq.true");
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key, Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(table + " HTTP " + response.status);
    const rows = await response.json();
    result.push(...rows);
    if (rows.length < 1000) break;
  }
  return result;
}

const humanize = (slug) => slug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
const brands = new Set();
const services = await collectOneFile("src/lib/data/services.ts");
const products = new Set();
for (const [table, target] of [["brands", brands], ["products", products]]) {
  try {
    for (const slug of await fetchSlugs(table)) target.add(slug);
    console.log("Loaded active " + table + " slugs.");
  } catch (error) {
    throw new Error("Could not fetch complete " + table + " slugs; refusing to publish an incomplete sitemap: " + error.message);
  }
}
for (const slug of brands) {
  if (slug.toLowerCase() === "makita") {
    pages.set("/brands/" + slug, [
      "Makita Power Tools in Nizwa, Oman | Al Safwa Trading",
      "Browse listed Makita power tools and models from Al Safwa Trading in Nizwa, Oman. Send the model number and quantity for a quotation; pricing and availability are confirmed per enquiry.",
    ]);
  } else {
    pages.set("/brands/" + slug, [humanize(slug) + " Products — Al Safwa Trading, Nizwa Oman", humanize(slug) + " products supplied by Al Safwa Trading in Nizwa, Oman. Contact us for a quotation and current availability."]);
  }
}
for (const slug of services) pages.set("/services/" + slug, [humanize(slug) + " — Al Safwa Trading Oman", humanize(slug) + " and industrial equipment services arranged by Al Safwa Trading in Oman."]);
const productRecords = await fetchProductRecords();
const incompleteDescriptions = productRecords.filter((record) => !String(record.short_description || '').trim() || !String(record.full_description || '').trim());
if (incompleteDescriptions.length) {
  throw new Error('Refusing to publish product pages with missing catalogue descriptions: ' + incompleteDescriptions.map((record) => record.slug).join(', '));
}

const [brandRecords, categoryRecords, productImageRecords] = await Promise.all([
  fetchReferenceRows("brands", "id,name,slug,description,logo_path,name_ar,description_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar"),
  fetchReferenceRows("categories", "id,name,slug,parent_id,description,blurb,seo_title,seo_description,name_ar,description_ar,blurb_ar,seo_title_ar,seo_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar"),
  fetchReferenceRows("product_images", "product_id,storage_path,is_primary,sort_order"),
]);
const productBySlug = new Map(productRecords.map((record) => [String(record.slug).toLowerCase(), record]));
const brandById = new Map(brandRecords.map((record) => [record.id, record]));
const brandBySlug = new Map(brandRecords.map((record) => [String(record.slug).toLowerCase(), record]));
const categoryById = new Map(categoryRecords.map((record) => [record.id, record]));
const categoryBySlug = new Map(categoryRecords.map((record) => [String(record.slug).toLowerCase(), record]));

function hasSubstantiveCatalogueText(value, minimumLength) {
  const text = cleanText(value);
  if (text.length < minimumLength) return false;
  const opening = text.slice(0, 340);
  const boilerplateLead = [
    /^product listing for equipment supply in oman/i,
    /^.{0,140}is listed in the al safwa trading catalogue for customers sourcing/i,
    /^product specifications should be confirmed against the exact manufacturer model/i,
    /^contact al safwa trading for exact specifications, quotation and availability/i,
    /^.{0,120}listed under catalogue code/i,
  ];
  return !boilerplateLead.some((pattern) => pattern.test(opening));
}

function hasArabicProductTranslation(record) {
  return Boolean(
    cleanText(record.name_ar) &&
    cleanText(record.description_ar) &&
    cleanText(record.meta_title_ar) &&
    cleanText(record.meta_description_ar)
  );
}
function hasArabicCollectionTranslation(record, isBrand) {
  // Arabic collection copy is assembled from active catalogue records below.
  // Empty collections stay accessible but are not indexable.
  return Boolean(record && collectionProductCount(record, isBrand) > 0);
}
function collectionProductCount(record, isBrand) {
  return productRecords.filter((product) => isBrand
    ? product.brand_id === record.id
    : product.category_id === record.id || product.subcategory_id === record.id
  ).length;
}

// Active catalogue records remain discoverable. Completeness is improved in
// the source data and on-page content; a short import is not a reason to hide
// a live product or a collection with products from search engines.
function isRouteIndexable(route) {
  const normalized = String(route || "/").toLowerCase().replace(/\/+$/, "") || "/";
  if (/^\/(?:ar\/)?request-quote(?:\/|$)/i.test(normalized)) return false;
  const product = normalized.match(/^\/(ar\/)?products\/([a-z0-9-]+)$/);
  if (product) {
    const record = productBySlug.get(product[2].toLowerCase());
    if (!record) return false;
    // Arabic product pages are indexable only when their complete Arabic
    // translation is present; otherwise keep the generated route noindex.
    return !product[1] || hasArabicProductTranslation(record);
  }
  const collection = normalized.match(/^\/(ar\/)?(brands|categories)\/([a-z0-9-]+)$/);
  if (collection) {
    const isBrand = collection[2] === "brands";
    const record = isBrand
      ? brandBySlug.get(collection[3].toLowerCase())
      : categoryBySlug.get(collection[3].toLowerCase());
    if (!record || collectionProductCount(record, isBrand) <= 0) return false;
    return !collection[1] || hasArabicCollectionTranslation(record, isBrand);
  }
  return true;
}

for (const record of brandRecords) {
  const route = "/brands/" + String(record.slug).toLowerCase();
  const brandName = String(record.name || humanize(record.slug));
  pages.set(route, [
    brandName + " Tools & Equipment in Oman | Al Safwa Trading",
    "Browse " + brandName + " tools and equipment listed by Al Safwa Trading in Nizwa, Oman. Send the exact model, quantity and delivery location for a quotation; current availability and delivery timing are confirmed per enquiry.",
  ]);
}
for (const record of categoryRecords) {
  const route = "/categories/" + String(record.slug).toLowerCase();
  const categoryName = String(record.name || humanize(record.slug));
  pages.set(route, [
    record.seo_title || (categoryName + " in Oman — " + businessConfig.name),
    String(record.seo_description || record.blurb || record.description || (categoryName + " listed by " + businessConfig.name + " in Nizwa, Oman. Contact us to confirm models and availability.")),
  ]);
}
pages.set("/categories", [
  "Industrial Product Categories in Oman | " + businessConfig.name,
  "Browse the product categories listed by " + businessConfig.name + " in Nizwa, Oman, including power tools, generators, pumps, safety equipment, hand tools and spare parts.",
]);
pages.set("/ar/categories", [
  "فئات الأدوات والمعدات الصناعية في عُمان | " + businessConfig.name,
  "تصفح فئات المنتجات المدرجة لدى " + businessConfig.name + " في نزوى، سلطنة عُمان، بما في ذلك الأدوات الكهربائية والمولدات والمضخات ومعدات السلامة والعدد اليدوية وقطع الغيار.",
]);
productImageRecords.sort((a, b) =>
  Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) ||
  Number(a.sort_order || 0) - Number(b.sort_order || 0)
);
const imageByProductId = new Map();
for (const image of productImageRecords) {
  if (!imageByProductId.has(image.product_id)) imageByProductId.set(image.product_id, image);
}
const arabicCategoryMap = {
  "Agricultural Equipment": "المعدات الزراعية", "Air Compressors": "ضواغط الهواء",
  "Angle Grinders": "الجلاخات الزاوية", "Circular Saws": "المناشير الدائرية",
  "Cleaning Equipment": "معدات التنظيف", "Cleaning Tools & Equipment": "أدوات ومعدات التنظيف",
  "Concrete & Metal Cutting Tools": "أدوات قطع الخرسانة والمعادن",
  "Concrete Drilling / Demolition": "معدات حفر الخرسانة والهدم", "Cutting & Grinding": "معدات القطع والجلخ",
  "Die Grinders": "الجلاخات المستقيمة", "Diesel Pumps": "مضخات الديزل",
  "Drilling / Fixing": "معدات الحفر والتثبيت", "Drills": "المثاقب",
  "Ear Protection": "معدات حماية السمع", "Electric Motors & Drives": "المحركات الكهربائية وأنظمة القيادة",
  "Electrical Equipment": "المعدات الكهربائية", "Eye Protection": "معدات حماية العين",
  "Fall Protection": "معدات الوقاية من السقوط", "Generators": "المولدات الكهربائية",
  "Gloves": "القفازات الواقية", "Grinders": "الجلاخات", "Grinding": "معدات الجلخ",
  "Hammers": "المطارق", "Hand Tools": "الأدوات اليدوية", "Heat Guns": "مسدسات الهواء الساخن",
  "Heat Guns & Laser Tools": "مسدسات الحرارة وأدوات الليزر", "Heavy Machinery": "الآلات الثقيلة",
  "Helmets": "خوذات السلامة", "High-Vis Vests": "سترات السلامة عالية الوضوح",
  "Impact Wrenches": "مفاتيح الربط بالصدمات", "Industrial Equipment": "المعدات الصناعية",
  "Jigsaws": "مناشير الأركت", "Jobsite Tool": "أدوات مواقع العمل", "Jobsite Tools": "أدوات مواقع العمل",
  "Lifting & Material Handling": "معدات الرفع ومناولة المواد", "Makita Power Tools": "أدوات ماكيتا الكهربائية",
  "Measuring & Testing": "أجهزة القياس والاختبار", "Mixing & Stirring Tools": "أدوات الخلط والتحريك",
  "Motors & Pumps": "المحركات والمضخات", "Multi-Tools & Multi-Cutters": "الأدوات متعددة الوظائف والقواطع",
  "Nailers & Staplers": "مسدسات المسامير والدباسات", "Outdoor Power Equipment": "معدات الطاقة الخارجية",
  "Percussive Tools": "الأدوات الطرقية", "Pliers": "الكماشات",
  "Power Tool Batteries & Chargers": "بطاريات وشواحن الأدوات الكهربائية",
  "Power Tool Combo Kits": "أطقم الأدوات الكهربائية", "Power Tools": "الأدوات الكهربائية",
  "Pressure Pumps": "مضخات الضغط", "Pumps": "المضخات", "Ratchet Wrenches": "مفاتيح السقاطة",
  "Respiratory": "معدات حماية الجهاز التنفسي", "Rotary Hammers": "المطارق الدوارة",
  "Router Bits": "ريش أجهزة التوجيه", "Routers & Planers": "أجهزة التوجيه والتسوية",
  "Safety Equipment": "معدات السلامة", "Safety Shoes": "أحذية السلامة",
  "Sanders": "أجهزة الصنفرة", "Sanding / Polishing": "معدات الصنفرة والتلميع",
  "Sawing": "معدات النشر والقطع", "Screwdrivers": "مفكات البراغي",
  "Sewage & Wastewater Pumps": "مضخات الصرف الصحي ومياه الصرف", "Spare Parts": "قطع الغيار",
  "Speciality Tools": "الأدوات المتخصصة", "Specialty Tools": "الأدوات المتخصصة",
  "Torque Wrenches": "مفاتيح عزم الدوران", "Water Pumps": "مضخات المياه",
  "Welding Equipment": "معدات اللحام", "Wrenches": "مفاتيح الربط",
};
const arabicBrandTranslations = {
  "American Safety": "أمريكان سيفتي", "Atlas Copco": "أطلس كوبكو", "Baudouin": "باودوان",
  "Bosch": "بوش", "Caterpillar (CAT)": "كاتربيلر (CAT)", "Chicago Pneumatic": "شيكاغو بنوماتيك",
  "Cummins": "كمينز", "Dalilee": "دليلي", "DEUTZ": "ديوتز", "DeWalt": "ديوالت",
  "Dongcheng": "دونغتشنغ", "FG Wilson": "إف جي ويلسون", "Generac": "جينيراك", "Genmac": "جينماك",
  "Haible Export": "هايبِل إكسبورت", "Ideal": "آيديال", "Imperial": "إمبيريال", "Ingco": "إنكو",
  "Kirloskar": "كيرلوسكار", "Kohler / SDMO": "كوهلر / SDMO", "Makita": "ماكيتا",
  "Mitsubishi": "ميتسوبيشي", "MTU": "إم تي يو", "Multi-fit": "متعدد التوافق",
  "Perkins": "بيركنز", "Prakash": "براكاش", "Stanley": "ستانلي", "Texmo Motors": "تكسمو للمحركات",
  "Volvo Penta": "فولفو بنتا", "Wärtsilä": "فيرتسيلا",
};
const arabicCategoryGuides = {
  "Generators": "قبل اختيار المولد، حدّد الحمل المستمر وأعلى حمل لحظي وتيار بدء المحركات، ثم قارن القدرة الفعلية بالكيلوواط والكيلو فولت أمبير. تحقّق من تصنيف التشغيل الأساسي أو الاحتياطي، والجهد والطور والتردد 50/60 Hz ونظام الوقود والتبريد ولوحة التحكم وبيئة التركيب. لا تفترض أن قيمة kVA وحدها تحدد ملاءمة المولد.",
  "Power Tools": "ابدأ بتحديد مادة العمل وطبيعة المهمة ومدة التشغيل. راجع القدرة أو منصة البطارية، والسرعة والعزم، وسعة الأداة، وواجهة الملحقات والوزن. يجب أن يتوافق القرص أو الريشة أو الشفرة مع طراز الأداة وحدود السرعة المحددة من الشركة المصنّعة.",
  "Motors & Pumps": "اختيار المضخة يعتمد على معدل التدفق والرفع الكلي وطبيعة السائل، وليس القدرة الاسمية للمحرك وحدها. راجع منحنى المضخة وفواقد الأنابيب ودرجة الحرارة والمواد والأختام، ثم طابق الجهد والطور والتردد والحماية مع موقع التشغيل.",
  "Water Pumps": "حدّد معدل التدفق والرفع الكلي، بما يشمل الارتفاع وفواقد الأنابيب والصمامات. تحقّق من مصدر المياه ووجود الرمل أو الشوائب ودرجة الحرارة، ومن كون المضخة غاطسة أو سطحية ومتطلبات التحضير والحماية من التشغيل الجاف.",
  "Pumps": "حدّد نوع السائل ودرجة حرارته ولزوجته والمواد الصلبة الموجودة فيه، ثم احسب التدفق والرفع المطلوبين. طابق منحنى الأداء والمواد والأختام وظروف السحب مع الاستخدام الفعلي.",
  "Cutting & Grinding": "طابق القرص أو الشفرة مع مادة العمل ونوع العملية وقطر الملحق وفتحة التثبيت والسرعة القصوى المسموح بها. يجب ألا تقل سرعة الملحق المعتمدة عن سرعة الأداة، ويجب استخدام الواقي والملحق المخصص للعملية.",
  "Drilling / Fixing": "راجع مادة السطح وقطر الثقب وعمقه ونوع المثقاب وواجهة التثبيت. تختلف أنظمة SDS-Plus وSDS-Max والظرف العادي، ويجب مطابقة الريشة أو الإزميل مع حامل الأداة وتعليمات نظام التثبيت.",
  "Concrete Drilling / Demolition": "حدّد نوع الخرسانة ووجود التسليح وقطر الثقب وعمقه وطريقة التثبيت. راجع طاقة الطرق وسعة الحفر ونوع حامل SDS، ومتطلبات التبريد أو شفط الغبار والملحقات المرفقة قبل اعتماد الأداة.",
  "Air Compressors": "قارن تدفق الهواء الفعلي عند ضغط التشغيل المطلوب، لا سعة الخزان وحدها. تحقّق من ضغط التشغيل والقدرة ودورة العمل وجودة الهواء والتجفيف والتصريف ومتطلبات التغذية الكهربائية.",
  "Safety Equipment": "اختَر معدات الوقاية بحسب الخطر المحدد ومكان العمل ومعايير المشروع. طابق نوع الحماية والمقاس والفئة أو التصنيف المعتمد، وتحقق من تعليمات الاستخدام والاستبدال والتوافق مع بقية معدات الوقاية.",
  "Welding Equipment": "راجع نوع عملية اللحام والمواد وسماكتها ودورة التشغيل والتيار المطلوب. تحقّق من التغذية الكهربائية والملحقات وأقطاب اللحام أو السلك والتهوية ومعدات الوقاية المناسبة.",
  "Spare Parts": "لتحديد قطعة الغيار بصورة صحيحة، أرسل اسم الشركة ورقم الطراز والرقم التسلسلي ورقم القطعة الأصلي وصورة واضحة للوحة البيانات والقطعة القديمة. قد تتشابه القطع شكلياً لكنها تختلف حسب إصدار التصنيع أو الأبعاد أو التوصيلات.",
  "Cleaning Equipment": "حدّد نوع السطح والأوساخ وطريقة التنظيف المطلوبة. راجع ضغط التشغيل وتدفق المياه أو الهواء والقدرة وملحقات الرش أو الشفط ومتطلبات مصدر المياه والطاقة، مع مراعاة حساسية السطح.",
  "Measuring & Testing": "تحقّق من نطاق القياس والدقة المطلوبة ونوع الإشارة أو المادة المقاسة وظروف الموقع. راجع المعايرة والملحقات والبطارية وحدود التشغيل قبل استخدام الجهاز لاتخاذ قرار فني.",
  "Heavy Machinery": "قارن سعة المعدة مع طبيعة المهمة وساعات التشغيل والموقع. راجع الأبعاد والوزن ومتطلبات النقل والرفع والطاقة والصيانة وإمكانية الوصول إلى موقع العمل، ولا تعتمد على الاسم التجاري وحده.",
  "Outdoor Power Equipment": "حدّد نوع العمل والمساحة والظروف الخارجية، ثم راجع مصدر الطاقة والمحرك أو البطارية وعرض العمل ونظام القطع والملحقات والوزن. تحقّق من متطلبات الصيانة والوقاية والضوضاء قبل الاستخدام.",
  "Hand Tools": "طابق الأداة مع نوع المثبت أو المادة ومقدار العزم المطلوب. راجع المقاس وشكل الرأس والخامة وطول المقبض وحدود الاستخدام، واستخدم أداة بقياس مطابق لتجنب تلف المثبت أو القطعة.",
  "Lifting & Material Handling": "راجع الحمولة التشغيلية المسموح بها وارتفاع الرفع وطريقة التثبيت ومسار الحركة. تحقّق من حالة نقاط الرفع والفرامل والملحقات والفحص الدوري، ولا تتجاوز تصنيف الحمولة المعتمد.",
};
function arabicBrandName(recordOrName) {
  const name = typeof recordOrName === "string" ? recordOrName : recordOrName?.name;
  const stored = typeof recordOrName === "object" ? recordOrName?.name_ar : "";
  return cleanText(stored || arabicBrandTranslations[name] || name || "العلامة التجارية");
}
const arabicProductTerms = [
  [/diesel generator engine/gi, "محرك مولد ديزل"],
  [/generator engine/gi, "محرك مولد"],
  [/engine generator/gi, "محرك مولد"],
  [/diesel engine/gi, "محرك ديزل"],
  [/gas engine/gi, "محرك غاز"],
  [/diesel generator set/gi, "مجموعة توليد ديزل"],
  [/industrial generator/gi, "مولد صناعي"],
  [/generator set/gi, "مجموعة توليد كهرباء"],
  [/diesel generator/gi, "مولد ديزل"],
  [/generator/gi, "مولد كهربائي"],
  [/electric power engine/gi, "محرك لتوليد الطاقة الكهربائية"],
  [/engine/gi, "محرك"],
  [/submersible pump/gi, "مضخة غاطسة"],
  [/borewell/gi, "مضخة آبار عميقة"],
  [/water pump/gi, "مضخة مياه"],
  [/pump/gi, "مضخة"],
  [/jig saw/gi, "منشار أركت"],
  [/angle grinder/gi, "جلاخة زاوية"],
  [/rotary hammer/gi, "مطرقة دورانية"],
  [/hammer drill/gi, "مثقاب طرقي"],
  [/impact wrench/gi, "مفتاح ربط بالصدمات"],
  [/impact driver/gi, "مفك صدمات"],
  [/electric drill/gi, "مثقاب كهربائي"],
  [/circular saw/gi, "منشار دائري"],
  [/mitre saw/gi, "منشار زاوية"],
  [/chainsaw/gi, "منشار سلسلة"],
  [/chain saw/gi, "منشار سلسلة"],
  [/vacuum cleaner/gi, "مكنسة كهربائية"],
  [/air compressor/gi, "ضاغط هواء"],
  [/compressor/gi, "ضاغط"],
  [/welding machine/gi, "آلة لحام"],
  [/spray gun/gi, "مسدس رش"],
  [/power tool/gi, "أداة كهربائية"],
  [/safety helmet/gi, "خوذة سلامة"],
  [/gloves/gi, "قفازات"],
  [/cordless/gi, "لاسلكي"],
  [/electric pressure washer/gi, "غسالة ضغط كهربائية"],
  [/pressure washer/gi, "غسالة ضغط"],
  [/portable slab cutter/gi, "آلة قص البلاطات المحمولة"],
  [/ring saw/gi, "منشار حلقي"],
  [/cordless drill/gi, "مثقاب لاسلكي"],
  [/cordless blower/gi, "منفاخ لاسلكي"],
  [/diesel pump/gi, "مضخة ديزل"],
  [/air compressor/gi, "ضاغط هواء"],
  [/torque wrench/gi, "مفتاح عزم الدوران"],
  [/safety shoes/gi, "أحذية سلامة"],
  [/safety helmet/gi, "خوذة سلامة"],
  [/welding machine/gi, "آلة لحام"],
  [/router bit/gi, "ريشة راوتر"],
];
const arabicSpecLabels = {
  "model / sku": "رقم الطراز / رمز المنتج",
  "model": "رقم الطراز",
  "manufacturer": "الشركة المصنعة",
  "manufacturer category": "فئة الشركة المصنعة",
  "manufacturer description": "وصف الشركة المصنعة",
  "published technical details": "البيانات الفنية المنشورة",
  "product_family": "فئة المنتج",
  "source": "المصدر المرجعي",
  "application": "الاستخدام",
  "emissions": "الانبعاثات",
  "gross_mechanical_output_kwm": "القدرة الميكانيكية الإجمالية (kWm)",
  "typical_electrical_output_kva": "القدرة الكهربائية النموذجية (kVA)",
  "voltage": "الجهد الكهربائي",
  "input power": "قدرة الإدخال",
  "cutting capacity": "سعة القطع",
  "wood": "الخشب",
  "steel": "الفولاذ",
  "no-load speed": "سرعة الدوران دون حمل",
  "frequency": "التردد",
  "power": "القدرة",
  "product type": "نوع المنتج",
  "product_type": "نوع المنتج",
  "rated power": "القدرة المقننة",
  "rated input power": "قدرة الإدخال المقننة",
  "input_power": "قدرة الإدخال",
  "electrical phase": "عدد الأطوار",
  "phase": "الطور",
  "connection size": "مقاس التوصيل",
  "disc_diameter": "قطر قرص القطع",
  "max_drilling_capacity": "أقصى سعة للحفر",
  "no_load_speed": "سرعة الدوران دون حمل",
  "rated speed": "السرعة المقننة",
  "rated_speed": "السرعة المقننة",
  "fuel": "نوع الوقود",
  "power factor": "معامل القدرة",
  "prime output": "قدرة التشغيل الأساسي",
  "standby output": "قدرة الاستعداد",
  "net weight": "الوزن الصافي",
  "weight": "الوزن",
  "dimensions": "الأبعاد",
  "battery platform": "منصة البطارية",
  "battery_platform": "منصة البطارية",
  "blade diameter": "قطر الشفرة",
  "maximum drilling capacity": "أقصى سعة للحفر",
  "rated voltage": "الجهد المقنن",
  "rated_voltage": "الجهد المقنن",
  "cooling": "نظام التبريد",
  "cooling_system": "نظام التبريد",
  "displacement": "السعة اللترية",
  "displacement_litres": "السعة اللترية",
  "cylinder_count": "عدد الأسطوانات",
  "cylinder_arrangement": "ترتيب الأسطوانات",
  "bore_mm": "قطر الأسطوانة (مم)",
  "stroke_mm": "شوط المكبس (مم)",
  "maximum airflow": "أقصى تدفق للهواء",
  "maximum sealed suction": "أقصى شفط محكم",
  "head range": "نطاق الرفع",
  "delivery size": "مقاس مخرج التصريف",
  "number of stages": "عدد المراحل",
  "insulation": "فئة العزل",
  "control panel": "لوحة التحكم",
  "aspiration": "نظام السحب",
  "emissions": "الانبعاثات",
};
function cleanText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ").trim();
}
function htmlEscape(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function cleanVisibleProductText(value) {
  return cleanText(value)
    .replace(/real product photo not assigned yet/gi, "")
    .replace(/(?:^|[;|,])\s*(?:source|product_family|contact_for_availability)\s*[:=][^;|,]*/gi, "")
    .replace(/\b([A-Z][A-Za-z]{2,})(\s+\1\b)+/g, "$1")
    .replace(/\s+/g, " ").trim();
}

function normalizeInternalAnchorHrefs(html) {
  let normalized = html.replace(/(<a\b[^>]*\bhref=")(\/[^"#?]*)(?=")/gi, (match, prefix, pathname) => {
    if (pathname === "/" || pathname.endsWith("/") ||
        pathname.startsWith("/admin/") || pathname === "/403") return match;
    return prefix + pathname + "/";
  });
  normalized = normalized.replace(/<a\b(?=[^>]*\bhref="(?:https:\/\/alsafwaoman\.com)?\/(?:ar\/)?request-quote\/)([^>]*)>/gi, (tag, attributes) =>
    /\brel="/i.test(tag)
      ? tag.replace(/\brel="([^"]*)"/i, (_match, value) => 'rel="' + Array.from(new Set((value + " nofollow").trim().split(/\s+/))).join(" ") + '"')
      : '<a' + attributes + ' rel="nofollow">'
  );
  return normalized;
}
function productBrand(record) {
  return brandById.get(record.brand_id)?.name || "Al Safwa";
}
function stripTitleToken(value, token) {
  if (!token) return cleanText(value);
  const source = String(value || "");
  const index = source.toLowerCase().indexOf(String(token).toLowerCase());
  return index < 0 ? cleanText(source) : cleanText(source.slice(0, index) + " " + source.slice(index + String(token).length));
}
function truncateTitlePart(value, maximum) {
  const text = cleanText(value);
  if (maximum <= 0 || !text) return "";
  if (text.length <= maximum) return text;
  const candidate = text.slice(0, maximum).replace(/\s+\S*$/, "").trim();
  return candidate || text.slice(0, maximum).trim();
}
function productSeoTitle(record, arabic = false) {
  const brand = cleanText(productBrand(record));
  const model = cleanText(record.model_number || record.sku);
  let descriptor = arabic
    ? cleanText(arabicProductName(record))
    : cleanText(record.name || humanize(record.slug));
  descriptor = stripTitleToken(descriptor, brand);
  descriptor = stripTitleToken(descriptor, model);
  const suffix = arabic ? " | الصفوة" : " | Al Safwa";
  const fixedLength = brand.length + (model ? model.length + 1 : 0) + suffix.length;
  const descriptorBudget = Math.max(0, 60 - fixedLength - (descriptor ? 1 : 0));
  descriptor = truncateTitlePart(descriptor, descriptorBudget);
  const parts = arabic ? [descriptor, brand, model] : [brand, descriptor, model];
  let title = parts.filter(Boolean).join(" ") + suffix;
  if (title.length > 60) title = [brand, model].filter(Boolean).join(" ") + suffix;
  if (title.length > 60) title = truncateTitlePart([brand, model].filter(Boolean).join(" "), 60);
  return title.trim();
}
function productCategory(record) {
  const direct = categoryById.get(record.category_id);
  const parent = direct?.parent_id ? categoryById.get(direct.parent_id) : null;
  return parent || direct || categoryById.get(record.subcategory_id) || null;
}
function arabicCategoryName(categoryName) {
  return arabicCategoryMap[categoryName] || ("معدات " + cleanText(categoryName || "صناعية"));
}
function arabicCategoryGuide(categoryName) {
  return arabicCategoryGuides[categoryName] ||
    "راجع الاستخدام الفعلي ومادة العمل والسعة المطلوبة ومصدر الطاقة والأبعاد والملحقات المتوافقة. طابق رقم الطراز والمواصفات مع دليل الشركة المصنّعة وظروف موقع التشغيل قبل طلب عرض السعر.";
}
function arabicProductName(record) {
  if (String(record.name_ar || "").trim()) return cleanText(record.name_ar);
  const brandName = productBrand(record);
  let name = cleanText(record.name || humanize(record.slug));
  while (brandName && name.toLowerCase().startsWith(brandName.toLowerCase() + " ")) {
    name = name.slice(brandName.length).trim();
  }
  const original = name;
  for (const [pattern, replacement] of arabicProductTerms) name = name.replace(pattern, replacement);
  const category = productCategory(record);
  if (!/[\u0600-\u06FF]/.test(name) || name === original) {
    name = arabicCategoryName(category?.name) + " — " + original;
  }
  return name + " من " + arabicBrandName(brandName);
}
function arabicSpecLabel(label) {
  const key = cleanText(label).toLowerCase();
  const normalized = key.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return arabicSpecLabels[key] || arabicSpecLabels[normalized] ||
    ("تفصيل فني: " + cleanText(label));
}
function arabicSpecValue(value) {
  const raw = cleanText(value);
  const known = {
    "fuel optimised": "محسن لاستهلاك الوقود",
    "electric power generation": "توليد الطاقة الكهربائية",
    "diesel generators": "مولدات ديزل",
    "industrial stationary generators": "مولدات صناعية ثابتة",
    "jig saw": "منشار أركت",
    "wood": "الخشب",
    "steel": "الفولاذ",
    "in-line": "خطي",
    "counter-clockwise": "عكس اتجاه عقارب الساعة",
    "clockwise": "مع اتجاه عقارب الساعة",
    "single phase": "أحادي الطور",
    "three phase": "ثلاثي الطور",
    "electric pressure washer": "غسالة ضغط كهربائية",
    "pressure washer": "غسالة ضغط",
    "cordless": "لاسلكي",
    "diesel": "ديزل",
    "petrol": "بنزين",
    "gas": "غاز",
    "water cooled": "مبرد بالماء",
    "air cooled": "مبرد بالهواء",
    "open type": "مفتوح",
    "silent type": "هادئ",
  };
  return known[raw.toLowerCase()] || raw;
}
function specificationEntries(specifications) {
  const entries = [];
  const scalar = (value) => {
    if (value == null || typeof value === "boolean") return "";
    if (typeof value === "string" || typeof value === "number") return cleanText(value);
    return "";
  };
  const visit = (name, value) => {
    if (value == null) return;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item && typeof item === "object") {
          const itemName = item.name || item.propertyID || item.identifier || item.label;
          const itemValue = item.value ?? item.valueReference ?? item.description;
          if (itemName && itemValue != null && typeof itemValue !== "object") {
            visit(String(itemName), itemValue);
          } else {
            for (const [childName, childValue] of Object.entries(item)) {
              if (childName === "@type" || childName === "unitCode") continue;
              if (childName === "name" || childName === "value") continue;
              if (childValue != null && typeof childValue !== "object") visit(childName, childValue);
            }
          }
        }
      }
      return;
    }
    if (typeof value === "object") {
      const directValue = value.value ?? value.valueReference ?? value.description;
      if (directValue != null && typeof directValue !== "object") {
        visit(name, directValue);
        return;
      }
      for (const [childName, childValue] of Object.entries(value)) {
        if (childName !== "@type" && childName !== "unitCode") visit(childName, childValue);
      }
      return;
    }
    const text = scalar(value);
    const label = cleanText(name);
    if (label && text && entries.length < 24) entries.push([label, text]);
  };
  if (Array.isArray(specifications)) {
    visit("", specifications);
  } else if (specifications && typeof specifications === "object") {
    for (const [name, value] of Object.entries(specifications)) visit(name, value);
  }
  return entries;
}
const genericImportedDescriptionPatterns = [
  /product listing for equipment supply in oman/i,
  /is listed in the al safwa trading catalogue/i,
  /product specifications should be confirmed against the exact manufacturer model/i,
  /contact us in oman for product details and a quotation/i,
  /contact us to confirm (?:the exact specification and availability|model specifications, availability and quotation)/i,
  /contact al safwa trading to request a quotation/i,
  /specifications, accessories and supply conditions may vary by variant and market/i,
  /no unconfirmed stock or price is promised/i,
  /this[a-z0-9-]+catalogue listing is grouped under/i,
  /products classified as .+ in the al safwa product catalogue/i,
  /this listing uses the model identification/i,
  /listed by al safwa trading\. contact us/i,
];
function isGenericImportedDescription(value) {
  const text = cleanText(value);
  return !text || genericImportedDescriptionPatterns.some((pattern) => pattern.test(text));
}
function productRecordedTechnicalFacts(record) {
  const excluded = /(^| )(source|manufacturer reference|brand|manufacturer|model|model number|sku|note|verification|product type|product category|catalogue descriptor)( |$)|catalogue/i;
  return specificationEntries(record.specifications)
    .filter(([label, value]) => {
      const key = cleanText(label).toLowerCase().replace(/[_-]+/g, " ").trim();
      return !excluded.test(key) && cleanText(value).length > 1;
    })
    .slice(0, 8);
}
function productCatalogueOverview(record) {
  const brand = productBrand(record);
  const category = productCategory(record);
  const categoryName = category?.name || "Industrial Equipment";
  const model = cleanText(record.model_number);
  const name = cleanText(record.name || humanize(record.slug));
  const facts = productRecordedTechnicalFacts(record);
  const factsText = facts.length
    ? " Recorded catalogue attributes: " + facts.map(([label, value]) =>
        cleanText(label) + ": " + cleanText(value)
      ).join("; ") + "."
    : "";
  const sourceText = cleanText(record.source_company)
    ? " The product record cites " + cleanText(record.source_company) +
      " as its reference source; use the linked source and equipment nameplate to verify the exact variant."
    : "";
  const categoryText = cleanText(category?.blurb || category?.description || "");
  return brand + " " + name + (model ? " (model " + model + ")" : "") +
    " is listed in Al Safwa Trading's " + categoryName +
    " catalogue for equipment sourcing in Oman." + factsText +
    (categoryText ? " " + categoryText : "") + sourceText +
    " Confirm the complete model code, configuration, compatibility and site requirements before ordering. Price and availability are confirmed per enquiry.";
}
function productCatalogueDescription(record) {
  const full = cleanText(record.full_description);
  if (full && !isGenericImportedDescription(full)) return full;
  const short = cleanText(record.short_description);
  if (short && !isGenericImportedDescription(short)) return short;
  const quick = cleanText(record.quick_summary_en);
  if (quick && !isGenericImportedDescription(quick)) return quick;
  return productCatalogueOverview(record);
}
function productCatalogueSummary(record) {
  const quick = cleanText(record.quick_summary_en);
  if (quick && !isGenericImportedDescription(quick)) return quick;
  const short = cleanText(record.short_description);
  if (short && !isGenericImportedDescription(short)) return short;
  const full = cleanText(record.full_description);
  if (full && !isGenericImportedDescription(full)) return full.slice(0, 220);
  return productCatalogueOverview(record).slice(0, 220);
}

function extractRecordedMeasurements(record) {
  const source = cleanText(record.full_description || "");
  if (!source) return [];
  const pattern = /\b\d[\d,]*(?:\.\d+)?\s*(?:kVA|kWe|kWm|kWh|kW|kV|kA|PSI|psi|RPM|rpm|Hz|hz|V|W|HP|hp|mm|cm|kg|mAh|Ah|Nm|bar|L\/h|l\/h|L\/min|l\/min|litres?|liters?|%)(?![a-z])/gi;
  const matches = [];
  const seen = new Set();
  for (const match of source.matchAll(pattern)) {
    const value = cleanText(match[0]);
    const key = value.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      matches.push(value);
    }
    if (matches.length >= 6) break;
  }
  return matches;
}

function buildArabicProductSummary(record) {
  const saved = cleanText(record.quick_summary_ar);
  if (saved) return saved;
  const brand = arabicBrandName(productBrand(record));
  const category = productCategory(record);
  const categoryName = arabicCategoryName(category?.name);
  const model = cleanText(record.model_number || record.sku);
  const facts = productRecordedTechnicalFacts(record).slice(0, 3)
    .map(([label, value]) => arabicSpecLabel(label) + ": " + arabicSpecValue(value));
  const measurements = extractRecordedMeasurements(record);
  const identity = arabicProductName(record);
  return identity + " مدرج ضمن " + categoryName + " من " + brand +
    (model ? "، رقم الطراز أو الرمز " + model : "") +
    (facts.length ? ". من البيانات الفنية المسجلة: " + facts.join("؛ ")
      : measurements.length ? ". من القيم الرقمية الواردة في وصف المنتج: " + measurements.join("، ")
      : ".") +
    " يجب مطابقة التهيئة مع متطلبات الاستخدام قبل الطلب.";
}

function buildArabicProductDescription(record) {
  const saved = cleanText(record.description_ar);
  if (saved) return saved;
  const category = productCategory(record);
  const categoryName = arabicCategoryName(category?.name);
  const model = cleanText(record.model_number || record.sku);
  const facts = productRecordedTechnicalFacts(record).slice(0, 7)
    .map(([label, value]) => arabicSpecLabel(label) + ": " + arabicSpecValue(value));
  const measurements = extractRecordedMeasurements(record);
  const guide = arabicCategoryGuide(category?.name);
  const sections = [
    "يعرض هذا المدخل " + arabicProductName(record) + " ضمن كتالوج " +
      arabicBrandName(productBrand(record)) + " لدى الصفوة للتجارة في سلطنة عُمان. ينتمي المنتج إلى فئة " +
      categoryName + (model ? " ويحمل رقم الطراز أو الرمز " + model : "") + ".",
    facts.length
      ? "البيانات الفنية المتاحة في سجل هذا المنتج: " + facts.join("؛ ") +
        ". هذه القيم تخص السجل المعروض ويجب مطابقتها مع لوحة بيانات الوحدة والوثيقة الخاصة بالتكوين المطلوب."
      : measurements.length
        ? "تتضمن بيانات الوصف المرجعي قيماً رقمية مثل: " + measurements.join("، ") +
          ". تُذكر هذه القيم كما وردت في سجل المنتج ويجب التحقق منها مع وثيقة الطراز المحدد قبل الاعتماد."
        : "لا يتضمن السجل الحالي جدول مواصفات رقمياً كاملاً لهذا الطراز؛ لذلك لا نضيف قدرة أو أبعاداً أو أداءً غير موثق. يُرجى الرجوع إلى لوحة البيانات ودليل الشركة المصنّعة.",
    "إرشادات الاختيار: " + guide,
    "السعر والتوفر ومدة التوريد ليست مضمونة بمجرد ظهور المنتج في الكتالوج. أرسل رقم الطراز والكمية وموقع الاستخدام للتحقق من المطابقة وإعداد عرض سعر في عُمان.",
  ];
  return sections.join(" ");
}

function buildArabicProductFaqRows(record) {
  const model = cleanText(record.model_number || record.sku || record.slug);
  const facts = productRecordedTechnicalFacts(record).slice(0, 4)
    .map(([label, value]) => arabicSpecLabel(label) + ": " + arabicSpecValue(value));
  const measurements = extractRecordedMeasurements(record);
  const category = productCategory(record);
  const guide = arabicCategoryGuide(category?.name);
  const detailAnswer = facts.length
    ? "تتضمن البيانات الموجودة في سجل " + model + ": " + facts.join("؛ ") +
      ". يجب مطابقة هذه البيانات مع لوحة الوحدة ودليل الشركة المصنّعة قبل الاعتماد."
    : measurements.length
      ? "تظهر في وصف المنتج القيم الرقمية التالية: " + measurements.join("، ") +
        ". يرجى التحقق منها مع ورقة بيانات رقم الطراز المحدد."
      : "لا تعرض صفحة الكتالوج قيماً فنية مؤكدة لهذا الحقل. اطلب ورقة بيانات الطراز المحدد ولا تعتمد على تقدير أو قيمة لطراز مشابه.";
  return [
    { question: "ما البيانات الفنية المسجلة للطراز " + model + "؟", answer: detailAnswer },
    {
      question: "ما الذي يجب التحقق منه قبل اختيار هذا المنتج؟",
      answer: guide + " أرسل متطلبات التطبيق ورقم الطراز حتى يمكن مراجعة التوافق.",
    },
    {
      question: "هل السعر والتوفر مؤكدان لهذا المنتج؟",
      answer: "لا يعني إدراج المنتج أن مخزونه متاح فوراً أو أن له سعراً ثابتاً. يتم تأكيد السعر والكمية ومدة التوريد بعد مراجعة رقم الطراز والتكوين المطلوب.",
    },
  ];
}

function buildArabicCollectionCopy(record, isBrand, entries) {
  const sorted = entries.slice().sort((a, b) => String(a.slug).localeCompare(String(b.slug)));
  const examples = sorted.slice(0, 5).map((product) => {
    const model = cleanText(product.model_number || product.sku);
    return arabicProductName(product) + (model ? " (" + model + ")" : "");
  });
  const count = entries.length;
  if (isBrand) {
    const brandName = arabicBrandName(record);
    const categoryCounts = new Map();
    for (const product of entries) {
      const category = productCategory(product);
      if (category?.name) categoryCounts.set(category.name, (categoryCounts.get(category.name) || 0) + 1);
    }
    const categorySummary = Array.from(categoryCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 7)
      .map(([name, total]) => arabicCategoryName(name) + " (" + total + ")")
      .join("، ");
    const saved = cleanText(record.description_ar);
    const description = (saved ? saved + " " : "") +
      "تضم صفحة " + brandName + " في كتالوج الصفوة للتجارة " + count +
      " سجلاً نشطاً للمنتجات في عُمان. تتوزع السجلات الظاهرة ضمن الفئات التالية بحسب بيانات الكتالوج: " +
      (categorySummary || "منتجات ومعدات صناعية متنوعة") + ". " +
      (examples.length ? "ومن أمثلة الموديلات أو الرموز المدرجة: " + examples.join("، ") + ". " : "") +
      "تختلف المواصفات والملحقات باختلاف رقم المنتج والإصدار؛ لذا يجب التحقق من الرمز الكامل ووثائق الشركة المصنّعة قبل طلب السعر.";
    const summary = "كتالوج " + brandName + " لدى الصفوة للتجارة: " + count +
      " سجلاً نشطاً عبر " + (categoryCounts.size || 1) + " فئة، مع أمثلة فعلية من الموديلات والرموز المدرجة.";
    const faqRows = [
      { question: "ما أنواع منتجات " + brandName + " المدرجة في الكتالوج؟", answer: "تظهر سجلات " + brandName + " ضمن الفئات التالية: " + categorySummary + ". الأعداد مستمدة من السجلات النشطة في الكتالوج وقد تتغير عند تحديثه." },
      { question: "كيف أتحقق من أن المنتج يطابق احتياجي؟", answer: "أرسل اسم المنتج ورقم الطراز أو القطعة والكمية وصورة لوحة البيانات. يجب مطابقة المواصفات والملحقات مع دليل الإصدار المحدد قبل اعتماد الطلب." },
      { question: "هل كل منتجات هذه العلامة متوفرة في المخزون؟", answer: "لا. عدد السجلات يوضح عناصر الكتالوج فقط ولا يمثل مخزوناً لحظياً. يتم التحقق من التوريد والسعر ومدة التسليم لكل استفسار." },
    ];
    return {
      name: brandName, description, summary,
      guidance: "تحقق من رقم الطراز الكامل والإصدار وسوق التوريد والملحقات المتوافقة؛ لا يكفي اسم العلامة وحده لإثبات تطابق القطعة أو التكوين.",
      examples, faqRows,
    };
  }
  const categoryName = arabicCategoryName(record.name);
  const guide = arabicCategoryGuide(record.name);
  const saved = cleanText(record.description_ar || record.blurb_ar);
  const description = (saved ? saved + " " : "") +
    "يضم تصنيف " + categoryName + " في كتالوج الصفوة للتجارة " + count +
    " سجلاً نشطاً للمنتجات المرتبطة بهذه الفئة. " +
    (examples.length ? "ومن أمثلة المنتجات والموديلات المدرجة: " + examples.join("، ") + ". " : "") +
    "توضح هذه الصفحة عناصر الكتالوج وبياناتها المتاحة؛ ولا تعني القائمة أن كل طراز متاح فوراً أو مناسب لكل موقع. " + guide;
  const summary = "تصفح " + categoryName + " في عُمان: " + count +
    " سجلاً نشطاً في الكتالوج، مع روابط مباشرة إلى المنتجات والموديلات المسجلة.";
  const faqRows = [
    { question: "كيف أختار منتجاً مناسباً من فئة " + categoryName + "؟", answer: guide + " يجب مقارنة المتطلبات الفعلية ببيانات الطراز المحدد قبل الشراء." },
    { question: "ما المعلومات التي تساعد على التحقق من المنتج؟", answer: "أرسل اسم المنتج ورقم الطراز أو الرمز والكمية وموقع الاستخدام، وأرفق صورة لوحة البيانات أو صفحة المواصفات عند توفرها. تساعد هذه البيانات على التحقق من المطابقة والملحقات." },
    { question: "هل تعني المنتجات المدرجة أنها متوفرة حالياً؟", answer: "لا. القائمة مرجع للكتالوج وليست بيان مخزون مباشر. يتم تأكيد التوفر والسعر ومدة التوريد بعد مراجعة المنتج والكمية المطلوبة." },
  ];
  return { name: categoryName, description, summary, guidance: guide, examples, faqRows };
}

function renderFaqSection(rows, arabic) {
  if (!rows?.length) return { html: "", schema: null };
  const html = '<section class="product-faq"><h2>' +
    (arabic ? "الأسئلة الشائعة" : "Frequently Asked Questions") + '</h2>' +
    rows.map((item) => '<details><summary>' + htmlEscape(item.question) +
      '</summary><p>' + htmlEscape(item.answer) + '</p></details>').join("") +
    '</section>';
  return {
    html,
    schema: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: rows.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  };
}

function productSpecifications(record, arabic) {
  const source = arabic && record.specifications_ar && Object.keys(record.specifications_ar).length
    ? record.specifications_ar
    : record.specifications;
  const entries = specificationEntries(source).filter(([key, value]) => {
    const normalized = cleanText(key).toLowerCase().replace(/[\s-]+/g, "_");
    return cleanText(value).length > 0 &&
      !["source", "product_family", "contact_for_availability", "source_product_handle"].includes(normalized) &&
      !normalized.startsWith("source_") &&
      normalized !== "manufacturer_/_catalogue_vendor" &&
      !normalized.startsWith("verification_");
  });
  if (!entries.length) return "";
  return '<div class="product-specifications-wrap"><table class="product-specifications"><tbody>' +
    entries.map(([key, value]) =>
      '<tr><th scope="row">' + htmlEscape(arabic ? arabicSpecLabel(key) : key) + '</th><td dir="auto">' +
      htmlEscape(arabic ? arabicSpecValue(value) : value) + '</td></tr>'
    ).join("") + '</tbody></table></div>';
}

function productSpecLedIntro(record, arabic) {
  const brand = cleanText(productBrand(record));
  const model = cleanText(record.model_number || record.sku || record.name || humanize(record.slug));
  const source = record.specifications && typeof record.specifications === "object" ? record.specifications : {};
  const entries = specificationEntries(source).filter(([label, value]) => {
    const key = cleanText(label).toLowerCase().replace(/[\s-]+/g, "_");
    return cleanText(value).length > 0 &&
      !["source", "product_family", "contact_for_availability", "source_product_handle"].includes(key) &&
      !key.startsWith("source_") &&
      !/(manufacturer|brand|model|sku|catalogue|verification)/.test(key);
  });
  const priorities = [
    /rated_power|power_input|power/, /electrical_phase|phase/, /voltage/,
    /frequency|hz/, /connection_size|delivery_size|suction_size|size/,
    /speed|rpm|opm/, /head_range|cutting_depth|cutting_capacity/,
  ];
  const chosen = [];
  for (const matcher of priorities) {
    const found = entries.find(([label]) => matcher.test(cleanText(label).toLowerCase().replace(/[\s-]+/g, "_")));
    if (found && !chosen.some(([label]) => label === found[0])) chosen.push(found);
  }
  const facts = chosen.slice(0, 6).map(([label, value]) =>
    (arabic ? arabicSpecLabel(label) : cleanText(label)) + ": " +
    (arabic ? arabicSpecValue(value) : cleanText(value))
  );
  if (String(record.slug).toLowerCase() === "7l25df-gs-50hz") {
    return arabic
      ? "مولد Wärtsilä 7L25DF-GS-50Hz مدرج بتردد 50 Hz؛ يجب تأكيد القدرة والجهد والتكوين من ورقة بيانات الطراز المحدد."
      : "Wärtsilä 7L25DF-GS-50Hz is a 50 Hz generator listing; confirm rated output, voltage and configuration against the exact model datasheet.";
  }
  const identity = [brand, model].filter(Boolean).join(" ");
  return facts.length
    ? identity + " — " + (arabic ? "البيانات الفنية المسجلة: " : "Recorded specifications: ") + facts.join(" · ") + "."
    : (arabic
      ? identity + " مدرج في كتالوج الصفوة للتجارة؛ راجع رقم الطراز ودليل الشركة المصنعة قبل الطلب."
      : identity + " is listed in the Al Safwa Trading catalogue; confirm the exact model and manufacturer documentation before ordering.");
}

function productFaqs(record, arabic) {
  const englishFallback = [
    {
      question: "How can I confirm this model is suitable for my requirement?",
      answer: "Share the exact model number and equipment nameplate details with Al Safwa Trading so the listed specifications can be checked against your application and the manufacturer's information."
    },
    {
      question: "How do I confirm the current price and availability?",
      answer: "Request a quotation with the exact model and required quantity. Price and availability are confirmed for the enquiry; a catalogue listing does not guarantee current stock."
    },
    {
      question: "Does this listing confirm that the product is in stock?",
      answer: "No. This page is a catalogue reference. Contact Al Safwa Trading in Nizwa, Oman to confirm current availability, configuration and quotation details."
    }
  ];
  const storedRows = arabic
    ? (Array.isArray(record.faq_ar) ? record.faq_ar : [])
    : (Array.isArray(record.faq_en) ? record.faq_en : []);
  const rows = arabic
    ? (storedRows.length >= 3 ? storedRows : buildArabicProductFaqRows(record))
    : storedRows;
  if (!rows.length) return { html: "", schema: null };
  return renderFaqSection(rows, arabic);
}
function productImageUrl(record) {
  const image = imageByProductId.get(record.id);
  if (!image?.storage_path) return "";
  if (/^https?:\/\//i.test(image.storage_path)) return image.storage_path;
  const base = String(process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  if (!base) return "";
  const encodedPath = String(image.storage_path).split("/").map(encodeURIComponent).join("/");
  return base + "/storage/v1/object/public/product-images/" + encodedPath;
}

function productFallbackImage(record) {
  const slug = String(productCategory(record)?.slug || "").toLowerCase();
  if (slug.includes("generator")) return "/images/category-generator.svg";
  if (slug.includes("pump") || slug.includes("motor")) return "/images/category-pump.svg";
  if (slug.includes("safety") || slug.includes("helmet") || slug.includes("glove")) return "/images/category-safety.svg";
  if (slug.includes("weld")) return "/images/category-welding.svg";
  if (slug.includes("compressor")) return "/images/category-compressor.svg";
  if (slug.includes("spare") || slug.includes("parts")) return "/images/category-parts.svg";
  if (slug.includes("hand")) return "/images/category-hand-tools.svg";
  if (slug.includes("measur")) return "/images/category-measuring.svg";
  if (slug.includes("machinery") || slug.includes("heavy")) return "/images/category-machinery.svg";
  if (slug.includes("cut") || slug.includes("grind")) return "/images/category-grinding.svg";
  return "/images/category-drill.svg";
}
function verifiedVisiblePrice(record) {
  const price = record.price;
  const currency = String(record.currency || "").toUpperCase();
  const priceType = String(record.price_type || "").toLowerCase();
  const availability = ({
    in_stock: "https://schema.org/InStock",
    low_stock: "https://schema.org/InStock",
    out_of_stock: "https://schema.org/OutOfStock",
  })[String(record.availability_status || "").toLowerCase()];
  if (record.verified !== true || typeof price !== "number" || !Number.isFinite(price) ||
      price <= 0 || currency !== "OMR" ||
      !["fixed", "starting_from"].includes(priceType) || !availability) return null;
  return { price, availability, priceType };
}

function renderStaticProductContent(record, route) {
  const arabic = route.startsWith("/ar/");
  const brandRecord = brandById.get(record.brand_id);
  const brandName = arabic ? arabicBrandName(brandRecord || productBrand(record)) : productBrand(record);
  const category = productCategory(record);
  const categoryName = category?.name || "Industrial Equipment";
  const categoryArabic = arabicCategoryName(categoryName);
  const categorySlug = cleanText(category?.slug);
  const categoryGuide = cleanText(category?.blurb || category?.description || "");
  const categoryGuideArabic = cleanText(category?.blurb_ar || category?.description_ar || "");
  const sourceCompany = cleanText(record.source_company || "");
  const sourceUrl = cleanText(record.source_url || "");
  const hasPublicManufacturerReference = /^https?:\/\//i.test(sourceUrl);
  const manufacturerReferenceHtml = hasPublicManufacturerReference
    ? (arabic
      ? '<section class="manufacturer-reference"><h2>مرجع الشركة المصنعة</h2><p>' +
        htmlEscape(sourceCompany || brandName) + ' — <a href="' + htmlEscape(sourceUrl) +
        '" target="_blank" rel="noopener noreferrer">فتح مرجع الشركة المصنعة</a></p></section>'
      : '<section class="manufacturer-reference"><h2>Manufacturer reference</h2><p>' +
        htmlEscape(sourceCompany || brandName) + ' — <a href="' + htmlEscape(sourceUrl) +
        '" target="_blank" rel="noopener noreferrer">Open manufacturer reference</a></p></section>')
    : "";
  const categoryGuideHtml = categorySlug && (arabic ? categoryGuideArabic : categoryGuide)
    ? (arabic
      ? '<section class="category-selection-guide"><h2>دليل الفئة</h2><p>' +
        htmlEscape(categoryGuideArabic) + '</p><p><a href="/ar/categories/' +
        encodeURIComponent(categorySlug) + '/">تصفح فئة ' + htmlEscape(categoryArabic) + '</a></p></section>'
      : '<section class="category-selection-guide"><h2>' + htmlEscape(categoryName) +
        ' selection guide</h2><p>' + htmlEscape(categoryGuide) +
        '</p><p><a href="/categories/' + encodeURIComponent(categorySlug) +
        '/">Browse the ' + htmlEscape(categoryName) + ' catalogue</a></p></section>')
    : "";
  const model = cleanText(record.model_number || record.sku);
  const rawName = cleanText(record.name || humanize(record.slug));
  const intro = productSpecLedIntro(record, arabic);
  const brandSlug = cleanText(brandRecord?.slug);
  const brandHref = brandSlug ? (arabic ? "/ar/brands/" : "/brands/") + encodeURIComponent(brandSlug) + "/" : "";
  const categoryHref = categorySlug ? (arabic ? "/ar/categories/" : "/categories/") + encodeURIComponent(categorySlug) + "/" : "";
  const relatedRecords = productRecords
    .filter((item) => item.id !== record.id && item.slug !== record.slug)
    .sort((left, right) => {
      const score = (item) => Number(Boolean(record.brand_id && item.brand_id === record.brand_id)) * 2 +
        Number(Boolean(record.category_id && item.category_id === record.category_id));
      return score(right) - score(left);
    }).slice(0, 6);
  const relatedLinksHtml = relatedRecords.length
    ? '<section class="related-products"><h2>' + (arabic ? "منتجات ذات صلة" : "Related products") + '</h2><ul>' +
      relatedRecords.map((item) => '<li><a href="' + (arabic ? "/ar/products/" : "/products/") +
        encodeURIComponent(item.slug) + '/">' + htmlEscape(arabic ? arabicProductName(item) : cleanText(item.name)) +
        '</a></li>').join("") + '</ul></section>'
    : "";
  const taxonomyLinksHtml = '<nav class="product-taxonomy-links" aria-label="' +
    (arabic ? "روابط العلامة التجارية والفئة" : "Brand and category links") + '">' +
    (brandHref ? '<a href="' + brandHref + '">' + htmlEscape(arabic ? (brandRecord?.name_ar || brandName) : brandName) + '</a>' : "") +
    (categoryHref ? ' · <a href="' + categoryHref + '">' + htmlEscape(arabic ? categoryArabic : categoryName) + '</a>' : "") +
    ' · <a href="' + (arabic ? "/ar/faq/" : "/faq/") + '">' + (arabic ? "الأسئلة الشائعة" : "Product and supply FAQs") + '</a></nav>';
  const shortDescription = cleanText(record.short_description);
  const fullDescription = cleanText(record.full_description);
  const imageUrl = productImageUrl(record);
  const fallbackImage = productFallbackImage(record);
  const url = site + route + "/";
  const specsHtml = productSpecifications(record, arabic);
  const localizedName = arabic ? arabicProductName(record) : (model && !rawName.toLowerCase().includes(model.toLowerCase()) ? rawName + " (" + model + ")" : rawName);
  const technicalSource = arabic && record.specifications_ar ? record.specifications_ar : record.specifications;
  const technicalFacts = specificationEntries(technicalSource).filter(([label, value]) => {
    const key = cleanText(label).toLowerCase().replace(/[_-]+/g, " ").trim();
    return !/(^| )(source|manufacturer reference|brand|manufacturer|model|model number|sku|note|verification)( |$)/.test(key) &&
      !key.includes("catalogue") && cleanText(value).length > 1;
  }).slice(0, 8);
  const technicalFactsSentence = technicalFacts.length
    ? (arabic ? "البيانات المسجلة لهذا الطراز تشمل: " : "The catalogue records the following model details: ") +
      technicalFacts.map(([label, value]) => cleanText(label) + ": " + cleanText(value)).join("; ") + "."
    : "";
  const renderedEnglishDescription = cleanVisibleProductText(productCatalogueDescription(record));
  const renderedEnglishSummary = cleanVisibleProductText(productCatalogueSummary(record));
  const localizedDescription = cleanVisibleProductText(arabic
    ? buildArabicProductDescription(record)
    : renderedEnglishDescription);
  const summary = cleanVisibleProductText(arabic
    ? buildArabicProductSummary(record)
    : renderedEnglishSummary);
  const verifiedPrice = verifiedVisiblePrice(record);
  const availabilityStatus = String(record.availability_status || "").toLowerCase();
  const availabilityText = arabic
    ? (availabilityStatus === "in_stock" ? "متوفر" :
       availabilityStatus === "low_stock" ? "كمية محدودة" :
       availabilityStatus === "out_of_stock" ? "غير متوفر حالياً" :
       availabilityStatus === "discontinued" ? "متوقف" : "تواصل للتحقق من التوفر")
    : (availabilityStatus === "in_stock" ? "In stock" :
       availabilityStatus === "low_stock" ? "Limited stock" :
       availabilityStatus === "out_of_stock" ? "Out of stock" :
       availabilityStatus === "discontinued" ? "Discontinued" : "Contact for availability");
  const priceHtml = verifiedPrice
    ? '<p class="catalogue-price">' +
      (arabic ? "السعر: " : "Price: ") +
      (verifiedPrice.priceType === "starting_from" ? (arabic ? "ابتداءً من " : "From ") : "") +
      "OMR " + htmlEscape(String(verifiedPrice.price)) + '</p>'
    : '<p class="catalogue-price">' + (arabic ? "السعر: تواصل لطلب السعر" : "Price: Contact for price") + '</p>';
  const faq = productFaqs(record, arabic);
  const translated = !arabic || hasArabicProductTranslation(record);
  const imageHtml = '<figure><img src="' + htmlEscape(imageUrl || fallbackImage) +
    '" alt="' + htmlEscape(brandName + " " + localizedName + (model ? " " + model : "") + " — Al Safwa Trading Oman") +
    '" width="900" height="700" loading="eager" onerror="this.onerror=null;this.src=&quot;' + htmlEscape(fallbackImage) + '&quot;;" /></figure>';
  const breadcrumb = arabic
    ? '<nav aria-label="مسار التنقل"><a href="/ar/">الرئيسية</a> / <a href="/ar/products/">المنتجات</a> / <span>' + htmlEscape(localizedName) + '</span></nav>'
    : '<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/products/">Products</a> / <span>' + htmlEscape(rawName) + '</span></nav>';
  const body = arabic
    ? '<main id="static-product-content" lang="ar-OM" dir="rtl">' + breadcrumb +
      '<article><h1>' + htmlEscape(localizedName) + '</h1>' +
      '<p>العلامة التجارية: <span dir="ltr">' + htmlEscape(brandName) + '</span> · الفئة: ' + htmlEscape(categoryArabic) + '</p>' +
      (model ? '<p>رقم الطراز: <span dir="ltr">' + htmlEscape(model) + '</span></p>' : "") +
      imageHtml + '<p class="quick-technical-summary">' + htmlEscape(intro) + '</p>' +
      taxonomyLinksHtml +
      priceHtml + '<p class="catalogue-availability">' + htmlEscape(availabilityText) + '</p>' +
      '<section><h2>تفاصيل المنتج</h2><p>' + htmlEscape(localizedDescription.slice(0, 6000)) + '</p></section>' +
      (specsHtml ? '<section><h2>المواصفات الفنية</h2>' + specsHtml + '</section>' : "") +
      categoryGuideHtml +
      manufacturerReferenceHtml +
      faq.html +
      relatedLinksHtml +
      '<p>يتم تأكيد السعر والتوفر بعد مراجعة الطراز والكمية والتكوين المطلوب.</p>' +
      '<p><a rel="nofollow" href="/ar/request-quote/?product=' + encodeURIComponent(record.slug) + '">اطلب عرض سعر لهذا المنتج</a></p></article></main>'
    : '<main id="static-product-content" lang="en-OM">' + breadcrumb +
      '<article><h1>' + htmlEscape(localizedName) + '</h1>' +
      '<p class="quick-technical-summary">' + htmlEscape(summary) + '</p>' +
      priceHtml + '<p class="catalogue-availability">' + htmlEscape(availabilityText) + '</p>' +
      '<p>Brand: ' + htmlEscape(brandName) + ' · Category: ' + htmlEscape(categoryName) +
      (model ? ' · Model: ' + htmlEscape(model) : '') + '</p>' +
      imageHtml +
      taxonomyLinksHtml +
      '<section class="product-details"><h2>Product details</h2><p>' + htmlEscape(intro + " " + renderedEnglishDescription.slice(0, 6000)) + '</p></section>' +
      (specsHtml ? '<section><h2>Specifications</h2>' + specsHtml + '</section>' : "") +
      categoryGuideHtml +
      manufacturerReferenceHtml +
      faq.html +
      relatedLinksHtml +
      '<p>Price and availability are confirmed against the exact model and requested quantity. Contact Al Safwa Trading in Nizwa, Oman for a quotation.</p>' +
      '<p><a rel="nofollow" href="/request-quote/?product=' + encodeURIComponent(record.slug) + '">Request a product quotation</a></p></article></main>';
  const verifiedProperties = specificationEntries(arabic && record.specifications_ar
    ? record.specifications_ar : record.specifications).filter(([key, value]) => {
      const normalized = cleanText(key).toLowerCase().replace(/[\s-]+/g, "_");
      return cleanText(value).length > 0 &&
        !["source", "product_family", "contact_for_availability", "source_product_handle"].includes(normalized) &&
        !normalized.startsWith("source_") &&
        normalized !== "manufacturer_/_catalogue_vendor" &&
        !normalized.startsWith("verification_");
    }).map(([name, value]) => ({ "@type": "PropertyValue", name, value }));
  const schemaManufacturer = /official|product guide|product finder/i.test(sourceCompany) ? "" : sourceCompany;
  const productSchema = record.verified === true ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    name: localizedName,
    description: cleanVisibleProductText(localizedDescription).slice(0, 5000),
    ...(imageUrl ? { image: imageUrl } : {}),
    url,
    ...(cleanText(record.sku) ? { sku: cleanText(record.sku) } : {}),
    ...(model ? { mpn: model } : {}),
    ...(brandName ? { brand: { "@type": "Brand", name: brandName } } : {}),
    ...(schemaManufacturer ? { manufacturer: { "@type": "Organization", name: schemaManufacturer } } : {}),
    ...((arabic ? categoryArabic : categoryName) ? { category: arabic ? categoryArabic : categoryName } : {}),
    ...(verifiedPrice ? { offers: {
      "@type": "Offer", url, priceCurrency: "OMR",
      price: verifiedPrice.price, availability: verifiedPrice.availability,
    } } : {}),
    ...(verifiedProperties.length ? { additionalProperty: verifiedProperties } : {}),
  } : {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": url + "#webpage",
    name: localizedName,
    description: cleanVisibleProductText(localizedDescription).slice(0, 5000),
    url,
    inLanguage: arabic ? "ar-OM" : "en-OM",
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: arabic ? "الرئيسية" : "Home", item: site + (arabic ? "/ar/" : "/") },
      { "@type": "ListItem", position: 2, name: arabic ? "المنتجات" : "Products", item: site + (arabic ? "/ar/products/" : "/products/") },
      { "@type": "ListItem", position: 3, name: localizedName, item: url },
    ],
  };
  return { body, jsonLd: [productSchema, breadcrumbSchema, ...(faq.schema ? [faq.schema] : [])], localizedName, indexable: translated };
}


function renderStaticCollectionContent(route) {
  const parts = route.split("/").filter(Boolean);
  const arabic = parts[0] === "ar";
  const type = arabic ? parts[1] : parts[0];
  const slug = parts[arabic ? 2 : 1];
  const isBrand = type === "brands";
  const record = isBrand
    ? brandBySlug.get(String(slug || "").toLowerCase())
    : categoryBySlug.get(String(slug || "").toLowerCase());
  if (!record) return null;

  const entries = productRecords.filter((product) => isBrand
    ? product.brand_id === record.id
    : productCategory(product)?.id === record.id || product.category_id === record.id || product.subcategory_id === record.id
  );
  const translated = !arabic || hasArabicCollectionTranslation(record, isBrand);
  const generatedArabic = arabic ? buildArabicCollectionCopy(record, isBrand, entries) : null;
  const displayName = arabic ? generatedArabic.name : String(record.name || humanize(slug));
  const description = arabic
    ? generatedArabic.description
    : String(record.description || record.blurb ||
      ("Explore " + displayName + " products listed by Al Safwa Trading in Nizwa, Oman. Contact the shop to confirm models, specifications, price and availability."));
  const summary = arabic ? generatedArabic.summary : String(record.quick_summary_en || description);
  const faq = arabic
    ? renderFaqSection(generatedArabic.faqRows, true)
    : productFaqs(record, false);
  const cards = entries.map((product) => {
    const relatedBrand = brandById.get(product.brand_id);
    const brandName = arabic ? arabicBrandName(relatedBrand || productBrand(product)) : productBrand(product);
    const productName = arabic ? arabicProductName(product) : cleanText(product.name);
    const href = site + (arabic ? "/ar/products/" : "/products/") + product.slug + "/";
    const model = cleanText(product.model_number || product.sku);
    return '<li><a href="' + href + '">' + htmlEscape(productName) + '</a>' +
      (model ? ' <span dir="ltr">(' + htmlEscape(model) + ')</span>' : "") +
      ' — <span dir="auto">' + htmlEscape(brandName) + '</span></li>';
  }).join("");

  // Build collection evidence from the active catalogue itself. This gives
  // search engines and answer engines useful, page-specific context without
  // implying live inventory, authorised-dealer status or guaranteed pricing.
  const categoryCounts = new Map();
  for (const product of entries) {
    const category = productCategory(product);
    if (category?.name) categoryCounts.set(category.name, (categoryCounts.get(category.name) || 0) + 1);
  }
  const categorySummary = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([name, count]) => (arabic ? arabicCategoryName(name) : name) + " (" + count + ")")
    .join(arabic ? "، " : ", ");
  const collectionExamples = entries.slice(0, 6).map((product) => {
    const name = arabic ? arabicProductName(product) : cleanText(product.name);
    const model = cleanText(product.model_number || product.sku);
    return name + (model ? " (" + model + ")" : "");
  });
  const collectionContextHtml = '<section class="collection-buying-guide"><h2>' +
    (arabic ? "نطاق الكتالوج وكيفية اختيار المنتج" : "Catalogue coverage and product selection") + '</h2><p>' +
    (arabic
      ? "تضم هذه الصفحة " + entries.length + " سجلاً نشطاً في كتالوج المنتجات لدى الصفوة للتجارة. هذا العدد يصف عناصر الكتالوج ولا يمثل كمية المخزون المتاحة حالياً أو تأكيداً للتوفر الفوري."
      : "This collection contains " + entries.length + " active catalogue listing(s) published by Al Safwa Trading. The count describes catalogue records; it is not a live stock quantity or a promise of immediate availability.") +
    '</p>' +
    (categorySummary ? '<p><strong>' + (arabic ? "الفئات المسجلة: " : "Catalogue categories: ") + htmlEscape(categorySummary) + '.</strong></p>' : "") +
    (collectionExamples.length ? '<p>' + (arabic ? "أمثلة من المنتجات والموديلات المدرجة: " : "Examples of listed products and model references: ") + htmlEscape(collectionExamples.join(arabic ? "، " : "; ")) + '.</p>' : "") +
    '<h3>' + (arabic ? "معلومات تساعد على مطابقة الطلب" : "Information that helps us match your requirement") + '</h3><ul>' +
    (arabic
      ? '<li>اسم المنتج ورقم الطراز أو رقم القطعة كاملاً.</li><li>الجهد ومصدر الطاقة والقدرة أو السعة المطلوبة، عند انطباقها.</li><li>الملحقات والتوافق مع المعدة الحالية أو التطبيق.</li><li>الكمية المطلوبة وموقع التسليم والموعد المطلوب.</li>'
      : '<li>Exact product name, full model number or part reference.</li><li>Required voltage, power source, rated output or capacity, where relevant.</li><li>Accessories and compatibility with the existing equipment or application.</li><li>Required quantity, delivery location and required-on-site date.</li>') +
    '</ul><p>' +
    (arabic
      ? "يتم التحقق من المواصفات والتكوين والسعر والتوريد لكل استفسار. لا تعني صفحة العلامة التجارية وجود وكالة حصرية أو اعتماد موزع ما لم يتم توثيق ذلك صراحةً."
      : "Specifications, configuration, price and sourcing are checked for each enquiry. A brand listing does not by itself claim an exclusive agency or authorised-distributor relationship.") +
    '</p><p><a rel="nofollow" href="' + (arabic ? "/ar" : "") + '/request-quote/?intent=catalogue"> ' +
    (arabic ? "اطلب عرض سعر لهذا الكتالوج" : "Request a quotation for this catalogue") + '</a> · <a href="' +
    (arabic ? "/ar" : "") + '/contact/">' + (arabic ? "تواصل مع الصفوة للتجارة" : "Contact Al Safwa Trading") + '</a></p></section>';
  const homeUrl = site + (arabic ? "/ar/" : "/");
  const rootRoute = arabic ? "/ar/" + type + "/" : "/" + type + "/";
  const url = site + route + "/";
  const sharedEntityId = site + "/" + type + "/" + slug + "/#" + (isBrand ? "brand" : "category");
  const body = (arabic
    ? '<main id="static-route-content" lang="ar-OM" dir="rtl">'
    : '<main id="static-route-content" lang="en-OM">') +
    '<nav aria-label="' + (arabic ? "مسار التنقل" : "Breadcrumb") + '"><a href="' + homeUrl + '">' +
    (arabic ? "الرئيسية" : "Home") + '</a> / <a href="' + rootRoute + '">' +
    (arabic ? (isBrand ? "العلامات التجارية" : "الفئات") : (isBrand ? "Brands" : "Categories")) +
    '</a> / <span>' + htmlEscape(displayName) + '</span></nav>' +
    '<article><h1>' + htmlEscape(displayName) + '</h1>' +
    '<p class="quick-technical-summary">' + htmlEscape(summary) + '</p>' +
    '<p><a href="' + (arabic ? "/ar/faq/" : "/faq/") + '">' +
    (arabic ? "الأسئلة الشائعة حول المنتجات والفئات" : "Product and category FAQs") + '</a></p>' +
    '<section><h2>' + (arabic ? "نبذة عن التصنيف" : "Overview") + '</h2><p>' + htmlEscape(description) + '</p></section>' +
    collectionContextHtml +
    (arabic
      ? '<section class="category-selection-guide"><h2>' + (isBrand ? "نطاق العلامة التجارية" : "إرشادات الاختيار الفني") +
        '</h2><p>' + htmlEscape(generatedArabic.guidance) + '</p>' +
        (generatedArabic.examples.length
          ? '<p>' + (isBrand ? "أمثلة من السجلات:" : "أمثلة من المنتجات المدرجة:") + ' ' +
            htmlEscape(generatedArabic.examples.join("، ")) + '</p>' : "") +
        '</section>'
      : (cleanText(record.blurb) && cleanText(record.blurb) !== cleanText(description)
        ? '<section class="category-selection-guide"><h2>Selection guidance</h2><p>' + htmlEscape(record.blurb) + '</p></section>'
        : "")) +
    '<section><h2>' + (arabic ? "المنتجات المدرجة (" + entries.length + ")" : "Listed products (" + entries.length + ")") + '</h2>' +
    (cards ? '<ul>' + cards + '</ul>' : '<p>' + (arabic ? "لا توجد منتجات نشطة مدرجة حالياً ضمن هذا التصنيف." : "No active catalogue products are currently listed in this collection.") + '</p>') +
    '</section>' + faq.html + '</article></main>';
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": sharedEntityId,
      name: displayName,
      description,
      url,
      isPartOf: { "@id": site + "/#website" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: arabic ? "الرئيسية" : "Home", item: homeUrl },
        { "@type": "ListItem", position: 2, name: isBrand ? (arabic ? "العلامات التجارية" : "Brands") : (arabic ? "الفئات" : "Categories"), item: site + rootRoute },
        { "@type": "ListItem", position: 3, name: displayName, item: url },
      ],
    },
  ];
  jsonLd.push({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: displayName + (arabic ? " — المنتجات المدرجة" : " — listed catalogue products"),
    numberOfItems: entries.length,
    itemListElement: entries.slice(0, 50).map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: arabic ? arabicProductName(product) : cleanText(product.name),
      url: site + (arabic ? "/ar/products/" : "/products/") + product.slug + "/",
    })),
  });
  if (faq.schema) jsonLd.push(faq.schema);
  return { body, jsonLd, displayName, indexable: translated };
}

function renderStaticGenericContent(route, pageTitle, pageDescription) {
  const parts = route.split("/").filter(Boolean);
  const arabic = parts[0] === "ar";
  const segments = arabic ? parts.slice(1) : parts;
  const section = segments[0] || "home";
  const slug = segments[1] || "";
  const title = cleanText(pageTitle);
  const description = cleanText(pageDescription);
  const prefix = arabic ? "/ar" : "";
  const homeUrl = prefix + "/";
  const productsUrl = prefix + "/products/";
  const brandsUrl = prefix + "/brands/";
  const servicesUrl = prefix + "/services/";
  const contactUrl = prefix + "/contact/";
  const categoryLinks = categoryRecords.map((record) =>
    '<li><a href="' + prefix + '/categories/' + String(record.slug).toLowerCase() + '/">' +
    htmlEscape(arabic
      ? (/[\u0600-\u06FF]/.test(cleanText(record.name_ar)) ? record.name_ar : arabicCategoryName(record.name))
      : record.name) + '</a></li>'
  ).join("");
  const brandLinks = brandRecords.map((record) =>
    '<li><a href="' + prefix + '/brands/' + String(record.slug).toLowerCase() + '/">' +
    htmlEscape(arabic ? (record.name_ar || record.name) : record.name) + '</a></li>'
  ).join("");
  const serviceLinks = Array.from(services).map((serviceSlug) => {
    const label = arabic
      ? (serviceArabicTitles[serviceSlug] || humanize(serviceSlug))
      : humanize(serviceSlug);
    return '<li><a href="' + prefix + '/services/' + serviceSlug + '/">' + htmlEscape(label) + '</a></li>';
  }).join("");
  const productLinks = productRecords.slice(0, 48).map((record) => {
    const productName = arabic ? arabicProductName(record) : cleanText(record.name);
    const brandName = productBrand(record);
    const model = cleanText(record.model_number);
    const href = prefix + "/products/" + String(record.slug).toLowerCase() + "/";
    return '<li><a href="' + href + '">' + htmlEscape(productName) + '</a>' +
      (model ? ' <span dir="ltr">(' + htmlEscape(model) + ')</span>' : "") +
      ' — <span dir="auto">' + htmlEscape(brandName) + '</span></li>';
  }).join("");
  const quickLinks = [
    '<a href="' + businessPhoneHref + '">' + (arabic ? "اتصل بنا: " : "Call: ") + htmlEscape(businessConfig.phone) + '</a>',
    '<a href="' + businessWhatsAppHref + '">' + (arabic ? "واتساب" : "WhatsApp") + '</a>',
    '<a rel="nofollow" href="' + prefix + '/request-quote/">' + (arabic ? "طلب عرض سعر" : "Request a quote") + '</a>',
    '<a href="' + prefix + '/about/">' + (arabic ? "من نحن" : "About Al Safwa") + '</a>',
    '<a href="' + prefix + '/faq/">' + (arabic ? "الأسئلة الشائعة" : "FAQs") + '</a>',
    '<a href="' + productsUrl + '">' + (arabic ? "تصفح المنتجات" : "Browse products") + '</a>',
    '<a href="' + brandsUrl + '">' + (arabic ? "العلامات التجارية" : "Brands") + '</a>',
    '<a href="' + servicesUrl + '">' + (arabic ? "الخدمات" : "Services") + '</a>',
    '<a href="' + contactUrl + '">' + (arabic ? "اتصل بنا" : "Contact") + '</a>',
    '<a href="/compliance/">' + "Vendor onboarding" + '</a>',
    '<a href="/sectors/mep-contractors/">' + "MEP supply" + '</a>',
    '<a href="/sectors/oil-gas/">' + "Oil & gas supply" + '</a>',
    '<a href="/locations/duqm/">' + "Duqm" + '</a>',
    '<a href="/locations/sohar/">' + "Sohar" + '</a>',
    '<a href="/locations/muscat/">' + "Muscat" + '</a>',
  ].join(" · ");

  let sections = "";
  let faqPageSchema = null;
  if (section === "faq") {
    const faqGroups = faqContent[arabic ? "ar" : "en"];
    faqPageSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqGroups.flatMap((group) => group.items.map((item) => ({
        "@type": "Question", name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      }))),
    };
    sections = faqGroups.map((group, index) =>
      '<section class="faq-group" id="faq-group-' + (index + 1) + '">' +
      '<h2>' + htmlEscape(group.title) + '</h2>' +
      group.items.map((item) =>
        '<details class="faq-answer"><summary>' + htmlEscape(item.q) + '</summary><p>' +
        htmlEscape(item.a) + '</p></details>'
      ).join("") + '</section>'
    ).join("") +
    '<section><h2>' + (arabic ? "تحتاج إلى عرض سعر؟" : "Need a quotation?") + '</h2><p>' +
    (arabic ? "أرسل الطراز والكمية والمواصفات وموقع المشروع لمراجعة الطلب." :
      "Send the model, quantity, specifications and delivery location so the team can review the request.") +
    '</p><p><a href="' + prefix + '/request-quote/">' +
    (arabic ? "اطلب عرض سعر" : "Request a quotation") + '</a> · <a href="' + contactUrl + '">' +
    (arabic ? "معلومات التواصل" : "Contact Al Safwa") + '</a></p></section>';
  } else if (section === "products") {
    sections =
      '<section><h2>' + (arabic ? "تصفح حسب الفئة" : "Browse by category") + '</h2><ul>' + categoryLinks + '</ul></section>' +
      '<section><h2>' + (arabic ? "منتجات من الكتالوج" : "Products in the catalogue") + '</h2><ul>' + productLinks + '</ul></section>';
  } else if (section === "brands") {
    sections = '<section><h2>' + (arabic ? "العلامات التجارية المدرجة" : "Listed brands") + '</h2><ul>' + brandLinks + '</ul></section>';
  } else if (section === "categories") {
    sections = '<section><h2>' + (arabic ? "جميع فئات المنتجات" : "All product categories") + '</h2><ul>' + categoryLinks + '</ul></section>';
  } else if (section === "services" && !slug) {
    const serviceSummaries = {
      "equipment-repair": ["Inspection, fault diagnosis and repair for industrial equipment, with a quotation before approved work begins.", "فحص المعدات الصناعية وتشخيص الأعطال والإصلاح بعد اعتماد عرض السعر."],
      "power-tool-repair": ["Repair enquiries for drills, grinders, rotary hammers, breakers and cutters; the exact model and fault are assessed first.", "استفسارات إصلاح المثاقب والجلاخات والمطارق الدوارة والقواطع بعد مراجعة الطراز والعطل."],
      "preventive-maintenance": ["Planned inspection, wear-part checks and condition reporting for equipment covered by an agreed maintenance scope.", "فحص دوري ومراجعة الأجزاء المستهلكة وتقارير الحالة وفق نطاق صيانة متفق عليه."],
      "machinery-maintenance": ["Maintenance enquiries for pumps, motors and generators, including service scope and parts review by model.", "استفسارات صيانة المضخات والمحركات والمولدات مع مراجعة نطاق العمل وقطع الغيار حسب الطراز."],
      "field-service": ["Site inspection and field-service enquiries in Nizwa and elsewhere in Oman, subject to location and schedule confirmation.", "استفسارات الفحص والخدمة الميدانية في نزوى ومناطق عُمان الأخرى بعد تأكيد الموقع والموعد."],
      "spare-parts": ["Model-specific spare-parts sourcing, consumables and cross-reference enquiries; part numbers and compatibility are checked.", "استفسارات توريد قطع الغيار والمواد الاستهلاكية ومطابقة أرقام القطع والتوافق مع الطراز."]
    };
    const serviceRows = Array.from(services).map((serviceSlug) => {
      const label = serviceArabicTitles[serviceSlug] || humanize(serviceSlug);
      const summary = serviceSummaries[serviceSlug] || [
        "Send the equipment make, model, required work and site location so the scope can be reviewed.",
        "أرسل العلامة التجارية والطراز والعمل المطلوب وموقع المعدة لمراجعة نطاق الخدمة."
      ];
      return '<li><a href="' + prefix + '/services/' + serviceSlug + '/">' + htmlEscape(arabic ? label : humanize(serviceSlug)) + '</a><p>' +
        htmlEscape(summary[arabic ? 1 : 0]) + '</p></li>';
    }).join("");
    sections = '<section><h2>' + (arabic ? "خدمات الإصلاح والصيانة وقطع الغيار" : "Repair, maintenance and parts services") + '</h2><p>' +
      (arabic
        ? "تستقبل الصفوة للتجارة استفسارات عن إصلاح الأدوات والمعدات والصيانة الوقائية وخدمة الموقع وتوريد قطع الغيار في نزوى ومناطق أخرى من سلطنة عُمان. يتم تأكيد نطاق العمل والتوفر والموعد والتكلفة قبل الحجز."
        : "Al Safwa Trading accepts enquiries for equipment and power-tool repair, preventive maintenance, field-service visits and spare-parts sourcing in Nizwa and other Oman locations. Scope, availability, timing and cost are confirmed before a booking or job is agreed.") +
      '</p><ul>' + serviceRows + '</ul><p><a href="' + contactUrl + '">' + (arabic ? "إرسال استفسار عن الخدمة" : "Send a service enquiry") + '</a></p></section>';
  } else if (section === "services" && slug) {
    const serviceDetails = {
      "equipment-repair": ["Fault diagnosis, inspection and mechanical or electrical repair enquiries for industrial equipment. Component replacement and post-repair testing are scoped against the exact unit.", "استفسارات تشخيص أعطال المعدات والفحص والإصلاح الميكانيكي أو الكهربائي. يتم تحديد استبدال المكونات واختبار ما بعد الإصلاح وفق الوحدة المحددة."],
      "power-tool-repair": ["Repair enquiries for drills, impact drills, rotary hammers, angle grinders, breakers and cutting tools. Share the make, full model and fault symptoms; a repair quotation is reviewed before work starts.", "استفسارات إصلاح المثاقب ومطارق التكسير والجلاخات وأدوات القطع. أرسل العلامة التجارية والطراز الكامل ووصف العطل لمراجعة عرض الإصلاح قبل بدء العمل."],
      "preventive-maintenance": ["Planned inspection enquiries for equipment condition, lubrication, wear parts and electrical connections. Visit frequency, asset coverage and reporting are agreed for the specific maintenance plan.", "استفسارات الفحص الوقائي لحالة المعدات والتشحيم والأجزاء المستهلكة والتوصيلات الكهربائية. يتم الاتفاق على مواعيد الزيارات والأصول المشمولة والتقارير وفق خطة الصيانة."],
      "machinery-maintenance": ["Maintenance enquiries for motors, pumps and generators, including bearings, seals, alignment and service requirements. Exact scope and parts are assessed by model and application.", "استفسارات صيانة المحركات والمضخات والمولدات، بما في ذلك المحامل والأختام والمحاذاة ومتطلبات الخدمة. يتم تقييم نطاق العمل والقطع وفق الطراز والاستخدام."],
      "field-service": ["Field-service enquiries for on-site inspection, practical repairs and installation or commissioning support. Location, access, scope, timing and availability must be confirmed before a visit is booked.", "استفسارات الخدمة الميدانية للفحص والإصلاحات الممكنة ودعم التركيب والتشغيل. يجب تأكيد الموقع والدخول ونطاق العمل والموعد والتوفر قبل حجز الزيارة."],
      "spare-parts": ["Spare-parts enquiries for consumables and model-specific components. Send the part number, equipment make and model, quantity and a clear photograph or nameplate where available.", "استفسارات قطع الغيار والمواد الاستهلاكية والمكونات المرتبطة بالطراز. أرسل رقم القطعة والعلامة التجارية وطراز المعدة والكمية وصورة واضحة أو لوحة البيانات عند توفرها."]
    };
    const detail = serviceDetails[slug] || [
      "Send the equipment make, exact model, work required and site location so the team can review the scope and confirm whether the service can be arranged.",
      "أرسل العلامة التجارية والطراز الدقيق والعمل المطلوب وموقع المعدة لمراجعة النطاق وتأكيد إمكانية ترتيب الخدمة."
    ];
    sections = '<section><h2>' + (arabic ? "نطاق الخدمة" : "Service scope") + '</h2><p>' +
      htmlEscape(detail[arabic ? 1 : 0]) + '</p><h3>' + (arabic ? "ما المعلومات المطلوبة؟" : "What information should you send?") + '</h3><ul>' +
      (arabic
        ? '<li>نوع المعدة والعلامة التجارية ورقم الطراز.</li><li>وصف العمل أو العطل والنتيجة المطلوبة.</li><li>الكمية أو عدد الأصول وموقع الخدمة.</li><li>صور لوحة البيانات أو القطعة عند توفرها.</li>'
        : '<li>Equipment type, brand and exact model number.</li><li>Fault symptoms or maintenance scope and desired outcome.</li><li>Quantity or number of assets and service location.</li><li>Nameplate, part or equipment photographs where available.</li>') +
      '</ul><p>' + (arabic ? "يتم تأكيد نطاق العمل والتكلفة والموعد قبل أي حجز أو تنفيذ." : "Scope, price and timing are confirmed before a booking or work begins.") +
      '</p><p>' + (arabic
        ? "للمراجعة الفنية، اذكر ظروف التشغيل ومصدر الطاقة ودورة العمل ومتطلبات السلامة وإمكانية فحص المعدة قبل الإصلاح أو الصيانة."
        : "For a useful technical review, note the operating conditions, power supply, duty cycle, site safety requirements and whether the equipment can be inspected before repair or maintenance.") +
      '</p><p><a href="' + contactUrl + '">' + (arabic ? "إرسال استفسار عن الخدمة" : "Send a service enquiry") + '</a></p></section>';
  } else if (section === "about") {
    sections =
      '<section><h2>' + (arabic ? "نبذة عن الشركة" : "Business overview") + '</h2><p>' +
      (arabic
        ? "الصفوة للتجارة مورّد للأدوات والمعدات والآلات الصناعية في سلطنة عُمان، ويقع مقر عملها في نزوى، محافظة الداخلية. يشمل الكتالوج الأدوات الكهربائية واليدوية ومعدات السلامة والمحركات والمضخات والمولدات وقطع الغيار ومعدات المواقع."
        : "Al Safwa Trading is an Oman-based supplier of industrial tools, equipment and machinery operating from Nizwa, Al Dakhiliyah Governorate. Its public catalogue covers power tools, hand tools, safety equipment, motors, pumps, generators, spare parts and related site equipment.") +
      '</p><p>' +
      (arabic
        ? "تتوفر قنوات للاستفسار عن توريد المنتجات وتأجير المعدات والإصلاح والصيانة وقطع الغيار. يتم تأكيد المواصفات والتكوين والسعر والتوفر ومدة التوريد لكل طلب؛ ولا يعني إدراج المنتج توافره الفوري."
        : "The business provides enquiry routes for product supply, equipment rental, repair, maintenance and spare parts. Specifications, configuration, price, availability and lead time are confirmed per request; a catalogue listing is not a live-stock guarantee.") +
      '</p></section>' +
      '<section><h2>' + (arabic ? "طريقة طلب عرض السعر" : "How to request a quotation") + '</h2><p>' +
      (arabic
        ? "أرسل نوع المعدة واستخدامها والعلامة التجارية ورقم الطراز أو القطعة والكمية والموقع. تساعد بيانات لوحة الاسم أو الصور الواضحة على مطابقة المتطلبات قبل إصدار عرض السعر."
        : "Share the equipment type and application, brand, model or part number, quantity and destination. Nameplate details or clear photographs help identify the requirement before a quotation is prepared.") +
      '</p><p><a href="' + prefix + '/request-quote/">' + (arabic ? "طلب عرض سعر" : "Request a quotation") + '</a></p></section>' +
      '<section><h2>' + (arabic ? "موقع العمل" : "Operating location") + '</h2><p>' +
      htmlEscape(businessAddress) +
      '</p><p><a href="' + businessWhatsAppHref + '">' + (arabic ? "التواصل عبر واتساب" : "Contact by WhatsApp") + '</a></p></section>';
  } else if (section === "home" || !section) {
    sections =
      '<section class="business-proof"><h2>' + (arabic ? "تقييم العملاء على Google" : "Independent customer feedback") + '</h2><p>' +
      (arabic
        ? "يعرض الملف التجاري العام للصفوة للتجارة تقييماً قدره " + businessConfig.googleRating.toFixed(1) + " من 5 استناداً إلى " + businessConfig.googleReviewCount + " مراجعة عامة، وتم التحقق من الرقم في " + businessConfig.googleReviewsCheckedOn + ". قد يتغير التقييم وعدد المراجعات مع الوقت."
        : "The public Google Business Profile for Al Safwa Trading showed " + businessConfig.googleRating.toFixed(1) + "/5 from " + businessConfig.googleReviewCount + " public reviews when checked on " + businessConfig.googleReviewsCheckedOn + ". Ratings and review counts can change.") +
      '</p><p><a href="' + businessConfig.googleMapsUrl + '" target="_blank" rel="noopener noreferrer">' +
      (arabic ? "عرض الملف التجاري والمراجعات على Google Maps" : "View the Google Business Profile and reviews") + '</a></p></section>' +
      '<section><h2>' + (arabic ? "معلومات المورد في نزوى" : "Industrial tools and equipment supplier in Nizwa, Oman") + '</h2><p>' +
      (arabic
        ? "الصفوة للتجارة مورد للأدوات والمعدات الصناعية يعمل من نزوى، سنيا، في محافظة الداخلية بسلطنة عُمان. يتيح الكتالوج استكشاف الأدوات الكهربائية واليدوية ومعدات السلامة والمولدات والمضخات والمحركات وقطع الغيار ومعدات المواقع."
        : "Al Safwa Trading is an industrial tools and equipment supplier operating from Nizwa, Sinaya, in Al Dakhiliyah Governorate, Oman. Its catalogue covers power and hand tools, safety equipment, generators, pumps, motors, spare parts and site equipment.") +
      '</p><p>' +
      (arabic
        ? "تبدأ طلبات التوريد والتأجير والإصلاح والصيانة بمراجعة نوع المعدة ورقم الطراز والكمية وموقع الاستخدام. يتم تأكيد التوفر والسعر ومدة التوريد ونطاق الخدمة لكل طلب؛ ولا تمثل القائمة مخزوناً مباشراً أو ضماناً للتوفر."
        : "Supply, rental, repair and maintenance enquiries start with the equipment type, exact model, quantity and site location. Availability, price, lead time and service scope are confirmed per request; catalogue entries are not live-stock guarantees.") +
      '</p><p><a href="' + businessPhoneHref + '">' + (arabic ? "اتصل: " : "Call: ") + htmlEscape(businessConfig.phone) + '</a> · <a href="' + businessWhatsAppHref + '">' +
      (arabic ? "واتساب" : "WhatsApp") + '</a> · <a rel="nofollow" href="' + prefix + '/request-quote/">' +
      (arabic ? "طلب عرض سعر" : "Request a quotation") + '</a></p></section>' +
      '<section><h2>' + (arabic ? "أسئلة شائعة للمشترين" : "Buyer questions") + '</h2>' +
      '<h3>' + (arabic ? "أين يقع الصفوة للتجارة؟" : "Where is Al Safwa Trading located?") + '</h3><p>' +
      (arabic
        ? "يقع مقر العمل في نزوى، سنيا، محافظة الداخلية، سلطنة عُمان. يمكن إرسال استفسارات من مواقع أخرى في عُمان، ويتم تأكيد التغطية والنقل أو الزيارة بحسب الطلب."
        : "The operating base is in Nizwa, Sinaya, Al Dakhiliyah Governorate, Oman. Enquiries from other Oman locations can be submitted; delivery, site coverage and visits are confirmed for each request.") +
      '</p><h3>' + (arabic ? "هل يعرض الكتالوج المخزون المباشر؟" : "Does the catalogue show live inventory?") + '</h3><p>' +
      (arabic
        ? "لا. الكتالوج مرجع للمنتجات والطرازات المدرجة. يجب تأكيد الكمية المتاحة والسعر والتكوين ومدة التوريد مع الفريق قبل الطلب."
        : "No. The catalogue is a reference to listed products and models. Confirm current quantity, price, configuration and lead time with the team before ordering.") +
      '</p><h3>' + (arabic ? "كيف أطلب عرض سعر؟" : "How do I request a quotation?") + '</h3><p>' +
      (arabic
        ? "أرسل اسم المنتج والعلامة التجارية ورقم الطراز أو القطعة والكمية والمواصفات وموقع التسليم. تساعد صورة لوحة البيانات على مطابقة الإصدار الصحيح."
        : "Send the product name, brand, exact model or part number, quantity, specifications and delivery location. A nameplate photograph can help identify the correct variant.") +
      '</p></section>' +
      '<section class="static-home-enquiry"><h2>' + (arabic ? "أرسل استفسارك إلى الصفوة للتجارة" : "Send an enquiry to Al Safwa Trading") + '</h2><p>' +
      (arabic ? "أدخل نوع المنتج أو الخدمة والطراز المطلوب للانتقال إلى نموذج عرض السعر. يمكن إرسال تفاصيل الكمية والموقع والمواصفات في النموذج الكامل." :
        "Start a quotation request with the product or service and exact model. Add quantity, site location and specifications in the full enquiry form.") +
      '</p><form class="static-quote-start" action="' + prefix + '/request-quote/" method="get">' +
      '<label for="static-home-product">' + (arabic ? "المنتج أو الخدمة" : "Product or service") + '</label>' +
      '<input id="static-home-product" name="product" type="text" maxlength="180" required placeholder="' + (arabic ? "المعدة أو الخدمة المطلوبة" : "Product, equipment or service") + '" />' +
      '<label for="static-home-model">' + (arabic ? "رقم الطراز أو القطعة" : "Model or part number") + '</label>' +
      '<input id="static-home-model" name="model" type="text" maxlength="120" placeholder="' + (arabic ? "رقم الطراز إن وجد" : "Exact model, if known") + '" />' +
      '<button type="submit">' + (arabic ? "متابعة إلى نموذج عرض السعر" : "Continue to quotation form") + '</button></form></section>' +
      '<section><h2>' + (arabic ? "الفئات الرئيسية" : "Main categories") + '</h2><ul>' + categoryLinks.slice(0, 14000) + '</ul></section>' +
      '<section><h2>' + (arabic ? "منتجات مختارة من الكتالوج" : "Selected catalogue products") + '</h2><ul>' + productLinks.slice(0, 18000) + '</ul></section>';
  } else if (section === "contact") {
    sections = '<section><h2>' + (arabic ? "اتصل بالصفوة للتجارة في نزوى" : "Contact Al Safwa Trading in Nizwa") + '</h2><p>' +
      (arabic ? "الهاتف وواتساب: " : "Business phone and WhatsApp: ") +
      '<a href="' + businessPhoneHref + '">' + htmlEscape(businessConfig.phone) + '</a> · ' +
      '<a href="' + businessWhatsAppHref + '">' + (arabic ? "راسلنا عبر واتساب" : "Message us on WhatsApp") + '</a></p>' +
      '<p>' + (arabic ? "عنوان المتجر: " : "Shop address: ") + htmlEscape(businessAddress) + '</p>' +
      '<p>' + (arabic
        ? "للحصول على رد مفيد، أرسل اسم المنتج أو الخدمة والعلامة التجارية ورقم الطراز أو القطعة والكمية وموقع الاستخدام أو التسليم. يمكن إرفاق صورة لوحة البيانات أو صورة القطعة عبر واتساب."
        : "To help the team route your enquiry, include the product or service, brand, exact model or part number, quantity and intended use or delivery location. A clear nameplate or part photograph can help identify the requirement.") +
      '</p><p>' + (arabic
        ? "تُراجع الاستفسارات المتعلقة بتوريد الأدوات والمعدات الصناعية وقطع الغيار والتأجير والإصلاح والصيانة. لا يمثل إدراج المنتج تأكيداً للمخزون أو السعر؛ يتم التحقق من التفاصيل في عرض السعر."
        : "Enquiries can cover industrial tools and equipment, spare parts, rental, repair and maintenance. A catalogue listing is not confirmation of stock or price; those details are checked for the quotation.") +
      '</p><p><a rel="nofollow" href="' + prefix + '/request-quote/">' + (arabic ? "إرسال طلب عرض سعر" : "Send a quotation request") +
      '</a> · <a href="' + businessWhatsAppHref + '">' + (arabic ? "التواصل عبر واتساب" : "Contact on WhatsApp") + '</a></p>' +
      '<form class="static-quote-start" action="' + prefix + '/request-quote/" method="get">' +
      '<label for="static-quote-product">' + (arabic ? "ما المنتج أو المعدة التي تحتاجها؟" : "What product or equipment do you need?") + '</label>' +
      '<input id="static-quote-product" name="product" type="text" maxlength="180" required placeholder="' + (arabic ? "اسم المنتج أو الطراز" : "Product name or model") + '" />' +
      '<button type="submit">' + (arabic ? "متابعة إلى نموذج عرض السعر" : "Continue to the quotation form") + '</button></form></section>';
  } else if (section === "rental") {
    sections = '<section><h2>' + (arabic ? "استفسارات تأجير المعدات في عُمان" : "Equipment rental enquiries in Oman") + '</h2><p>' +
      (arabic
        ? "أرسل نوع المعدة والعلامة التجارية والطراز أو السعة المطلوبة، وتاريخ بدء التأجير ومدته وموقع المشروع والاستخدام المتوقع. يمكن أن تكون المدة يومية أو أسبوعية أو شهرية وفق العرض المتفق عليه."
        : "Send the equipment type, brand, exact model or required capacity, rental start date, duration, site location and expected usage. Enquiries may be daily, weekly or monthly, subject to the written quotation.") +
      '</p><p>' + (arabic
        ? "يجب توضيح حالة الموقع ومتطلبات الدخول والنقل والحاجة إلى مشغل أو ملحقات. يتم تأكيد مصدر المعدة والتوفر والحالة والنقل والصيانة والاستجابة للأعطال وأي مشغل أو بديل ضمن شروط الوحدة والعقد المحددين."
        : "Include site conditions, access and transport requirements, and whether an operator or accessories are needed. Equipment sourcing, availability, condition, transport, maintenance, breakdown support, operator provision and any replacement arrangement are confirmed for the specific unit and rental agreement.") +
      '</p><p>' + (arabic
        ? "لا تمثل صور المعدات أو عناصر الكتالوج تأكيداً لوجود وحدة مملوكة أو متاحة فوراً لدى الصفوة للتجارة. لا يتم تأكيد السعر أو الحجز حتى يصدر عرض مكتوب."
        : "Catalogue entries and reference photographs do not confirm an Al Safwa-owned or immediately available unit. Price and booking are not confirmed until a written quotation is issued.") +
      '</p><p><a rel="nofollow" href="' + prefix + '/request-quote/?intent=rental">' + (arabic ? "طلب عرض تأجير" : "Request a rental quotation") +
      '</a> · <a href="' + contactUrl + '">' + (arabic ? "التواصل مع فريق الصفوة" : "Contact the Al Safwa team") + '</a></p></section>';
  } else if (section === "industrial-tools-nizwa") {
    sections = '<section><h2>Nizwa Industrial Estate and Al Dakhiliyah supply enquiries</h2><p>Al Safwa Trading operates from its published shop locality in Nizwa, Sinaya. Contractors and workshops working in Nizwa Industrial Estate and nearby Al Dakhiliyah can submit industrial tool, hand-tool, PPE, motor, pump, generator, site-equipment and spare-parts requirements for review.</p><p>Catalogue listings are not live-stock guarantees. Exact model, availability, price, transport and site-delivery terms are confirmed in the quotation.</p></section>' +
      '<section><h2>Request a Nizwa project quotation</h2><p>Include the BOQ, exact site, equipment specifications, quantities and required-on-site date. <a href="' + prefix + '/request-quote/?intent=tender">Submit your project BOQ</a> or <a href="' + businessWhatsAppHref + '">contact Al Safwa on WhatsApp</a>.</p></section>';
  } else if (section === "compliance") {
    sections =
      '<section><h2>Company registration and vendor documents</h2><p>Al Safwa Trading provides current company-registration and Oman VAT documentation to procurement teams as part of a vendor-onboarding request. Ask for the latest copies and identifiers through the business contact channel. OCCI evidence is shared where applicable and current; bank-document availability is confirmed individually and any approved bank letter is shared securely.</p></section>' +
      '<section><h2>JSRS and operator registration</h2><p>This website does not claim active JSRS certification, PDO approval, OQ approval or any operator-approved-vendor status. The current registration position and tender eligibility must be checked against the relevant portal and tender requirement before being represented to a buyer.</p></section>' +
      '<section><h2>Corporate LPO and Oman VAT invoices</h2><p>Official corporate Local Purchase Order enquiries are considered subject to order review and agreed terms. Oman VAT tax invoices can be issued for eligible supplies. Credit limits, payment terms, prices, stock and delivery commitments are confirmed in the written quotation.</p></section>' +
      '<section><h2>Request the vendor pack</h2><p>Request the current company profile, CR and VAT documents, OCCI evidence where applicable, and bank letter through the secure vendor-pack contact route. A public PDF download is not provided until the documents have been checked and assembled for release.</p><p><a href="' + businessWhatsAppHref + '">Request vendor pack on WhatsApp</a> · <a href="' + prefix + '/contact/">Business contact</a></p></section>';
  } else if (section === "sectors" && slug === "mep-contractors") {
    sections =
      '<section><h2>MEP, electrical and construction supply</h2><p>Al Safwa Trading accepts contractor enquiries for power tools, hand tools, PPE, site equipment, motors, pumps, workshop tools and related spare-parts supply. Share exact makes, models, technical ratings, unit quantities and required-on-site dates so each line can be checked before pricing.</p><ul><li>Drilling, cutting, grinding and fastening tools</li><li>Mechanical and electrical workshop equipment</li><li>Personal protective and site-safety equipment</li><li>Pumps, motors, maintenance items and spare parts</li><li>Multi-line project BOQ and phased delivery enquiries</li></ul></section>' +
      '<section><h2>BOQ and procurement coordination</h2><p>Submit the BOQ with approved brands, accepted equivalents, delivery stages, site access requirements and submittal documentation. Corporate LPO and Oman VAT invoice requirements can be included in the quotation brief; credit and payment terms are agreed before order confirmation.</p><p><a href="' + prefix + '/request-quote/?intent=tender">Submit an MEP BOQ</a></p></section>';
  } else if (section === "sectors" && slug === "oil-gas") {
    sections =
      '<section><h2>Industrial maintenance and MRO supply</h2><p>Submit equipment nameplates, maintenance schedules and exact part references for industrial tools, pumps, motors, generators, workshop equipment, PPE and spare-parts enquiries. Multi-line BOQs can be reviewed for planned maintenance and contractor procurement.</p></section>' +
      '<section><h2>Operator and hazardous-area requirements</h2><p>For PDO, OQ or other operator-related projects, provide the project owner, worksite, technical standard, hazardous-area classification and approved-vendor requirements. Spark-resistant, intrinsically safe or certified equipment must be specified by exact model and standard. Do not assume a general-purpose catalogue item is suitable for a hazardous area.</p></section>' +
      '<section><h2>Supplier approval and JSRS status</h2><p>This page does not claim PDO approval, OQ approval, JSRS certification or an operator-approved-vendor status. Current registration status and eligibility must be checked against the specific tender and portal requirements.</p><p><a href="' + prefix + '/request-quote/?intent=tender">Submit an industrial BOQ</a></p></section>';
  } else if (section === "locations") {
    const locationCopy = {
      duqm: ["Duqm and SEZAD project supply enquiries", "Al Safwa Trading reviews industrial tool, site-equipment, PPE, pump, motor, generator and maintenance supply requirements for Duqm from its Nizwa base. Submit the BOQ, exact destination, required-on-site date, site contact and any gate or vehicle-access rules.", "There is no local Duqm warehouse or stockholding claim. Availability, sourcing, freight option, transport cost, packaging, unloading and realistic lead time are confirmed for the actual order."],
      sohar: ["Sohar and Sohar Freezone industrial enquiries", "Al Safwa Trading reviews plant, workshop, factory and contractor requirements for Sohar from Nizwa. Submit equipment models, technical data, quantities and the exact delivery point for a project quotation.", "This page does not imply a Sohar branch, warehouse or locally held stock. Port or freezone access, sourcing, freight, transport method, delivery sequence and lead time are confirmed per request."],
      muscat: ["Muscat, Ghala and Rusayl supply enquiries", "Send project requirements for Ghala, Rusayl, Muscat workshops, warehouses and construction sites to Al Safwa Trading in Nizwa. The team reviews exact make, model, quantity and delivery destination before confirming the supply route.", "This page does not claim a Muscat showroom, branch or warehouse. Product availability, supplier lead time, transport option, freight cost and site-delivery arrangements are confirmed in the quotation."]
    };
    const entry = locationCopy[slug] || locationCopy.duqm;
    sections = '<section><h2>' + entry[0] + '</h2><p>' + entry[1] + '</p></section>' +
      '<section><h2>Delivery, stock and logistics</h2><p>' + entry[2] + '</p><p><a href="' + prefix + '/request-quote/?intent=tender">Send project BOQ</a> · <a href="' + businessWhatsAppHref + '">Discuss delivery on WhatsApp</a></p></section>' +
      '<section><h2>Other Oman coverage</h2><p><a href="/industrial-tools-nizwa/">Nizwa industrial tools and equipment</a> · <a href="/locations/duqm/">Duqm</a> · <a href="/locations/sohar/">Sohar</a> · <a href="/locations/muscat/">Muscat</a></p></section>';
  } else if (section === "repair") {
    sections = '<section><h2>' + (arabic ? "طلب فحص وإصلاح المعدات" : "Equipment inspection and repair enquiry") + '</h2><p>' +
      (arabic
        ? "اذكر نوع المعدة والعلامة التجارية والطراز الكامل ورقم المسلسل عند توفره، مع وصف العطل ومتى بدأ وموقع المعدة. أرفق صور لوحة البيانات والجزء المتضرر إن أمكن."
        : "Include the equipment type, brand, full model and serial number where available, together with the fault symptoms, when the issue began and the equipment location. Add a nameplate or fault photograph where possible.") +
      '</p><p>' + (arabic
        ? "تغطي الاستفسارات أدوات الطاقة والمضخات والمحركات والمولدات والمعدات الصناعية. تتم مراجعة إمكانية الفحص وطريقة الاستلام أو الزيارة وتوفر القطع ونطاق العمل وفق المعدة والموقع."
        : "Enquiries may cover power tools, pumps, motors, generators and industrial equipment. Inspection route, workshop drop-off or possible site visit, parts sourcing and scope are reviewed for the specific unit and location.") +
      '</p><p>' + (arabic
        ? "يتم تقديم نطاق العمل والتكلفة للموافقة قبل بدء الإصلاح. لا يعني إرسال الطلب حجز موعد أو تأكيد توافر فني أو قطعة غيار."
        : "The proposed work scope and cost are submitted for approval before repair work begins. Sending an enquiry does not itself book a visit or confirm technician or parts availability.") +
      '</p><p><a href="' + businessWhatsAppHref + '">' + (arabic ? "إرسال صور عبر واتساب" : "Send equipment photos on WhatsApp") +
      '</a> · <a href="' + contactUrl + '">' + (arabic ? "معلومات التواصل" : "Contact details") + '</a></p></section>';
  } else if (section === "return-policy") {
    const sourceSections = arabic ? returnPolicyContent.arSections : returnPolicyContent.sections;
    const policySections = sourceSections.map((entry) => {
      const paragraphs = (entry.paragraphs || []).map((paragraph) => '<p>' + htmlEscape(paragraph) + '</p>').join("");
      const list = (entry.items || []).length
        ? '<' + (entry.listType === "ordered" ? "ol" : "ul") + '>' +
          entry.items.map((item) => '<li>' + htmlEscape(item) + '</li>').join("") +
          '</' + (entry.listType === "ordered" ? "ol" : "ul") + '>'
        : "";
      const links = (entry.links || []).map((link) =>
        '<p><a href="' + htmlEscape(link.url) + '">' + htmlEscape(link.label) + '</a></p>'
      ).join("");
      return '<section id="policy-' + htmlEscape(entry.id) + '"><h2>' + htmlEscape(entry.title) + '</h2>' +
        paragraphs + list + links + '</section>';
    }).join("");
    sections =
      '<section class="return-policy-overview"><h2>' + (arabic ? "نهجنا في خدمة العملاء" : "Our approach") + '</h2><p>' +
      htmlEscape(arabic ? returnPolicyContent.arIntro : returnPolicyContent.intro) + '</p>' +
      '<p>' + (arabic ? "آخر مراجعة: " : "Last reviewed: ") + htmlEscape(returnPolicyContent.lastReviewed) + '</p></section>' +
      policySections +
      '<section><h2>' + (arabic ? "المرجع القانوني الرسمي" : "Official legal reference") + '</h2><p>' +
      (arabic
        ? "هذه الصفحة دليل عملي للعملاء وليست استشارة قانونية. يرجى الرجوع إلى القانون واللائحة التنفيذية المنشورين رسمياً. وعند اختلاف أي ملخص هنا مع حكم قانوني إلزامي، تكون الأولوية للنص القانوني."
        : "This page is a practical customer guide, not legal advice. Read the official law and Executive Regulation for the legal text. Where a mandatory legal requirement differs from this summary, the law prevails.") +
      '</p><p><a href="' + htmlEscape(returnPolicyContent.legalSourceUrl) + '" target="_blank" rel="noopener noreferrer">' +
      htmlEscape(arabic ? returnPolicyContent.legalSourceLabelAr : returnPolicyContent.legalSourceLabel) + '</a></p></section>' +
      '<section><h2>' + (arabic ? "بيانات التواصل مع المتجر" : "Shop contact details") + '</h2><p>' +
      htmlEscape(businessConfig.name) + '</p><p>' +
      htmlEscape(businessConfig.addressLine1 + ", " + businessConfig.addressLine2) + '</p><p>' +
      (arabic ? "الهاتف وواتساب: " : "Telephone / WhatsApp: ") + htmlEscape(businessConfig.phone) +
      '</p><p><a href="' + businessWhatsAppHref + '">' + (arabic ? "تواصل معنا عبر واتساب" : "Contact us on WhatsApp") + '</a> · ' +
      '<a href="' + contactUrl + '">' + (arabic ? "صفحة التواصل" : "Website contact page") + '</a></p></section>';
  } else if (section === "catalogue-qr") {
    sections = '<section><h2>' + (arabic ? "استخدام رمز كتالوج الصفوة" : "Using the Al Safwa catalogue QR code") + '</h2><p>' +
      (arabic
        ? "امسح رمز QR بكاميرا الهاتف لفتح موقع الصفوة للتجارة والانتقال إلى كتالوج الأدوات والمعدات الصناعية. استخدم البحث أو فئات المنتجات للوصول إلى العلامة التجارية والطراز المطلوب."
        : "Scan the QR code with your phone camera to open the Al Safwa Trading website and browse the industrial tools and equipment catalogue. Use product search and category or brand links to locate the relevant item or model.") +
      '</p><p>' + (arabic
        ? "عند الاستفسار، أرسل رابط المنتج أو اسمه ورقم الطراز والكمية وموقع التسليم. تساعد صورة لوحة البيانات على مطابقة المنتج عند اختلاف الإصدارات."
        : "For an enquiry, share the product URL or name, model number, required quantity and delivery location. A nameplate photograph helps distinguish variants when models have similar names.") +
      '</p><p>' + (arabic
        ? "رمز الكتالوج يسهّل الوصول إلى صفحات المنتجات؛ ولا يعرض مخزوناً لحظياً أو يؤكد السعر أو موعد التوريد. يتم تأكيد هذه التفاصيل في عرض السعر."
        : "The QR code is a shortcut to catalogue pages; it does not show live stock or confirm price or delivery timing. Those details are confirmed in the quotation.") +
      '</p><p><a href="' + productsUrl + '">' + (arabic ? "تصفح المنتجات" : "Browse products") + '</a> · <a href="' + contactUrl + '">' + (arabic ? "إرسال استفسار" : "Send an enquiry") + '</a></p></section>';
  } else if (section === "request-quote") {
    sections = '<section><h2>' + (arabic ? "معلومات طلب السعر" : "Quotation information") + '</h2><p>' +
      (arabic ? "يرجى تضمين المنتج ورقم الطراز والكمية ومتطلبات الموقع حتى يتم تأكيد السعر والتوفر." :
        "Include the product, exact model, quantity and site requirements so price and availability can be confirmed.") +
      '</p><p>' + (arabic
        ? "للطلبات متعددة البنود أو المشاريع، أرفق قائمة الكميات والمواصفات والعلامات التجارية المقبولة وموقع التسليم والموعد المطلوب."
        : "For multi-line or project enquiries, include the bill of quantities, technical specifications, acceptable brands, delivery location and required-on-site date.") +
      '</p><p><a href="' + contactUrl + '">' + (arabic ? "معلومات التواصل" : "Contact details") + '</a></p></section>';
  } else {
    sections = '<section><h2>' + (arabic ? "معلومات إضافية" : "Further information") + '</h2><p>' +
      (arabic ? "تواصل مع الصفوة للتجارة لتأكيد نطاق الخدمة والتفاصيل والأسعار." :
        "Contact Al Safwa Trading to confirm scope, details and pricing.") + '</p></section>';
  }

  const isHome = route === "/" || route === "/ar" || route === "/ar/";
  const parentLabel = section === "faq" ? (arabic ? "الأسئلة الشائعة" : "FAQs")
    : section === "about" ? (arabic ? "من نحن" : "About Al Safwa")
    : section === "products" ? (arabic ? "المنتجات" : "Products")
    : section === "brands" ? (arabic ? "العلامات التجارية" : "Brands")
    : section === "categories" ? (arabic ? "الفئات" : "Categories")
    : section === "services" ? (arabic ? "الخدمات" : "Services")
    : section === "sectors" ? "Industry sectors"
    : section === "locations" ? "Oman delivery locations"
    : section === "compliance" ? "Vendor onboarding"
    : (arabic ? "الرئيسية" : "Home");
  const breadcrumb = isHome ? "" :
    '<nav aria-label="' + (arabic ? "مسار التنقل" : "Breadcrumb") + '"><a href="' + homeUrl + '">' +
    (arabic ? "الرئيسية" : "Home") + '</a> / <span>' + htmlEscape(parentLabel) + '</span>' +
    (slug ? ' / <span>' + htmlEscape(humanize(slug)) + '</span>' : "") + '</nav>';
  const body = (arabic
    ? '<main id="static-route-content" lang="ar-OM" dir="rtl">'
    : '<main id="static-route-content" lang="en-OM">') +
    breadcrumb +
    '<article><h1>' + htmlEscape(title) + '</h1>' +
    '<p>' + htmlEscape(description) + '</p>' +
    '<nav aria-label="' + (arabic ? "روابط سريعة" : "Quick links") + '">' + quickLinks + '</nav>' +
    sections + '</article></main>';
  const pageUrl = site + (route === "/" ? "/" : route + "/");
  const jsonLd = [{
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": pageUrl + "#webpage",
    name: title,
    description,
    url: pageUrl,
    inLanguage: arabic ? "ar-OM" : "en-OM",
    isPartOf: { "@id": site + "/#website" },
  }];
  if (!isHome) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: arabic ? "الرئيسية" : "Home", item: site + (arabic ? "/ar/" : "/") },
        { "@type": "ListItem", position: 2, name: parentLabel, item: pageUrl },
      ],
    });
  }
  if (faqPageSchema) jsonLd.push(faqPageSchema);
  return { body, jsonLd };
}

for (const record of productRecords) {
  products.add(String(record.slug).toLowerCase());
  const name = String(record.name || humanize(record.slug));
  const model = String(record.model_number || "").trim();
  const productTitle = productSeoTitle(record, false);
  const productSummary = productCatalogueSummary(record)
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220).replace(/[\s.,;:!?-]+$/, "");
  const description = truncateTitlePart(productSummary +
    ". Listed by Al Safwa Trading in Nizwa, Oman. Contact us for a quotation; price and availability are confirmed per enquiry.", 155);
  const route = "/products/" + String(record.slug).toLowerCase();
  // Do not emit Product rich-result markup until this catalogue has a real,
  // publicly verifiable price or genuine review data. Quote-only products must
  // not be given fabricated Offer prices or review signals.
  pages.set(route, [productTitle, description]);
}
for (const slug of products) {
  if (!pages.has("/products/" + slug)) pages.set("/products/" + slug, [humanize(slug) + " — Al Safwa Trading, Nizwa Oman", humanize(slug) + " listed by Al Safwa Trading in Nizwa, Oman. Contact us for a quotation."]);
}

const arabicStaticPages = new Map([
  ["/ar/products", ["كتالوج الأدوات والمعدات الصناعية في نزوى | الصفوة للتجارة", "تصفح الأدوات الكهربائية ومعدات السلامة والمحركات والمضخات وقطع الغيار في نزوى، سلطنة عُمان. تواصل معنا لطلب عرض سعر."]],
  ["/ar/about", ["من نحن | الصفوة للتجارة في عُمان", "تعرّف على الصفوة للتجارة، مورّد الأدوات والمعدات والآلات الصناعية في سلطنة عُمان، ومقره في نزوى. تعرّف على مجالات التوريد وطلبات التأجير والإصلاح والصيانة وآلية طلب عرض السعر."]],
  ["/ar/faq", ["الأسئلة الشائعة حول المعدات الصناعية | الصفوة للتجارة", "إجابات عن توريد المعدات الصناعية والأدوات الكهربائية وتأجير الآلات وقطع الغيار والإصلاح وطلبات عروض الأسعار من الصفوة للتجارة في نزوى، سلطنة عُمان."]],
  ["/ar/return-policy", ["سياسة الإرجاع والاسترداد والضمان | الصفوة للتجارة", "دليل العملاء والشركات في عُمان بشأن إرجاع المنتجات المعيبة والاستبدال والاسترداد والضمان والتأجير والطلبات التجارية."]],
  ["/ar/brands", ["العلامات التجارية للأدوات الصناعية في عُمان | الصفوة للتجارة", "تصفح العلامات التجارية للأدوات والمعدات الصناعية المدرجة لدى الصفوة للتجارة في نزوى، سلطنة عُمان."]],
  ["/ar/rental", ["تأجير المعدات في نزوى وعُمان | الصفوة للتجارة", "استفسر عن تأجير الأدوات والمولدات ومعدات المواقع من الصفوة للتجارة في نزوى، سلطنة عُمان، لمشاريعك في مختلف المحافظات."]],
  ["/ar/services", ["إصلاح المعدات والصيانة في نزوى | الصفوة للتجارة", "خدمات إصلاح المعدات والأدوات الكهربائية والصيانة الوقائية وقطع الغيار والدعم الميداني في نزوى، سلطنة عُمان."]],
  ["/ar/repair", ["إصلاح الأدوات والمعدات في نزوى | الصفوة للتجارة", "أرسل طراز المعدة وتفاصيل العطل لطلب التشخيص والإصلاح من الصفوة للتجارة في نزوى، سلطنة عُمان."]],
  ["/ar/request-quote", ["طلب عرض سعر للمعدات الصناعية في عُمان | الصفوة للتجارة", "اطلب تسعير الأدوات والمعدات الصناعية وقطع الغيار والتأجير من الصفوة للتجارة في نزوى، سلطنة عُمان."]],
  ["/ar/contact", ["تواصل مع الصفوة للتجارة في نزوى، عُمان", "تواصل مع الصفوة للتجارة في نزوى، محافظة الداخلية، سلطنة عُمان عبر الهاتف أو واتساب أو موقع المتجر على خرائط Google."]],
  ["/ar/catalogue-qr", ["رمز QR لكتالوج الصفوة للتجارة في عُمان", "احفظ أو اطبع رمز QR لفتح كتالوج الأدوات والمعدات الصناعية لدى الصفوة للتجارة في نزوى، سلطنة عُمان. شارك الكتالوج واطلب عرض سعر."]],
  ["/ar/industrial-tools-nizwa", ["الأدوات والمعدات الصناعية في نزوى، عُمان | الصفوة للتجارة", "تصفح الأدوات الكهربائية واليدوية ومعدات السلامة والمحركات والمضخات وقطع الغيار المدرجة لدى الصفوة للتجارة في نزوى، سلطنة عُمان."]],
]);
for (const [route, details] of arabicStaticPages) pages.set(route, details);

const serviceArabicTitles = {
  "equipment-repair": "إصلاح المعدات",
  "power-tool-repair": "إصلاح الأدوات الكهربائية",
  "preventive-maintenance": "الصيانة الوقائية",
  "machinery-maintenance": "صيانة الآلات",
  "field-service": "الخدمة الميدانية",
  "spare-parts": "توريد قطع الغيار",
};
for (const [route, details] of Array.from(pages.entries())) {
  if (route === "/ar" || route.startsWith("/ar/")) continue;
  const arRoute = route === "/" ? "/ar" : "/ar" + route.toLowerCase();
  if (pages.has(arRoute)) continue;
  let title = details[0];
  let description = "الصفوة للتجارة في سلطنة عُمان. تواصل معنا لمعرفة الأسعار وطلب عرض سعر.";
  if (route.startsWith("/products/")) {
    const productSlug = route.slice("/products/".length);
    const productRecord = productBySlug.get(productSlug);
    if (productRecord) {
      const brandName = productBrand(productRecord);
      const category = productCategory(productRecord);
      const productLabel = arabicProductName(productRecord);
      const model = String(productRecord.model_number || "").trim();
      title = productSeoTitle(productRecord, true);
      description = "تفاصيل " + productLabel + " ضمن فئة " + arabicCategoryName(category?.name) +
        (model ? "، رقم الطراز " + model : "") +
        ". راجع البيانات الفنية المسجلة وتواصل مع الصفوة للتجارة في نزوى، سلطنة عُمان لتأكيد التكوين والسعر والتوفر. العلامة التجارية: " + brandName + ".";
    } else {
      title = "تفاصيل المنتج الصناعي | الصفوة للتجارة";
      description = "راجع تفاصيل المنتج ورقم الطراز والبيانات الفنية المتاحة، ثم تواصل مع الصفوة للتجارة في نزوى، سلطنة عُمان لطلب عرض سعر.";
    }
  } else if (route.startsWith("/brands/")) {
    const brandSlug = route.slice("/brands/".length).toLowerCase();
    const brandRecord = brandBySlug.get(brandSlug);
    title = brandRecord?.meta_title_ar || ("منتجات " + arabicBrandName(brandRecord || humanize(brandSlug)) + " | الصفوة للتجارة");
    description = brandRecord?.meta_description_ar || brandRecord?.description_ar || "تصفح المنتجات المدرجة لهذه العلامة التجارية لدى الصفوة للتجارة في سلطنة عُمان.";
  } else if (route.startsWith("/categories/")) {
    const categorySlug = route.slice("/categories/".length).toLowerCase();
    const categoryRecord = categoryBySlug.get(categorySlug);
    title = categoryRecord?.seo_title_ar || (arabicCategoryName(categoryRecord?.name) + " | الصفوة للتجارة");
    description = categoryRecord?.seo_description_ar || categoryRecord?.description_ar || categoryRecord?.blurb_ar || "تصفح المنتجات المدرجة في هذه الفئة لدى الصفوة للتجارة في سلطنة عُمان.";
  } else if (route.startsWith("/services/")) {
    const serviceSlug = route.split("/").pop();
    title = (serviceArabicTitles[serviceSlug] || "خدمات المعدات") + " | الصفوة للتجارة";
    description = "تواصل مع الصفوة للتجارة لتأكيد نطاق الخدمة والتكلفة.";
  }
  pages.set(arRoute, [title, description, details[2]]);
}

for (const [route, details] of pages) {
  pages.set(route, [truncateTitlePart(details[0], 60), truncateTitlePart(details[1], 155), details[2]]);
}

let rootHtml = await readFile(path.join(dist, "index.html"), "utf8");
rootHtml = rootHtml
  .replaceAll("__BUSINESS_NAME__", escapeHtml(businessConfig.name))
  .replaceAll("__BUSINESS_PHONE__", escapeHtml(businessConfig.phone))
  .replaceAll("__BUSINESS_ADDRESS_LINE_1__", escapeHtml(businessConfig.addressLine1))
  .replaceAll("__BUSINESS_ADDRESS_LINE_2__", escapeHtml(businessConfig.addressLine2))
  .replaceAll("__BUSINESS_MAPS_URL__", escapeHtml(businessConfig.googleMapsUrl))
  .replaceAll("__BUSINESS_LATITUDE__", String(businessConfig.latitude))
  .replaceAll("__BUSINESS_LONGITUDE__", String(businessConfig.longitude));
const staticPrerenderStyles = `
  <style id="static-product-prerender-styles">
    html.static-product-prerender-active #root { display: none !important; }
    #static-product-prerender { min-height: 60vh; padding: clamp(24px, 5vw, 64px) 20px; background: #f5f3ee; color: #17191d; font-family: Arial, Helvetica, sans-serif; line-height: 1.65; }
    #static-product-prerender main { width: min(100%, 1120px); margin: 0 auto; }
    #static-product-prerender nav { margin-bottom: 28px; color: #62666d; font-size: 13px; }
    #static-product-prerender a { color: #c9441c; text-underline-offset: 3px; }
    #static-product-prerender h1 { margin: 0 0 20px; font-size: clamp(28px, 4vw, 44px); line-height: 1.12; }
    #static-product-prerender h2 { margin: 28px 0 10px; font-size: 20px; }
    #static-product-prerender figure { margin: 24px 0; }
    #static-product-prerender img { display: block; width: min(100%, 560px); height: auto; max-height: 520px; object-fit: contain; background: #fff; }
    #static-product-prerender .product-specifications { width: 100%; border-collapse: collapse; }
    #static-product-prerender .product-specifications th, #static-product-prerender .product-specifications td { padding: 12px; border: 1px solid rgba(23,25,29,.14); text-align: start; vertical-align: top; }
    #static-product-prerender .product-specifications th { width: 38%; background: #fff; color: #62666d; font-weight: 600; }
    #static-product-prerender .product-faq { margin-top: 28px; }
    #static-product-prerender .product-faq details { margin: 10px 0; padding: 14px; border: 1px solid rgba(23,25,29,.14); background: #fff; }
    #static-product-prerender .product-faq summary { cursor: pointer; font-weight: 600; }
    #static-product-prerender .product-faq p { margin-top: 9px; }
    #static-product-prerender ul { padding-inline-start: 24px; }
    #static-product-prerender li { margin: 8px 0; }
  </style>`;
function injectStaticPrerender(html, body) {
  const marker = '<div id="root"></div>';
  if (!html.includes(marker)) throw new Error("Missing root mount during static route generation.");
  html = html.replace(/<html([^>]*)>/i, (_tag, attributes) =>
    '<html' + attributes.replace(/\s+class="[^"]*"/i, "") + ' class="static-product-prerender-active">'
  );
  if (!html.includes('id="static-product-prerender-styles"')) {
    html = html.replace("</head>", staticPrerenderStyles + "</head>");
  }
  return html.replace(marker, '<div id="static-product-prerender">' + body + '</div>' + marker);
}
function escapeHtml(value) { return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }
function replaceMeta(html, key, value, attribute = "name") {
  const expression = new RegExp('(<meta[^>]*' + attribute + '="' + key + '"[^>]*content=")[^"]*(")', "i");
  return html.replace(expression, "$1" + escapeHtml(value) + "$2");
}
for (const [route, details] of pages) {
  const localizedRecordMatch = route.match(/^\/ar\/products\/([A-Za-z0-9-]+)$/);
  const localizedRecord = localizedRecordMatch ? productBySlug.get(localizedRecordMatch[1]) : null;
  const localizedBrandMatch = route.match(/^\/ar\/brands\/([A-Za-z0-9-]+)$/);
  const localizedCategoryMatch = route.match(/^\/ar\/categories\/([A-Za-z0-9-]+)$/);
  const localizedBrand = localizedBrandMatch ? brandBySlug.get(localizedBrandMatch[1].toLowerCase()) : null;
  const localizedCategory = localizedCategoryMatch ? categoryBySlug.get(localizedCategoryMatch[1].toLowerCase()) : null;
  const title = localizedRecord
    ? details[0]
    : localizedBrand?.meta_title_ar || localizedCategory?.seo_title_ar || details[0];
  const description = localizedRecord?.meta_description_ar || localizedBrand?.meta_description_ar ||
    localizedCategory?.seo_description_ar || details[1];
  let structuredData = details[2];
  const output = path.join(dist, route.slice(1), "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  const canonical = site + (route === "/" ? "/" : route + "/");
  const isArabicRoute = route === "/ar" || route.startsWith("/ar/");
  const englishRoute = isArabicRoute ? (route.replace(/^\/ar(?=\/|$)/, "") || "/") : route;
  const arabicRoute = isArabicRoute ? route : (route === "/" ? "/ar" : "/ar" + route);
  const routeIndexable = isRouteIndexable(route);
  const alternateLinks = routeIndexable ? [
    '<link rel="alternate" hreflang="en" href="' + site + (englishRoute === "/" ? "/" : englishRoute + "/") + '" />',
    ...(isRouteIndexable(arabicRoute) ? ['<link rel="alternate" hreflang="ar" href="' + site + (arabicRoute === "/" ? "/" : arabicRoute + "/") + '" />'] : []),
    '<link rel="alternate" hreflang="x-default" href="' + site + (englishRoute === "/" ? "/" : englishRoute + "/") + '" />',
  ].join("\n    ") : "";
  let html = rootHtml.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+" \/>/g, "");
  if (isArabicRoute) {
    // Normalize document language and direction even if the root tag already has
    // additional attributes from another prerendering step.
    html = html.replace(/<html\b([^>]*)>/i, (_tag, attributes) => {
      const normalized = attributes
        .replace(/\s+lang="[^"]*"/i, "")
        .replace(/\s+dir="[^"]*"/i, "");
      return '<html' + normalized + ' lang="ar-OM" dir="rtl">';
    });
    html = replaceMeta(html, "og:locale", "ar_OM", "property");
  }

  html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + escapeHtml(title) + "</title>");
  const canonicalTag = '<link rel="canonical" href="' + canonical + '" />';
  if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?\s*>/i.test(html)) {
    html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?\s*>/i, canonicalTag);
  } else {
    html = html.replace("</head>", canonicalTag + "</head>");
  }
  html = replaceMeta(html, "description", description);
  html = replaceMeta(html, "robots", routeIndexable ? "index, follow, max-image-preview:large, max-snippet:-1" : "noindex, follow");
  html = replaceMeta(html, "og:title", title, "property");
  html = replaceMeta(html, "og:description", description, "property");
  html = replaceMeta(html, "og:url", canonical, "property");
  html = replaceMeta(html, "twitter:title", title);
  html = replaceMeta(html, "twitter:description", description);
  const productRouteMatch = route.match(/^\/(ar\/)?products\/([A-Za-z0-9-]+)$/);
  if (productRouteMatch) {
    const productRecord = productBySlug.get(productRouteMatch[2]);
    if (productRecord) {
      const productContent = renderStaticProductContent(productRecord, route);
      // Keep meaningful product HTML outside React's root until the live lookup settles.
      html = injectStaticPrerender(html, productContent.body);
      structuredData = productContent.jsonLd;
    } else {
      throw new Error("Product route has no active catalogue record: " + route);
    }
  }
  const collectionRouteMatch = route.match(/^\/(ar\/)?(brands|categories)\/([A-Za-z0-9-]+)$/);
  const isProductDetailRoute = Boolean(productRouteMatch);
  if (collectionRouteMatch) {
    const collectionContent = renderStaticCollectionContent(route);
    if (!collectionContent) throw new Error("Collection route has no active catalogue record: " + route);
    html = injectStaticPrerender(html, collectionContent.body);
    structuredData = collectionContent.jsonLd;
  } else if (!isProductDetailRoute) {
    const genericContent = renderStaticGenericContent(route, title, description);
    html = injectStaticPrerender(html, genericContent.body);
    structuredData = genericContent.jsonLd;
  }
  if (structuredData) {
    const safeJson = JSON.stringify(structuredData).replaceAll("</", "<\\/");
    html = html.replace("</head>", '<script id="route-jsonld" type="application/ld+json">' + safeJson + "</script></head>");
  }
  const routePathForMetadata = route === "/" ? "/" : route + "/";
  const indexabilityMarker = '<meta name="al-safwa-indexability" content="' +
    (routeIndexable ? "indexable" : "noindex") +
    '" data-route="' + routePathForMetadata + '" />';
  html = html.replace("</head>", indexabilityMarker + alternateLinks + "</head>");
  html = normalizeInternalAnchorHrefs(html);
  await writeFile(output, html, "utf8");
}
const sitemapRoutes = Array.from(new Set(["/", ...pages.keys()]));
const indexableRoutes = sitemapRoutes.filter(isRouteIndexable);
const productEnRoutes = indexableRoutes.filter((route) => /^\/products\/[A-Za-z0-9-]+$/.test(route));
const productArRoutes = indexableRoutes.filter((route) => /^\/ar\/products\/[A-Za-z0-9-]+$/.test(route));
const pageRoutes = indexableRoutes.filter((route) =>
  !/^\/products\/[A-Za-z0-9-]+$/.test(route) &&
  !/^\/ar\/products\/[A-Za-z0-9-]+$/.test(route)
);
function sitemapUrl(route) {
  return site + (route === "/" ? "/" : route + "/");
}
function sitemapEntry(route) {
  const isArabicRoute = route === "/ar" || route.startsWith("/ar/");
  const englishRoute = isArabicRoute ? (route.replace(/^\/ar(?=\/|$)/, "") || "/") : route;
  const arabicRoute = isArabicRoute ? route : (route === "/" ? "/ar" : "/ar" + route);
  const alternates = [
    '<xhtml:link rel="alternate" hreflang="en" href="' + sitemapUrl(englishRoute) + '" />',
    ...(isRouteIndexable(arabicRoute) ? ['<xhtml:link rel="alternate" hreflang="ar" href="' + sitemapUrl(arabicRoute) + '" />'] : []),
    '<xhtml:link rel="alternate" hreflang="x-default" href="' + sitemapUrl(englishRoute) + '" />',
  ].join("");
  return '  <url><loc>' + sitemapUrl(route) + '</loc>' + alternates + '</url>';
}
async function writeUrlset(filename, routes) {
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    routes.map(sitemapEntry).join("\n") + "\n</urlset>\n";
  await writeFile(path.join(dist, filename), xml, "utf8");
}
const urls = indexableRoutes.map(sitemapUrl);
if (urls.length > 50000) throw new Error("Sitemap exceeds the 50,000 URL limit.");

const sitemapIndexFiles = ["sitemap-products-en.xml", "sitemap-pages.xml"];
const sitemapWrites = [
  writeUrlset("sitemap-products-en.xml", productEnRoutes),
  writeUrlset("sitemap-pages.xml", pageRoutes),
];

// Do not publish or advertise an empty sitemap. Arabic product URLs are added
// only after their complete translation and indexability requirements pass.
if (productArRoutes.length > 0) {
  sitemapIndexFiles.splice(1, 0, "sitemap-products-ar.xml");
  sitemapWrites.push(writeUrlset("sitemap-products-ar.xml", productArRoutes));
} else {
  await rm(path.join(dist, "sitemap-products-ar.xml"), { force: true });
}
await Promise.all(sitemapWrites);

await writeFile(path.join(dist, "supabase-build-config.json"), JSON.stringify({
  configured: true,
  provider: "supabase",
  projectRef: supabaseProjectRef,
  host: supabaseBuildHost,
  publishableKeyConfigured: Boolean(supabaseBuildKey),
  placeholderFallbackConfigured: false,
}, null, 2) + "\n", "utf8");

const sitemapIndex = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemapIndexFiles
    .map((file) => '  <sitemap><loc>' + site + "/" + file + '</loc></sitemap>')
    .join("\n") + "\n</sitemapindex>\n";
await writeFile(path.join(dist, "sitemap.xml"), sitemapIndex, "utf8");

const llmsOverview = [
  "# Al Safwa Trading — Oman",
  "",
  "> Al Safwa Trading supplies industrial tools, equipment, machinery, generators, pumps, spare parts and safety equipment from Nizwa, Sinaya, Al Dakhiliyah Governorate, Sultanate of Oman.",
  "",
  "## Verified business contact",
  "- Location: " + businessAddress,
  "- Phone: " + businessConfig.phone,
  "- WhatsApp: " + businessWhatsAppHref,
  "- Google Business Profile: " + businessConfig.googleMapsUrl,
  "- Google profile rating: " + businessConfig.googleRating.toFixed(1) + "/5 from " + businessConfig.googleReviewCount + " public reviews, checked " + businessConfig.googleReviewsCheckedOn + "; ratings can change.",
  "- Website: https://alsafwaoman.com/",
  "- Company profile: https://alsafwaoman.com/about/",
  "- Enquiries: product quotations, equipment rental, repair, maintenance and spare-parts requests.",
  "",
  "## Main services",
  "- Industrial equipment and tool supply",
  "- Equipment rental enquiries",
  "- Repair and maintenance enquiries",
  "- Spare-parts sourcing",
  "- Tender and BOQ submissions: https://alsafwaoman.com/request-quote/?intent=tender",
  "- Vendor onboarding: https://alsafwaoman.com/compliance/",
  "- MEP and construction supply: https://alsafwaoman.com/sectors/mep-contractors/",
  "- Oil, gas and industrial maintenance enquiries: https://alsafwaoman.com/sectors/oil-gas/",
  "",
  "## Oman project locations",
  "- Nizwa industrial supply: https://alsafwaoman.com/industrial-tools-nizwa/",
  "- Duqm / SEZAD: https://alsafwaoman.com/locations/duqm/",
  "- Sohar / Sohar Freezone: https://alsafwaoman.com/locations/sohar/",
  "- Muscat / Ghala / Rusayl: https://alsafwaoman.com/locations/muscat/",
  "- Regional availability, transport and lead times are confirmed per quotation; do not infer local branches or warehouses.",
  "",
  "## Product categories",
  ...categoryRecords.map((record) => "- [" + record.name + "](https://alsafwaoman.com/categories/" + record.slug + "/)" +
    (hasArabicCollectionTranslation(record, false) ? " — [Arabic](https://alsafwaoman.com/ar/categories/" + record.slug + "/)" : "")),
  "",
  "## Listed brands",
  ...brandRecords.map((record) => "- [" + record.name + "](https://alsafwaoman.com/brands/" + record.slug + "/)" +
    (hasArabicCollectionTranslation(record, true) ? " — [Arabic](https://alsafwaoman.com/ar/brands/" + record.slug + "/)" : "")),
  "",
  "## Catalogue",
  "- English product pages: https://alsafwaoman.com/sitemap-products-en.xml",
  ...(productArRoutes.length ? ["- Arabic product pages: https://alsafwaoman.com/sitemap-products-ar.xml"] : []),
  "- Other pages: https://alsafwaoman.com/sitemap-pages.xml",
  "- Full product directory: https://alsafwaoman.com/llms-full.txt",
  "",
  "## Catalogue accuracy",
  "- A product page means a catalogue listing, not a promise of current stock.",
  "- Most industrial equipment is quoted per model and requested configuration.",
  "- Verify nameplate ratings, accessories, specifications, price and availability before ordering.",
  "- Genuine GCC technical compatibility references are retained when relevant; check the exact equipment rating and installation requirements for Oman.",
  "",
].join("\n");
const llmsFull = [
  "# Al Safwa Trading Oman — Catalogue Directory",
  "",
  "This directory lists active product records from the Al Safwa Trading catalogue. Listings do not imply confirmed stock, manufacturer authorisation, or a published price.",
  "",
  "## Brands",
  ...brandRecords.map((record) => "- " + record.name + " — https://alsafwaoman.com/brands/" + record.slug + "/"),
  "",
  "## Categories",
  ...categoryRecords.map((record) => "- " + record.name + " — https://alsafwaoman.com/categories/" + record.slug + "/"),
  "",
  "## Products",
  ...productRecords.map((record) => {
    const brand = productBrand(record);
    const model = record.model_number ? " — Model " + record.model_number : "";
    const category = productCategory(record);
    const description = productCatalogueSummary(record);
    const source = /^https?:\/\//i.test(cleanText(record.source_url))
      ? " — Reference: " + cleanText(record.source_url)
      : "";
    const details = productRecordedTechnicalFacts(record).slice(0, 6)
      .map(([label, value]) => cleanText(label) + ": " + cleanText(value))
      .join("; ");
    return "- " + cleanText(record.name) + model + " — " + brand +
      (category?.name ? " — " + category.name : "") +
      " — https://alsafwaoman.com/products/" + record.slug + "/" +
      (description ? "\n  Overview: " + description : "") +
      (details ? "\n  Recorded technical data: " + details : "") + source;
  }),
  "",
  ...(productArRoutes.length ? [
    "## Arabic product pages",
    ...productRecords.filter(hasArabicProductTranslation).map((record) => "- " + cleanText(record.name_ar) + " — https://alsafwaoman.com/ar/products/" + record.slug + "/"),
    "",
  ] : []),
].join("\n");
const seoTitleRows = [];
for (const [route, details] of pages) {
  const parts = route.split("/").filter(Boolean);
  const isProductRoute = (parts[0] === "products" || (parts[0] === "ar" && parts[1] === "products")) &&
    parts.length === (parts[0] === "ar" ? 3 : 2);
  if (isProductRoute) {
    seoTitleRows.push({ route: route + "/", title: details[0], length: details[0].length });
  }
}
const seoTitleReport = {
  totalProductTitles: seoTitleRows.length,
  over60: seoTitleRows.filter((row) => row.length > 60),
  maxLength: Math.max(0, ...seoTitleRows.map((row) => row.length)),
  rows: seoTitleRows,
};
await writeFile(path.join(dist, "seo-title-length-report.json"), JSON.stringify(seoTitleReport, null, 2) + "\n", "utf8");
if (seoTitleReport.over60.length > 0) {
  throw new Error("Product SEO title audit failed: " + seoTitleReport.over60.length + " titles exceed 60 characters.");
}

await Promise.all([
  writeFile(path.join(dist, "llms.txt"), llmsOverview, "utf8"),
  writeFile(path.join(dist, "llms-full.txt"), llmsFull, "utf8"),
]);
console.log("Generated " + pages.size + " route pages, " + urls.length + " sitemap URLs and llms directory for " + productRecords.length + " products.");

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { business, telHref } from "../lib/business";
import { waHref, waProductMessage, waRentalMessage } from "../lib/whatsapp";
import { usePageMeta, revealStaticProductPrerender } from "../lib/seo";
import { fetchProducts, fetchProductBySlug, fetchProductsByBrand } from "../lib/data/products";
import { fetchBrands, fetchBrand } from "../lib/data/brands";
import BrandLogo from "../components/BrandLogo";
import { fetchRentalItems } from "../lib/data/rental";
import { categories, fetchCategories } from "../lib/data/categories";
import { services } from "../lib/data/services";
import { saveSubmission } from "../lib/submissions";
import { faqContent } from "../lib/faqContent";
// Keep the Arabic React page aligned with the bilingual static policy generated at build time.
import returnPolicyContent from "../lib/returnPolicyContent.json";
import type { Product, Brand, RentalItem, Category } from "../lib/types";

const categoryNames: Record<string,string> = {
  "power-tools":"الأدوات الكهربائية","heavy-machinery":"الآلات الثقيلة","welding-equipment":"معدات اللحام",
  "generators":"المولدات","air-compressors":"ضواغط الهواء","safety-equipment":"معدات السلامة",
  "hand-tools":"الأدوات اليدوية","motors-pumps":"المحركات والمضخات","cutting-tools":"معدات القطع والجلخ",
  "measuring-tools":"أجهزة القياس والفحص","spare-parts":"قطع الغيار","lifting-equipment":"معدات الرفع ومناولة المواد",
  "cleaning-equipment":"معدات التنظيف","electrical-equipment":"المعدات الكهربائية","agricultural-equipment":"المعدات الزراعية",
  "rental-equipment":"معدات التأجير",
  "angle-grinders":"الجلاخات الزاوية",
  "circular-saws":"المناشير الدائرية",
  "cleaner":"معدات التنظيف",
  "cleaning":"أدوات ومعدات التنظيف",
  "cutting-concrete-metal":"أدوات قطع الخرسانة والمعادن",
  "concrete-drilling-demolition":"معدات حفر الخرسانة والهدم",
  "die-grinders":"الجلاخات المستقيمة",
  "diesel-pumps":"مضخات الديزل",
  "drilling-fixing":"معدات الحفر والتثبيت",
  "drills":"المثاقب",
  "ear-protection":"معدات حماية السمع",
  "motors":"المحركات الكهربائية وأنظمة القيادة",
  "eye-protection":"معدات حماية العين",
  "fall-protection":"معدات الوقاية من السقوط",
  "gloves":"القفازات الواقية",
  "grinders":"الجلاخات",
  "grinding":"معدات الجلخ",
  "hammers":"المطارق",
  "heat-guns":"مسدسات الهواء الساخن",
  "heat-gun-lasers":"مسدسات الحرارة وأدوات الليزر",
  "heat-gun-laser":"مسدسات الحرارة وأدوات الليزر",
  "helmets":"خوذات السلامة",
  "high-vis-vests":"سترات السلامة عالية الوضوح",
  "impact-wrenches":"مفاتيح الربط بالصدمات",
  "industrial-equipment":"المعدات الصناعية",
  "jigsaws":"مناشير الأركت",
  "jobsite-tool":"أدوات مواقع العمل",
  "jobsite-tools":"أدوات مواقع العمل",
  "makita-power-tools":"أدوات ماكيتا الكهربائية",
  "mixing-stirring":"أدوات الخلط والتحريك",
  "multi-tool-multi-cutter":"الأدوات متعددة الوظائف والقواطع",
  "nailers-staplers":"مسدسات المسامير والدباسات",
  "ope":"معدات الطاقة الخارجية",
  "percussive-tools":"الأدوات الطرقية",
  "pliers":"الكماشات",
  "battery-and-chargers":"بطاريات وشواحن الأدوات الكهربائية",
  "combo-kit":"أطقم الأدوات الكهربائية",
  "pressure-pumps":"مضخات الضغط",
  "pumps":"المضخات",
  "ratchet-wrenches":"مفاتيح السقاطة",
  "respiratory":"معدات حماية الجهاز التنفسي",
  "rotary-hammers":"المطارق الدوارة",
  "router-bits":"ريش أجهزة التوجيه",
  "routers-planers":"أجهزة التوجيه والتسوية",
  "safety-shoes":"أحذية السلامة",
  "sanders":"أجهزة الصنفرة",
  "sanding-polishing":"معدات الصنفرة والتلميع",
  "sawing":"معدات النشر والقطع",
  "screwdrivers":"مفكات البراغي",
  "sewage-pumps":"مضخات الصرف الصحي ومياه الصرف",
  "speciality-tools":"الأدوات المتخصصة",
  "specialty-tools":"الأدوات المتخصصة",
  "torque-wrenches":"مفاتيح عزم الدوران",
  "water-pumps":"مضخات المياه",
  "wrenches":"مفاتيح الربط",
};
const arabicBrandNames: Record<string, string> = {
  "American Safety": "أمريكان سيفتي",
  "Atlas Copco": "أطلس كوبكو",
  "Baudouin": "باودوان",
  "Bosch": "بوش",
  "Caterpillar (CAT)": "كاتربيلر (CAT)",
  "Chicago Pneumatic": "شيكاغو بنوماتيك",
  "Cummins": "كمينز",
  "Dalilee": "دليلي",
  "DEUTZ": "ديوتز",
  "DeWalt": "ديوالت",
  "Dongcheng": "دونغتشنغ",
  "FG Wilson": "إف جي ويلسون",
  "Generac": "جينيراك",
  "Genmac": "جينماك",
  "Haible Export": "هايبِل إكسبورت",
  "Ideal": "آيديال",
  "Imperial": "إمبيريال",
  "INGCO": "إنكو",
  "Ingco": "إنكو",
  "Kirloskar": "كيرلوسكار",
  "Kohler / SDMO": "كوهلر / SDMO",
  "Makita": "ماكيتا",
  "Mitsubishi": "ميتسوبيشي",
  "MTU": "إم تي يو",
  "Multi-fit": "متعدد التوافق",
  "Perkins": "بيركنز",
  "Prakash": "براكاش",
  "Stanley": "ستانلي",
  "Texmo Motors": "تكسمو للمحركات",
  "Volvo Penta": "فولفو بنتا",
  "Wärtsilä": "فيرتسيلا",
};
function arabicBrandName(value: string | Brand): string {
  const name = typeof value === "string" ? value : value.name;
  const saved = typeof value === "string" ? "" : value.nameAr || "";
  const entry = Object.entries(arabicBrandNames).find(([key]) => key.toLowerCase() === name.toLowerCase());
  return String(saved || entry?.[1] || name);
}
const serviceNames: Record<string,string> = {
  "equipment-repair":"إصلاح المعدات","power-tool-repair":"إصلاح الأدوات الكهربائية",
  "preventive-maintenance":"الصيانة الوقائية","machinery-maintenance":"صيانة الآلات",
  "field-service":"الخدمة الميدانية","spare-parts":"توريد قطع الغيار"
};
const rentalCategoryNames: Record<string,string> = {
  "Heavy Machinery":"الآلات الثقيلة","Construction Equipment":"معدات البناء","Aerial Access":"معدات الوصول المرتفع",
  "Compaction & Roadwork":"معدات الرصف والدمك","Material Handling":"مناولة المواد","Generators & Power":"المولدات والطاقة",
  "Pumps & Water Management":"المضخات وإدارة المياه","Welding & Industrial":"اللحام والمعدات الصناعية",
  "Power Tools":"الأدوات الكهربائية","Compressors":"ضواغط الهواء","Lifting Equipment":"معدات الرفع","Site Equipment":"معدات المواقع"
};
const brandAbout = "تعرّف على المنتجات المدرجة ضمن كتالوج الصفوة للتجارة. يتم تأكيد السعر والمواصفات والتفاصيل الخاصة بكل طلب قبل إصدار عرض السعر.";

const arabicProductTerms: Array<[RegExp, string]> = [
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
];
const arabicSpecLabels: Record<string, string> = {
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
};
function arabicProductName(p: Product): string {
  if (p.nameAr?.trim()) return p.nameAr.trim();
  let name = String(p.productName || "").trim();
  const brandPrefix = String(p.brand || "").trim();
  while (brandPrefix && name.toLowerCase().startsWith(brandPrefix.toLowerCase() + " ")) {
    name = name.slice(brandPrefix.length).trim();
  }
  const original = name;
  for (const [pattern, replacement] of arabicProductTerms) name = name.replace(pattern, replacement);
  if (!/[\u0600-\u06FF]/.test(name) || name === original) {
    name = (categoryNames[p.category] || "المعدات والمنتجات الصناعية") + " — " + original;
  }
  return name + " من " + arabicBrandName(p.brand);
}
function arabicSpecLabel(label: string): string {
  const key = String(label || "").trim().toLowerCase();
  const normalized = key.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return arabicSpecLabels[key] || arabicSpecLabels[normalized] || ("تفصيل فني: " + label);
}
function arabicSpecValue(value: string): string {
  const raw = String(value ?? "").trim();
  const known: Record<string, string> = {
    "fuel optimised": "محسن لاستهلاك الوقود",
    "electric power generation": "توليد الطاقة الكهربائية",
    "diesel generators": "مولدات ديزل",
    "industrial stationary generators": "مولدات صناعية ثابتة",
    "jig saw": "منشار أركت",
    "wood": "الخشب",
    "steel": "الفولاذ",
  };
  return known[raw.toLowerCase()] || raw;
}
function arabicProductDescription(p: Product) {
  if (p.descriptionAr?.trim()) return p.descriptionAr.trim();
  const category = categoryNames[p.category] || "المعدات والمنتجات الصناعية";
  const localizedSpecs = p.specificationsAr && Object.keys(p.specificationsAr).length
    ? p.specificationsAr
    : p.specifications || {};
  const model = p.modelNumber && p.modelNumber !== "—" ? " رقم الطراز " + p.modelNumber : "";
  const specSummary = Object.entries(localizedSpecs)
    .filter(([, value]) => String(value ?? "").trim())
    .slice(0, 5)
    .map(([label, value]) => arabicSpecLabel(label) + ": " + arabicSpecValue(value))
    .join("؛ ");
  const technicalText = specSummary
    ? " وتشمل البيانات الفنية المتاحة: " + specSummary + "."
    : " لا توجد مواصفات تفصيلية منشورة في سجل المنتج الحالي؛ اطلب ورقة البيانات الخاصة بالطراز قبل الشراء.";
  return "يعرض هذا الإدراج " + arabicProductName(p) + " ضمن فئة " + category +
    " في كتالوج الصفوة للتجارة." + model + "." + technicalText +
    " يرجى مطابقة رقم الطراز والتكوين والملحقات مع متطلبات الاستخدام. يتم تأكيد المواصفات النهائية والتوفر والسعر في سلطنة عُمان عند طلب عرض السعر.";
}
const serviceAbout: Record<string,string> = {
  "equipment-repair":"خدمات فحص وتشخيص وإصلاح المعدات الصناعية، مع تقديم عرض سعر قبل بدء العمل.",
  "power-tool-repair":"فحص وإصلاح المثاقب والمجلخات والمطارق الكهربائية ومعدات القطع.",
  "preventive-maintenance":"خطط صيانة دورية وفحوصات للمساعدة في تقليل الأعطال والتوقف غير المخطط.",
  "machinery-maintenance":"خدمات صيانة للمحركات والمضخات والمولدات والمعدات الميكانيكية والكهربائية.",
  "field-service":"تنسيق خدمات الفحص والإصلاح والصيانة في موقع العميل حسب نطاق العمل.",
  "spare-parts":"توفير قطع الغيار والمواد الاستهلاكية بعد مطابقة النوع ورقم الطراز."
};

function Page({title,lead,children}:{title:string;lead:string;children:ReactNode}) {
  return <div dir="rtl" className="grid-light bg-paper text-ink">
    <header className="bg-coal px-4 py-12 text-paper sm:px-6 md:py-16">
      <div className="mx-auto max-w-7xl"><p className="font-mono text-xs text-safety">الصفوة للتجارة · سلطنة عُمان</p><h1 className="mt-3 font-display text-4xl font-bold leading-tight md:text-6xl">{title}</h1><p className="mt-4 max-w-3xl text-base leading-8 text-mist">{lead}</p></div>
    </header>
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 md:py-14">{children}</div>
  </div>;
}
function verifiedArabicOffer(product?: Product) {
  if (!product || !product.verified || typeof product.price !== "number") return null;
  const price = product.price;
  const availability = product.availability.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const schemaAvailability = availability === "in_stock" || availability === "low_stock"
    ? "https://schema.org/InStock"
    : availability === "out_of_stock" ? "https://schema.org/OutOfStock" : undefined;
  if (!Number.isFinite(price) || price <= 0 || product.currency.toUpperCase() !== "OMR" ||
      (product.priceType !== "fixed" && product.priceType !== "starting_from") || !schemaAvailability) return null;
  return { price, schemaAvailability, priceType: product.priceType };
}
function PriceLabel({ product }: { product?: Product }) {
  const offer = verifiedArabicOffer(product);
  const label = offer
    ? "السعر: " + (offer.priceType === "starting_from" ? "ابتداءً من " : "") + "OMR " + offer.price
    : product?.availability === "contact_for_availability" ? "تواصل للتحقق من التوفر" : "تواصل معنا لمعرفة السعر";
  return <span className="inline-flex border border-safety/30 px-2 py-1 font-mono text-[10px] font-semibold text-safety">{label}</span>;
}
function ProductTile({p}:{p:Product}) {
  return <article className="card-hard overflow-hidden">
    <Link to={`/ar/products/${p.slug.toLowerCase()}/`} className="block bg-paper-2"><img src={p.imageUrl} alt={arabicProductName(p)} loading="lazy" className="aspect-[4/3] w-full object-contain" /></Link>
    <div className="space-y-3 p-4"><p className="font-mono text-xs text-safety">{arabicBrandName(p.brand)}</p><h2 className="font-display text-xl font-semibold uppercase"><Link to={`/ar/products/${p.slug.toLowerCase()}/`}>{arabicProductName(p)}</Link></h2><p className="text-sm leading-7 text-smoke">{arabicProductDescription(p)}</p><PriceLabel/><div className="flex gap-2"><Link className="flex-1 bg-ink px-3 py-2 text-center text-sm font-semibold text-white hover:bg-safety" rel="nofollow" to={`/ar/request-quote/?product=${encodeURIComponent(p.productName)}`}>اطلب عرض سعر</Link><a className="grid w-11 place-items-center border border-wa text-wa" href={waHref(waProductMessage(p))} target="_blank" rel="noopener noreferrer" aria-label="استفسار عبر واتساب">واتساب</a></div></div>
  </article>;
}
function RentalTile({r}:{r:RentalItem}) {
  return <article className="card-hard overflow-hidden">
    <div className="bg-paper-2"><img src={r.imageUrl} alt={r.name} loading="lazy" className="aspect-[16/10] w-full object-cover" /></div>
    <div className="space-y-3 p-4"><p className="font-mono text-xs text-safety">{rentalCategoryNames[r.category] || r.category}</p><h2 className="font-display text-xl font-semibold">{r.name}</h2><p className="text-sm leading-7 text-smoke">تواصل معنا لتأكيد تفاصيل المعدة ومدة التأجير ومتطلبات الموقع.</p><PriceLabel/><div className="flex gap-2"><Link className="flex-1 bg-ink px-3 py-2 text-center text-sm font-semibold text-white hover:bg-safety" rel="nofollow" to={`/ar/request-quote/?intent=rental&product=${encodeURIComponent(r.name)}`}>اطلب عرض تأجير</Link><a className="border border-wa px-3 py-2 text-sm text-wa" href={waHref(waRentalMessage(r))} target="_blank" rel="noopener noreferrer">واتساب</a></div></div>
  </article>;
}

export default function ArabicPages() {
  const location = useLocation();
  const [params] = useSearchParams();
  const segments = location.pathname.replace(/^\/ar\/?/,"").split("/").filter(Boolean);
  const section = segments[0] || "home";
  const slug = segments[1] || "";
  const isProductDetail = section === "products" && !!slug;
  const isCategoryDetail = section === "categories" && !!slug;
  const isBrandDetail = section === "brands" && !!slug;
  const isServiceDetail = section === "services" && !!slug;
  const [products,setProducts] = useState<Product[]>([]);
  const [product,setProduct] = useState<Product | undefined>();
  const [brands,setBrands] = useState<Brand[]>([]);
  const [brand,setBrand] = useState<Brand | undefined | null>(null);
  const [brandProducts,setBrandProducts] = useState<Product[]>([]);
  const [rentals,setRentals] = useState<RentalItem[]>([]);
  const [categoryRows,setCategoryRows] = useState<Category[]>(categories);
  const [loading,setLoading] = useState(isProductDetail);
  const [productLookupError,setProductLookupError] = useState(false);
  const [search,setSearch] = useState("");
  const brandFilter = params.get("brand") || "";
  const [category,setCategory] = useState("");
  const [notice,setNotice] = useState("");
  const [error,setError] = useState("");
  const [sending,setSending] = useState(false);
  const [form,setForm] = useState<Record<string,string>>({name:"",company:"",phone:"",whatsapp:"",email:"",product:params.get("product")||"",model:params.get("model")||"",quantity:"",location:"",requirement:"",equipment:params.get("product")||"",problem:"",website:"",urgency:"Standard"});
  const isQuote = section === "request-quote";
  const isRental = isQuote && params.get("intent") === "rental";
  const isRepair = section === "repair";
  const service = services.find((s)=>s.slug===slug);
  const activeCategory = categoryRows.find((row)=>row.slug===slug);

  useEffect(()=>{
    let live=true;
    let lookupFailed=false;
    setLoading(true);
    if(isProductDetail){
      setProduct(undefined);
      setProductLookupError(false);
    }
    const task = section==="products" ? (isProductDetail
      ? fetchProductBySlug(slug)
          .then((p)=>{if(live)setProduct(p);})
          .catch((fetchError)=>{if(live){lookupFailed=true;setProductLookupError(true);console.error("Arabic product detail could not be loaded:",slug,fetchError);}})
      : fetchProducts().then((v)=>{if(live)setProducts(v);}))
      : section==="brands" ? (isBrandDetail
        ? fetchBrand(slug).then(async (v) => {
            if (!live) return;
            setBrand(v);
            if (v) setBrandProducts(await fetchProductsByBrand(v.slug));
            else setBrandProducts([]);
          })
        : fetchBrands().then((v)=>{if(live)setBrands(v);}))
      : section==="rental" ? fetchRentalItems().then((v)=>{if(live)setRentals(v);})
      : section==="categories" ? Promise.all([fetchProducts(),fetchCategories()]).then(([v,rows])=>{if(live){setProducts(v);setCategoryRows(rows);}})
      : Promise.resolve();
    Promise.resolve(task).finally(()=>{
      if(live){
        setLoading(false);
        // If the catalogue API is unavailable, leave the generated product document visible.
      }
    });
    return ()=>{
      live=false;
      if(isProductDetail) revealStaticProductPrerender();
    };
  },[section,slug,isProductDetail,isBrandDetail,isCategoryDetail,location.pathname]);

  const pageMeta = useMemo(()=>{
    const title = section==="return-policy" ? returnPolicyContent.arTitle : section==="faq" ? "الأسئلة الشائعة حول المعدات الصناعية" : section==="about" ? "من نحن" : section==="products" ? (isProductDetail
      ? (product ? arabicProductName(product) + (product.modelNumber && product.modelNumber!=="—" ? " | رقم الطراز " + product.modelNumber : "") + " | تفاصيل المنتج" : "تفاصيل المنتج")
      : "كتالوج المنتجات")
      : section==="brands" ? (isBrandDetail ? (brand ? arabicBrandName(brand) : undefined) || (slug === "american-safety" ? "American Safety" : "العلامة التجارية") : "العلامات التجارية")
      : section==="categories" ? (activeCategory?.nameAr || categoryNames[slug] || "فئة المنتجات")
      : section==="rental" ? "تأجير المعدات والآليات"
      : section==="services" ? (isServiceDetail ? serviceNames[slug] || service?.name || "الخدمات" : "خدمات المعدات")
      : isRepair ? "طلب إصلاح أو صيانة" : isQuote ? (isRental ? "طلب عرض سعر للتأجير" : "طلب عرض سعر") : section === "contact" ? "تواصل مع الصفوة للتجارة في نزوى" : "تواصل معنا";
    const description = section === "return-policy" ? "دليل العملاء والشركات في عُمان بشأن إرجاع المنتجات المعيبة والاستبدال والاسترداد والضمان والتأجير والطلبات التجارية." : section === "faq" ? "إجابات عن توريد المعدات الصناعية والأدوات الكهربائية وتأجير الآلات وقطع الغيار والإصلاح وطلبات عروض الأسعار من الصفوة للتجارة في نزوى، سلطنة عُمان." : section === "about" ? "الصفوة للتجارة مورّد للأدوات والمعدات والآلات الصناعية في سلطنة عُمان، ويقع مقر عملها في نزوى. يشمل الكتالوج أدوات ومعدات صناعية وقطع غيار، كما تتوفر قنوات للاستفسار عن التأجير والإصلاح والصيانة. يتم تأكيد المواصفات والسعر والتوفر لكل طلب." : isProductDetail && product
      ? arabicProductDescription(product).slice(0, 300)
      : isCategoryDetail
        ? (activeCategory?.seoDescriptionAr || activeCategory?.descriptionAr || activeCategory?.blurbAr || ("تصفح " + (categoryNames[slug] || "المنتجات الصناعية") + " المدرجة لدى الصفوة للتجارة في عُمان. راجع بيانات الطراز والمواصفات، وتواصل معنا لتأكيد السعر والتوفر."))
        : section === "contact"
        ? "تواصل مع الصفوة للتجارة في نزوى، محافظة الداخلية، سلطنة عُمان عبر الهاتف أو واتساب لاستفسارات المنتجات والتأجير والإصلاح وطلب عروض الأسعار."
        : isBrandDetail && brand ? (brand.metaDescriptionAr || brand.descriptionAr || `منتجات ${arabicBrandName(brand)} المدرجة لدى الصفوة للتجارة في سلطنة عُمان. تصفح المنتجات المتاحة وراجع أرقام الطراز، ثم تواصل معنا لتأكيد المواصفات والتوفر وطلب عرض سعر.`) : isBrandDetail && slug === "american-safety" ? "منتجات American Safety لمعدات الوقاية الشخصية والحماية من السقوط، مدرجة لدى الصفوة للتجارة في سلطنة عُمان. تصفح المنتجات وتواصل معنا لتأكيد المواصفات والتوفر." : "الصفوة للتجارة في نزوى، سلطنة عُمان. تصفح الأدوات والمعدات والخدمات واطلب عرض سعر بعد تأكيد المواصفات والتوفر.";
    const path = location.pathname.replace(/\/$/,"") || "/ar";
    const jsonLd = section === "return-policy" ? [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": "https://alsafwaoman.com/ar/return-policy/#webpage",
        name: "سياسة الإرجاع والاسترداد والضمان | الصفوة للتجارة",
        description: "دليل العملاء والشركات في عُمان بشأن إرجاع المنتجات المعيبة والاستبدال والاسترداد والضمان والتأجير والطلبات التجارية.",
        url: "https://alsafwaoman.com/ar/return-policy/",
        inLanguage: "ar-OM",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "سياسة الإرجاع والاسترداد والضمان", item: "https://alsafwaoman.com/ar/return-policy/" },
        ],
      },
    ] : section === "faq" ? [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": "https://alsafwaoman.com/ar/faq/#webpage",
        name: "الأسئلة الشائعة حول المعدات الصناعية | الصفوة للتجارة",
        description: "إجابات عن توريد المعدات الصناعية والتأجير والإصلاح والصيانة وقطع الغيار في سلطنة عُمان.",
        url: "https://alsafwaoman.com/ar/faq/",
        inLanguage: "ar-OM",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "الأسئلة الشائعة", item: "https://alsafwaoman.com/ar/faq/" },
        ],
      },
    ] : section === "about" ? [
      {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": "https://alsafwaoman.com/ar/about/#about",
        name: "من نحن | الصفوة للتجارة",
        description: "الصفوة للتجارة مورّد للأدوات والمعدات والآلات الصناعية في سلطنة عُمان، ويقع مقر عملها في نزوى.",
        url: "https://alsafwaoman.com/ar/about/",
        inLanguage: "ar-OM",
        mainEntity: {
          "@type": "Organization",
          name: business.name,
          url: "https://alsafwaoman.com/",
          telephone: business.phone,
          address: {
            "@type": "PostalAddress",
            addressLocality: business.addressLine1,
            addressRegion: "Al Dakhiliyah Governorate",
            addressCountry: "OM",
          },
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "من نحن", item: "https://alsafwaoman.com/ar/about/" },
        ],
      },
    ] : isProductDetail && product ? [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: arabicProductName(product),
        description: arabicProductDescription(product),
        image: product.imageUrl ? [product.imageUrl] : undefined,
        "@id": "https://alsafwaoman.com/products/" + product.slug + "/#product",
        url: "https://alsafwaoman.com/ar/products/" + product.slug + "/",
        inLanguage: "ar-OM",
        brand: { "@type": "Brand", name: product.brand },
        manufacturer: { "@type": "Organization", name: product.brand },
        model: product.modelNumber && product.modelNumber !== "—" ? product.modelNumber : undefined,
        category: categoryNames[product.category] || product.category,
        additionalProperty: Object.entries(
          product.specificationsAr && Object.keys(product.specificationsAr).length
            ? product.specificationsAr
            : product.specifications || {},
        ).map(([name, value]) => ({
          "@type": "PropertyValue",
          name,
          value,
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "المنتجات", item: "https://alsafwaoman.com/ar/products/" },
          { "@type": "ListItem", position: 3, name: arabicProductName(product), item: "https://alsafwaoman.com/ar/products/" + product.slug + "/" },
        ],
      },
      ...(product.faqAr?.length ? [{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: product.faqAr.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }] : []),
    ] : isBrandDetail && brand ? [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": "https://alsafwaoman.com/brands/" + brand.slug + "/#brand",
        name: brand.name,
        description: brand.descriptionAr || brand.about,
        url: "https://alsafwaoman.com/ar/brands/" + brand.slug + "/",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "العلامات التجارية", item: "https://alsafwaoman.com/ar/brands/" },
          { "@type": "ListItem", position: 3, name: brand.name, item: "https://alsafwaoman.com/ar/brands/" + brand.slug + "/" },
        ],
      },
      ...(brand.faqAr?.length ? [{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: brand.faqAr.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }] : []),
    ] : isCategoryDetail && activeCategory ? [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": "https://alsafwaoman.com/categories/" + slug + "/#collection",
        name: activeCategory.nameAr || categoryNames[slug] || activeCategory.name,
        description: activeCategory.descriptionAr || activeCategory.blurbAr,
        url: "https://alsafwaoman.com/ar/categories/" + slug + "/",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://alsafwaoman.com/ar/" },
          { "@type": "ListItem", position: 2, name: "الفئات", item: "https://alsafwaoman.com/ar/categories/" },
          { "@type": "ListItem", position: 3, name: activeCategory.nameAr || categoryNames[slug], item: "https://alsafwaoman.com/ar/categories/" + slug + "/" },
        ],
      },
      ...(activeCategory.faqAr?.length ? [{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: activeCategory.faqAr.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }] : []),
    ] : undefined;
    return {
      title: isProductDetail && product?.metaTitleAr ? product.metaTitleAr : title,
      description: isProductDetail && product?.metaDescriptionAr ? product.metaDescriptionAr : description,
      path,
      jsonLd,
    };
  },[section,isProductDetail,product,isBrandDetail,brand,isCategoryDetail,activeCategory,isServiceDetail,slug,service,isRepair,isQuote,isRental,location.pathname]);
  const nonIndexableQueryPage = params.toString().length > 0;
  const isStaticCatalogueRoute = isProductDetail || isBrandDetail || isCategoryDetail;
  usePageMeta({
    title: pageMeta.title + " | الصفوة للتجارة في عُمان",
    description: pageMeta.description,
    path: pageMeta.path,
    jsonLd: pageMeta.jsonLd,
    indexable: !nonIndexableQueryPage,
    // Keep the static generator authoritative for product/brand/category HTML metadata and JSON-LD.
    enabled: !isStaticCatalogueRoute,
  });

  const visibleProducts = products.filter((p)=> (!search || `${p.productName} ${p.brand} ${p.modelNumber}`.toLowerCase().includes(search.toLowerCase())) && (!category || p.category===category) && (!brandFilter || p.brand===brandFilter));
  const setField=(key:string,value:string)=>setForm((current)=>({...current,[key]:value}));

  async function submit(event:FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if(!form.name.trim() || !form.phone.trim()){setError("يرجى إدخال الاسم ورقم الهاتف.");return;}
    if(isRepair && (!form.equipment.trim() || !form.problem.trim())){setError("يرجى إدخال نوع المعدة ووصف المشكلة.");return;}
    if(!isRepair && (!form.product.trim() || !form.requirement.trim())){setError("يرجى إدخال المنتج أو المعدة ومتطلبات الطلب.");return;}
    setSending(true);
    try {
      const type = isRepair ? "repair" : isRental ? "rental" : "quote";
      const record = await saveSubmission(type,isRepair ? form : {...form,requirement:form.requirement || "يرجى تزويدي بالسعر والتفاصيل."});
      setNotice(`تم استلام طلبك بنجاح. رقم المرجع: ${record.id}`);
    } catch(e) {setError(e instanceof Error ? e.message : "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى أو التواصل عبر واتساب.");}
    finally {setSending(false);}
  }

  if (section === "return-policy") return <Page title={returnPolicyContent.arTitle} lead={returnPolicyContent.arIntro}>
    <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
      <aside className="h-fit border border-ink/15 bg-card p-5 lg:sticky lg:top-28">
        <h2 className="mb-4 font-semibold text-safety">محتويات السياسة</h2>
        <nav aria-label="أقسام سياسة الإرجاع" className="space-y-3">
          {returnPolicyContent.arSections.map((item) => <a key={item.id} href={"#policy-" + item.id} className="block text-sm leading-7 text-smoke underline-offset-4 hover:text-safety hover:underline">{item.title}</a>)}
          <a href="#official-legal-reference" className="block text-sm leading-7 text-smoke underline-offset-4 hover:text-safety hover:underline">المرجع القانوني الرسمي</a>
        </nav>
      </aside>
      <div className="space-y-9">
        <p className="text-xs text-smoke">آخر مراجعة: {returnPolicyContent.lastReviewed}</p>
        {returnPolicyContent.arSections.map((item, index) => <section key={item.id} id={"policy-" + item.id} className="scroll-mt-28 border-b border-ink/15 pb-8">
          <div className="mb-3 flex items-baseline gap-3"><span className="font-mono text-sm text-safety">{String(index + 1).padStart(2, "0")}</span><h2 className="font-display text-xl font-bold leading-tight md:text-2xl">{item.title}</h2></div>
          <div className="space-y-3 text-sm leading-8 text-smoke">
            {item.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            {item.items.length > 0 && (item.listType === "ordered"
              ? <ol className="mr-5 list-decimal space-y-2">{item.items.map((entry, entryIndex) => <li key={entryIndex}>{entry}</li>)}</ol>
              : <ul className="mr-5 list-disc space-y-2">{item.items.map((entry, entryIndex) => <li key={entryIndex}>{entry}</li>)}</ul>)}
            {("links" in item ? item.links ?? [] : []).map((link) => <p key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer" className="text-safety underline underline-offset-4">{link.label}</a></p>)}
          </div>
        </section>)}
        <section id="official-legal-reference" className="border-b border-ink/15 pb-8">
          <h2 className="mb-3 font-display text-xl font-bold">المرجع القانوني الرسمي</h2>
          <p className="text-sm leading-8 text-smoke">هذه الصفحة دليل عملي وليست استشارة قانونية. يُرجى الرجوع إلى القانون واللائحة التنفيذية المنشورين رسمياً، وعند اختلاف أي ملخص هنا مع حكم قانوني إلزامي تكون الأولوية للنص القانوني.</p>
          <a href={returnPolicyContent.legalSourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-safety underline underline-offset-4">{returnPolicyContent.legalSourceLabelAr}</a>
        </section>
        <section className="bg-coal p-6 text-white md:p-8">
          <h2 className="font-display text-2xl font-bold">هل تحتاج إلى مساعدة بشأن طلبك؟</h2>
          <p className="mt-3 leading-8 text-mist">يمكنك التواصل معنا حتى إن لم تكن جميع المستندات متوفرة لديك. اذكر رقم الطلب أو الفاتورة إن أمكن.</p>
          <p className="mt-3 font-semibold" dir="ltr">{business.phone}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={waHref()} target="_blank" rel="noopener noreferrer" className="bg-safety px-5 py-3 font-semibold text-white">واتساب</a>
            <Link to="/ar/contact/" className="border border-white/30 px-5 py-3 font-semibold text-white">صفحة التواصل</Link>
          </div>
        </section>
      </div>
    </div>
  </Page>;

  if (section === "faq") return <Page title="الأسئلة الشائعة حول المعدات الصناعية" lead="إجابات عملية للمقاولين والورش وفرق الصيانة ومشتري المعدات والأدوات وقطع الغيار والخدمات في سلطنة عُمان.">
    <div className="space-y-12">
      <div className="border-r-2 border-safety bg-paper-2 px-4 py-4">
        <p className="font-semibold">قبل تقديم الطلب</p>
        <p className="mt-2 leading-8 text-smoke">
          إدراج المنتج في الكتالوج يساعد على التعرف عليه، لكنه لا يؤكد توفره في المخزون. يتم تأكيد الطراز والمواصفات والسعر والتوفر ومدة التسليم وشروط الخدمة أو التأجير لكل استفسار.
        </p>
        <Link to="/ar/products/" className="mt-3 inline-block font-semibold text-safety underline underline-offset-4">تصفح كتالوج المنتجات ←</Link>
      </div>

      {faqContent.ar.map((group, index) => (
        <section key={group.title} id={"faq-group-" + (index + 1)} className="scroll-mt-28">
          <div className="mb-5 flex items-end gap-3 border-b border-ink/20 pb-3">
            <span className="font-mono text-sm text-safety">{String(index + 1).padStart(2, "0")}</span>
            <h2 className="font-display text-2xl font-bold leading-tight md:text-3xl">{group.title}</h2>
          </div>
          <div className="space-y-3">
            {group.items.map((item) => (
              <details key={item.q} className="border border-ink/15 bg-card p-4 open:border-safety/50 sm:p-5">
                <summary className="cursor-pointer font-semibold leading-8">{item.q}</summary>
                <p className="mt-3 border-t border-ink/10 pt-3 text-sm leading-8 text-smoke">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <section className="bg-coal p-6 text-white md:p-8">
        <h2 className="font-display text-3xl font-bold">هل تحتاج إلى عرض سعر؟</h2>
        <p className="mt-3 leading-8 text-mist">أرسل الطراز والكمية والمواصفات وموقع المشروع ليتم مراجعة الطلب وتأكيد الخطوة التالية.</p>
        <p className="mt-3 font-semibold">{business.phone}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link rel="nofollow" to="/ar/request-quote/" className="bg-safety px-5 py-3 font-semibold text-white">اطلب عرض سعر</Link>
          <Link to="/ar/contact/" className="border border-white/30 px-5 py-3 font-semibold text-white">معلومات التواصل</Link>
          <a href={waHref()} target="_blank" rel="noopener noreferrer" className="border border-white/30 px-5 py-3 font-semibold text-white">واتساب</a>
        </div>
      </section>
    </div>
  </Page>;

  if(section==="products" && !isProductDetail) return <Page title="كتالوج المنتجات" lead="تصفح الأدوات والمعدات والمنتجات الصناعية. تواصل معنا لمعرفة السعر وطلب عرض سعر.">
    <div className="mb-6 grid gap-3 md:grid-cols-[1fr_240px]"><input className="field" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن منتج أو علامة تجارية..." aria-label="بحث"/><select className="field" value={category} onChange={e=>setCategory(e.target.value)}><option value="">جميع الفئات</option>{categories.filter(c=>c.slug!=="rental-equipment").map(c=><option key={c.slug} value={c.slug}>{categoryNames[c.slug]||c.name}</option>)}</select></div>
    {loading ? <p>جارٍ تحميل المنتجات...</p> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map(p=><ProductTile key={p.slug} p={p}/>)}</div>}
  </Page>;

  if(isProductDetail) return <Page title={product ? arabicProductName(product) : "تفاصيل المنتج"} lead={product ? arabicProductDescription(product) : "تفاصيل المنتج وطلب السعر من الصفوة للتجارة في سلطنة عُمان."}>
    {!product ? <p>{loading?"جارٍ تحميل المنتج...":"لم يتم العثور على هذا المنتج."}</p> : <div className="grid gap-8 md:grid-cols-2">
      <div className="bg-paper-2"><img src={product.imageUrl} alt={arabicProductName(product)} className="w-full object-contain"/></div>
      <div>
        <p className="text-safety">العلامة التجارية: <span dir="ltr">{product.brand}</span></p>
        <h2 className="mt-3 font-display text-3xl font-bold">{arabicProductName(product)}</h2>
        {product.modelNumber && product.modelNumber!=="—" && <p className="mt-3 text-sm text-smoke">رقم الطراز: <span dir="ltr">{product.modelNumber}</span></p>}
        <div className="mt-5 border-r-2 border-safety bg-paper-2 px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-safety">ملخص فني سريع</p>
          <p className="mt-2 leading-8 text-smoke">{product.quickSummaryAr || arabicProductDescription(product)}</p>
        </div>
        <p className="mt-5 leading-8 text-smoke">{arabicProductDescription(product)}</p>
        {Object.keys(product.specificationsAr && Object.keys(product.specificationsAr).length ? product.specificationsAr : product.specifications || {}).length>0 && <section className="mt-5">
          <h3 className="mb-2 font-display text-xl font-bold">المواصفات الفنية</h3>
          <div className="overflow-x-auto border-y border-ink/10">
            <table className="w-full border-collapse text-sm">
              <tbody>
                {Object.entries(product.specificationsAr && Object.keys(product.specificationsAr).length ? product.specificationsAr : product.specifications || {}).map(([label,value])=><tr key={label} className="border-b border-ink/10 last:border-0"><th scope="row" className="w-1/2 p-3 text-right font-medium text-smoke">{label}</th><td dir="auto" className="p-3 font-semibold">{value}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>}
        {product.faqAr?.length ? <section className="mt-8">
          <h3 className="mb-3 font-display text-xl font-bold">الأسئلة الشائعة</h3>
          <div className="space-y-3">{product.faqAr.map((item,index)=><details key={index} className="border border-ink/15 bg-card p-4">
            <summary className="cursor-pointer font-semibold">{item.question}</summary>
            <p className="mt-3 leading-7 text-smoke">{item.answer}</p>
          </details>)}</div>
        </section> : null}
        <div className="mt-5"><PriceLabel product={product}/></div>
        <Link rel="nofollow" to={`/ar/request-quote/?product=${encodeURIComponent(product.productName)}`} className="mt-6 inline-block bg-safety px-5 py-3 font-semibold text-white">اطلب عرض سعر</Link>
      </div>
    </div>}
  </Page>;

  if(isCategoryDetail) {
    const categoryProducts = products.filter((item) => item.category === slug);
    const categoryTitle = activeCategory?.nameAr || categoryNames[slug] || "فئة المنتجات";
    const categoryDescription = activeCategory?.descriptionAr || activeCategory?.blurbAr || ("تصفح " + categoryTitle + " المدرجة في كتالوج الصفوة للتجارة. يتم تأكيد الطراز والمواصفات والسعر لكل طلب.");
    return <Page title={categoryTitle} lead={categoryDescription}>
      <div className="mb-7 border-r-2 border-safety bg-paper-2 px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-safety">ملخص فني سريع</p>
        <p className="mt-2 leading-8 text-smoke">{activeCategory?.quickSummaryAr || categoryDescription}</p>
      </div>
      {loading ? <p>جارٍ تحميل المنتجات...</p> : categoryProducts.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{categoryProducts.map((p)=><ProductTile key={p.slug} p={p}/>)}</div> : <p className="text-smoke">لا توجد منتجات مدرجة حالياً ضمن هذه الفئة. تواصل معنا للاستفسار عن الطراز المطلوب.</p>}
      {activeCategory?.faqAr?.length ? <section className="mt-10">
        <h2 className="mb-3 font-display text-2xl font-bold">الأسئلة الشائعة</h2>
        <div className="space-y-3">{activeCategory.faqAr.map((item,index)=><details key={index} className="border border-ink/15 bg-card p-4">
          <summary className="cursor-pointer font-semibold">{item.question}</summary>
          <p className="mt-3 leading-7 text-smoke">{item.answer}</p>
        </details>)}</div>
      </section> : null}
    </Page>;
  }

  if(section==="brands" && !isBrandDetail) return <Page title="العلامات التجارية" lead="العلامات التجارية المدرجة في كتالوج الصفوة للتجارة."><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{brands.map(b=><Link key={b.slug} to={`/ar/brands/${b.slug.toLowerCase()}/`} className="card-hard flex min-h-28 items-center gap-4 p-5"><div className="grid h-14 w-20 shrink-0 place-items-center"><BrandLogo slug={b.slug} name={arabicBrandName(b)} monogram={b.monogram} logoPath={b.logoPath} className="max-h-full max-w-full object-contain"/></div><span className="font-display text-xl font-semibold">{arabicBrandName(b)}</span></Link>)}</div></Page>;
  if(isBrandDetail) return <Page title={(brand ? arabicBrandName(brand) : undefined) || (slug === "american-safety" ? "American Safety" : "العلامة التجارية")} lead={brand ? (brand.descriptionAr || brand.about || brandAbout) : brandAbout}>{!brand?<p>لم يتم العثور على العلامة التجارية.</p>:<div className="space-y-7">
    <div className="border-r-2 border-safety bg-paper-2 px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-safety">ملخص فني سريع</p>
      <p className="mt-2 leading-8 text-smoke">{brand.quickSummaryAr || brand.descriptionAr || brand.about}</p>
    </div>
    <p className="leading-8 text-smoke">{brand.descriptionAr || brand.about || brandAbout}</p>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-bold">المنتجات المدرجة · {brandProducts.length}</h2><Link to={"/ar/products/?brand=" + encodeURIComponent(brand.name)} className="inline-block bg-safety px-5 py-3 font-semibold text-white">عرض جميع المنتجات</Link></div>
    {brandProducts.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{brandProducts.slice(0,12).map((p)=><ProductTile key={p.slug} p={p}/>)}</div> : <p className="text-smoke">لا توجد منتجات مدرجة حالياً لهذه العلامة التجارية. تواصل معنا للاستفسار عن الطراز المطلوب.</p>}
    {brand.faqAr?.length ? <section className="mt-6">
      <h2 className="mb-3 font-display text-2xl font-bold">الأسئلة الشائعة</h2>
      <div className="space-y-3">{brand.faqAr.map((item,index)=><details key={index} className="border border-ink/15 bg-card p-4"><summary className="cursor-pointer font-semibold">{item.question}</summary><p className="mt-3 leading-7 text-smoke">{item.answer}</p></details>)}</div>
    </section> : null}
  </div>}</Page>;

  if(section==="rental") return <Page title="تأجير المعدات والآليات" lead="خيارات تأجير المعدات للمشاريع والمواقع والورش. يتم تأكيد تفاصيل المعدة ومدة التأجير والسعر قبل الاتفاق.">
    {loading?<p>جارٍ تحميل المعدات...</p>:<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rentals.map(r=><RentalTile key={r.id} r={r}/>)}</div>}
  </Page>;

  if(section==="services" && !isServiceDetail) return <Page title="خدمات المعدات" lead="خدمات إصلاح المعدات والصيانة وقطع الغيار والدعم الميداني."><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{services.map(s=><article key={s.slug} className="card-hard p-5"><h2 className="font-display text-2xl font-bold">{serviceNames[s.slug]||s.name}</h2><p className="mt-3 leading-8 text-smoke">{serviceAbout[s.slug]||"تواصل معنا لمعرفة نطاق الخدمة والتكلفة."}</p><Link to={`/ar/services/${s.slug}/`} className="mt-5 inline-block border border-ink/25 px-4 py-2 text-sm font-semibold">التفاصيل ←</Link></article>)}</div></Page>;
  if(isServiceDetail) return <Page title={serviceNames[slug]||service?.name||"الخدمات"} lead={serviceAbout[slug]||"تواصل معنا لتأكيد نطاق الخدمة."}>{!service?<p>الخدمة غير موجودة.</p>:<div className="grid gap-8 md:grid-cols-2"><img src={service.imageUrl} alt={serviceNames[slug]||service.name} className="w-full object-cover"/><div><p className="leading-8 text-smoke">{serviceAbout[slug]}</p><ul className="mt-5 list-disc space-y-2 pr-5 text-smoke"><li>مراجعة تفاصيل المعدة والطلب</li><li>تأكيد نطاق العمل والتكلفة</li><li>تقديم عرض سعر قبل بدء العمل</li></ul><Link rel={service.cta==="repair" ? undefined : "nofollow"} to={service.cta==="repair"?"/ar/repair/":"/ar/request-quote/"} className="mt-6 inline-block bg-safety px-5 py-3 font-semibold text-white">اطلب الخدمة</Link></div></div>}</Page>;

  if(isQuote || isRepair) return <Page title={isRepair?"طلب إصلاح أو صيانة":isRental?"طلب عرض سعر للتأجير":"طلب عرض سعر"} lead="أرسل تفاصيل الطلب وسنتواصل معك لتأكيد السعر والتفاصيل.">
    {notice ? <div className="border border-wa/30 bg-card p-6"><h2 className="font-display text-2xl font-bold">تم استلام الطلب</h2><p className="mt-3 leading-8">{notice}</p><a className="mt-5 inline-block border border-wa px-4 py-2 text-wa" href={waHref()}>التواصل عبر واتساب</a></div> : <form onSubmit={submit} className="grid gap-4 border border-ink/15 bg-card p-5 md:grid-cols-2">
      <input type="text" name="website" value={form.website} onChange={e=>setField("website",e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="pointer-events-none absolute h-0 w-0 opacity-0"/>
      <label className="text-sm">الاسم الكامل *<input required className="field mt-1" value={form.name} onChange={e=>setField("name",e.target.value)}/></label>
      <label className="text-sm">الشركة<input className="field mt-1" value={form.company} onChange={e=>setField("company",e.target.value)}/></label>
      <label className="text-sm">رقم الهاتف *<input required className="field mt-1" value={form.phone} onChange={e=>setField("phone",e.target.value)} inputMode="tel"/></label>
      <label className="text-sm">واتساب<input className="field mt-1" value={form.whatsapp} onChange={e=>setField("whatsapp",e.target.value)}/></label>
      <label className="text-sm">البريد الإلكتروني<input type="email" className="field mt-1" value={form.email} onChange={e=>setField("email",e.target.value)}/></label>
      <label className="text-sm">الموقع / المدينة<input className="field mt-1" value={form.location} onChange={e=>setField("location",e.target.value)}/></label>
      {isRepair ? <>
        <label className="text-sm">المعدة *<input required className="field mt-1" value={form.equipment} onChange={e=>setField("equipment",e.target.value)}/></label>
        <label className="text-sm">العلامة التجارية / الطراز<input className="field mt-1" value={form.model} onChange={e=>setField("model",e.target.value)}/></label>
        <label className="text-sm md:col-span-2">وصف العطل أو الصيانة المطلوبة *<textarea required className="field mt-1 min-h-28" value={form.problem} onChange={e=>setField("problem",e.target.value)}/></label>
      </> : <>
        <label className="text-sm">{isRental?"المعدة المطلوبة *":"المنتج المطلوب *"}<input required className="field mt-1" value={form.product} onChange={e=>setField("product",e.target.value)}/></label>
        <label className="text-sm">الطراز<input className="field mt-1" value={form.model} onChange={e=>setField("model",e.target.value)}/></label>
        <label className="text-sm">الكمية / مدة التأجير<input className="field mt-1" value={form.quantity} onChange={e=>setField("quantity",e.target.value)}/></label>
        <label className="text-sm md:col-span-2">تفاصيل الطلب *<textarea required className="field mt-1 min-h-28" value={form.requirement} onChange={e=>setField("requirement",e.target.value)}/></label>
      </>}
      {error&&<p className="text-sm text-red-600 md:col-span-2">{error}</p>}
      <button disabled={sending} className="bg-safety px-6 py-3 font-semibold text-white disabled:opacity-50 md:col-span-2">{sending?"جارٍ الإرسال...":"إرسال الطلب"}</button>
    </form>}
  </Page>;

  if(section==="about") return <Page title="من نحن" lead="الصفوة للتجارة مورّد للأدوات والمعدات والآلات الصناعية في سلطنة عُمان، ويقع مقر عملها في نزوى، محافظة الداخلية.">
    <div className="space-y-10">
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card-hard p-6 md:p-8">
          <p className="font-mono text-xs uppercase tracking-wider text-safety">نبذة عن الشركة</p>
          <h2 className="mt-3 font-display text-3xl font-bold">توريد صناعي مبني على متطلبات العمل</h2>
          <p className="mt-4 leading-8 text-smoke">
            تقدم الصفوة للتجارة قناة للاستفسار عن الأدوات الكهربائية واليدوية ومعدات السلامة والمحركات والمضخات والمولدات وقطع الغيار ومعدات المواقع. وتخدم صفحات الكتالوج غرض التعرف على المنتجات المدرجة وبدء طلب عرض السعر.
          </p>
          <p className="mt-4 leading-8 text-smoke">
            كما يتيح الموقع الاستفسار عن تأجير المعدات والإصلاح والصيانة الوقائية والخدمة الميدانية وقطع الغيار. يتم تحديد نطاق كل طلب بعد مراجعة نوع المعدة ورقم الطراز والمواصفات والموقع.
          </p>
        </div>
        <div className="bg-coal p-6 text-white md:p-8">
          <p className="font-mono text-xs uppercase tracking-wider text-caution">معلومات العمل</p>
          <dl className="mt-5 space-y-4">
            <div className="border-b border-white/15 pb-3"><dt className="text-xs text-mist">النشاط</dt><dd className="mt-1 font-semibold">الأدوات والمعدات والآلات الصناعية</dd></div>
            <div className="border-b border-white/15 pb-3"><dt className="text-xs text-mist">المقر</dt><dd className="mt-1 font-semibold">نزوى، محافظة الداخلية، سلطنة عُمان</dd></div>
            <div className="border-b border-white/15 pb-3"><dt className="text-xs text-mist">آلية التسعير</dt><dd className="mt-1 font-semibold">عرض سعر حسب المنتج والمواصفات والكمية</dd></div>
            <div><dt className="text-xs text-mist">التوفر</dt><dd className="mt-1 font-semibold">يتم تأكيده عند الاستفسار</dd></div>
          </dl>
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl font-bold">مجالات التوريد</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["الأدوات الكهربائية واليدوية","أدوات الحفر والقطع والجلخ والتثبيت وأعمال الورش والمواقع."],
            ["المحركات والمضخات والمولدات","استفسارات المعدات المتعلقة بالطاقة ونقل المياه والتطبيقات الصناعية."],
            ["معدات السلامة","معدات الوقاية الشخصية ومستلزمات السلامة المهنية المدرجة في الكتالوج."],
            ["الآلات ومعدات المواقع","معدات صناعية ومعدات مواقع ومشاريع حسب الطلب."],
            ["قطع الغيار والمواد الاستهلاكية","مطابقة القطع حسب العلامة التجارية والطراز ورقم القطعة."],
            ["التوريد حسب الطلب","يمكن إرسال استفسار عن منتج غير ظاهر في الكتالوج لمراجعة إمكانية توفيره."],
          ].map(([title,detail],index)=><article key={title} className="card-hard p-5">
            <p className="font-mono text-xs text-safety">0{index+1}</p>
            <h3 className="mt-3 font-display text-xl font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-7 text-smoke">{detail}</p>
          </article>)}
        </div>
      </section>

      <section className="bg-paper-2 p-6 md:p-8">
        <h2 className="font-display text-3xl font-bold">طلبات الدعم والخدمات</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {[
            ["تأجير المعدات","أرسل نوع المعدة ومدة التأجير وموقع المشروع لتأكيد التفاصيل والسعر.","/ar/rental/"],
            ["الإصلاح والصيانة","أرسل نوع المعدة والعلامة التجارية والطراز ووصف العطل أو متطلبات الصيانة.","/ar/services/"],
            ["توريد قطع الغيار","أرسل رقم القطعة أو لوحة بيانات المعدة وصوراً واضحة للمساعدة في المطابقة.","/ar/services/spare-parts/"],
            ["طلبات عروض الأسعار","أرسل الكمية والمواصفات والموقع المطلوب لتقييم الطلب وإعداد عرض السعر.","/ar/request-quote/"],
          ].map(([title,detail,href])=><div key={title} className="border border-ink/10 bg-card p-5">
            <h3 className="font-display text-xl font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-7 text-smoke">{detail}</p>
            <Link className="mt-4 inline-block font-semibold text-safety" to={href}>التفاصيل ←</Link>
          </div>)}
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl font-bold">كيف تطلب عرض سعر؟</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {[
            ["01","تحديد الاحتياج","نوع المعدة والاستخدام والكمية والموقع."],
            ["02","تحديد المواصفات","العلامة التجارية ورقم الطراز أو القطعة والقدرة أو السعة المطلوبة."],
            ["03","مراجعة العرض","تأكيد السعر والتكوين والتوفر ومدة التوريد أو شروط الخدمة."],
            ["04","اعتماد الطلب","تتم المتابعة بعد الاتفاق على المنتج ونطاق العمل والشروط."],
          ].map(([number,title,detail])=><article key={number} className="card-hard p-5">
            <p className="font-mono text-sm text-safety">{number}</p>
            <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-7 text-smoke">{detail}</p>
          </article>)}
        </div>
        <p className="mt-5 border-r-2 border-safety bg-card px-4 py-3 text-sm leading-7 text-smoke">
          تنبيه: ظهور المنتج في الكتالوج لا يعني بالضرورة توافره في المخزون. يتم تأكيد السعر والمواصفات والتوفر قبل إتمام الطلب. كما أن إدراج علامة تجارية لا يعني تلقائياً أن الصفوة موزع حصري أو وكيل معتمد لها.
        </p>
      </section>

      <section className="bg-coal p-6 text-white md:p-8">
        <h2 className="font-display text-3xl font-bold">تواصل مع الصفوة للتجارة</h2>
        <p className="mt-3 max-w-3xl leading-8 text-mist">مقر العمل في نزوى، محافظة الداخلية، سلطنة عُمان. يمكن إرسال استفسارات المنتجات والتأجير والخدمات من مختلف مناطق السلطنة، ويتم تأكيد نطاق التغطية والخدمة حسب موقع الطلب.</p>
        <p className="mt-4 font-semibold">الهاتف وواتساب: {business.phone}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="bg-safety px-5 py-3 font-semibold text-white" rel="nofollow" to="/ar/request-quote/">اطلب عرض سعر</Link>
          <a className="border border-white/30 px-5 py-3 font-semibold text-white" href={waHref() } target="_blank" rel="noopener noreferrer">واتساب</a>
          <Link className="border border-white/30 px-5 py-3 font-semibold text-white" to="/ar/contact/">معلومات التواصل</Link>
        </div>
      </section>
    </div>
  </Page>;

  if(section==="contact") return <Page title="تواصل معنا" lead="يسعد فريق الصفوة للتجارة بمساعدتك في استفسارات المنتجات والتأجير والإصلاح والصيانة.">
    <div className="grid gap-6 md:grid-cols-2"><div className="card-hard space-y-4 p-6"><h2 className="font-display text-2xl font-bold">معلومات التواصل</h2><p>{business.name}</p><p>كرشة، نزوى، محافظة الداخلية، سلطنة عُمان</p><a className="block text-safety" href={telHref}>{business.phone}</a><a className="block text-wa" href={waHref()} target="_blank" rel="noopener noreferrer">التواصل عبر واتساب</a><p className="text-sm text-smoke">الأحد إلى الأربعاء والسبت: 7:00 صباحاً–1:00 ظهراً و3:30–8:00 مساءً · الخميس: 7:00 صباحاً–1:00 ظهراً و1:30–8:00 مساءً · الجمعة: 8:30–11:00 صباحاً.</p></div><iframe title="موقع الصفوة للتجارة في نزوى" src="https://www.google.com/maps?q=Karsha%2C%20Nizwa%2C%20Al%20Dakhiliyah%2C%20Oman&output=embed" className="min-h-80 w-full border-0" loading="lazy"/></div>
  </Page>;

  return <Page title="الصفحة غير موجودة" lead="عذراً، الصفحة المطلوبة غير متاحة."><div className="flex flex-wrap gap-3"><Link className="bg-ink px-5 py-3 text-white" to="/ar/">الرئيسية</Link><Link className="bg-safety px-5 py-3 text-white" to="/ar/products/">المنتجات</Link></div></Page>;
}

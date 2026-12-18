import type { Brand } from "../types";
import { supabase } from "../supabase";

export const brands: Brand[] = [
  { slug: "bosch", name: "Bosch", monogram: "BO", logoPath: "brands/dc267a2b-7a7b-4319-9eb7-cf4e0a869055.jpg", divisions: ["Power Tools"], about: "German manufacturer of professional power tools, accessories and measuring equipment." },
  { slug: "makita", name: "Makita", monogram: "MA", logoPath: "brands/e9397bd2-0e39-4d72-aca3-41dd2cb41849.png", divisions: ["Power Tools"], about: "Japanese manufacturer of professional-grade corded and cordless power tools." },
  { slug: "dewalt", name: "DeWalt", monogram: "DW", logoPath: "/images/dewalt.jpg", divisions: ["Power Tools"], about: "American brand of professional power tools and accessories for heavy trade use." },
  { slug: "stanley", name: "Stanley", monogram: "ST", logoPath: "/images/Stanley.jpg", divisions: ["Power Tools", "Hand Tools"], about: "American manufacturer of hand tools and professional trade equipment." },
  { slug: "dongcheng", name: "Dongcheng", monogram: "DC", logoPath: "/images/dong%20chong.png", divisions: ["Power Tools"], about: "Chinese manufacturer of professional power tools widely used across Gulf construction sites." },
  { slug: "ingco", name: "INGCO", monogram: "IN", logoPath: "/images/ingco.png", divisions: ["Power Tools"], about: "Global power tools and hand tools brand supplied across Oman and regional Gulf markets." },
  { slug: "dalilee", name: "Dalilee", monogram: "DA", logoPath: "/images/Dalilee.jpg", divisions: ["Power Tools"], about: "Equipment brand supplying drilling and construction tools to regional distributors." },
  { slug: "ideal", name: "Ideal", monogram: "ID", logoPath: "/images/ideal.jpg", divisions: ["Power Tools", "Hand Tools"], about: "Trade tools brand covering hand tools and power tools for workshops and contractors." },
  { slug: "imperial", name: "Imperial", monogram: "IM", logoPath: "/images/imperial.png", divisions: ["Safety Equipment"], about: "Supplier of personal protective equipment and industrial safety products." },
  { slug: "haible-export", name: "Haible Export", monogram: "HE", logoPath: "/images/haible%20export.jpg", divisions: ["Workwear", "Sportswear", "Martial Arts", "Hand Protection"], about: "Sialkot manufacturer and exporter of workwear, sportswear, casual wear, martial-arts uniforms and hand-protection products." },
  { slug: "american-safety", name: "American Safety", monogram: "AS", logoPath: "/images/americansafety_logo.jpg", divisions: ["Safety Equipment"], about: "Brand of personal protective equipment for industrial and construction environments." },
  { slug: "prakash", name: "Prakash", monogram: "PR", logoPath: "/images/prakashpump_logo.jpg", divisions: ["Safety Equipment"], about: "Manufacturer of safety footwear and protective workwear." },
  { slug: "texmo-motors", name: "Texmo Motors", monogram: "TX", logoPath: "/images/Texmo.png", divisions: ["Motors & Pumps"], about: "Indian manufacturer of electric motors and water pumps for industrial and agricultural use." },
  { slug: "kirloskar", name: "Kirloskar", monogram: "KI", logoPath: "https://kirloskar.com/img/KIRLOSKAR%20SAFE%20SPACE%20LOGO-01.jpg", divisions: ["Industrial Equipment"], about: "Indian industrial engineering brand associated with pumps, engines, compressors and related equipment." },
  { slug: "deutz", name: "DEUTZ", monogram: "DE", logoPath: "https://cdn.brandfetch.io/idChsETzaN/w/1259/h/1259/theme/dark/icon.png?c=1bxid64Mup7aczewSAYMX&t=1764587766440", divisions: ["Industrial Equipment"], about: "German manufacturer of drive systems and engines for industrial applications." },
  { slug: "multi-fit", name: "Multi-fit", monogram: "MF", logoPath: "/images/multifit.jpg", divisions: ["Spare Parts"], about: "Multi-fit consumables and replacement parts supplied by Al Safwa Trading." },
];

export const getBrandLogoUrl = (path?: string) => !path ? "" : (path.startsWith("/") || path.startsWith("https://") || path.startsWith("http://") ? path : supabase.storage.from("brand-images").getPublicUrl(path).data.publicUrl);

function usableBrandLogo(path?: string | null): string | undefined {
  return path || undefined;
}

function mapLiveBrand(row: any): Brand {
  const slug = String(row.slug || "").toLowerCase();
  const fallback = brands.find((b) => b.slug.toLowerCase() === slug);
  return {
    slug,
    name: row.name,
    nameAr: row.name_ar || undefined,
    descriptionAr: row.description_ar || undefined,
    metaTitleAr: row.meta_title_ar || undefined,
    metaDescriptionAr: row.meta_description_ar || undefined,
    quickSummaryEn: row.quick_summary_en || undefined,
    quickSummaryAr: row.quick_summary_ar || undefined,
    faqEn: row.faq_en || undefined,
    faqAr: row.faq_ar || undefined,
    monogram: fallback?.monogram || row.name.slice(0, 2).toUpperCase(),
    divisions: fallback?.divisions || ["Industrial Equipment"],
    about: row.description || fallback?.about || `${row.name} products supplied by Al Safwa Trading in Oman.`,
    logoPath: usableBrandLogo(row.logo_path) || fallback?.logoPath,
  };
}

export async function fetchBrands(): Promise<Brand[]> {
  const { data, error } = await supabase.from("brands").select("name,slug,logo_path,description,name_ar,description_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar,active,sort_order").eq("active", true).order("sort_order", { ascending: true }).order("name", { ascending: true });
  return error || !data?.length ? brands : data.map(mapLiveBrand);
}

export async function fetchBrand(slug: string): Promise<Brand | undefined> {
  const { data, error } = await supabase.from("brands").select("name,slug,logo_path,description,name_ar,description_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar,active,sort_order").eq("slug", slug).eq("active", true).maybeSingle();
  if (error) {
    console.error("Brand detail lookup failed:", slug, error);
    throw error;
  }
  if (!data) return brands.find((b) => b.slug === slug);
  return mapLiveBrand(data);
}

export const getBrand = (slug: string): Brand | undefined => brands.find((b) => slug !== undefined && b.slug === slug);

export const TRADEMARK_NOTE = "All brand names and trademarks shown on this website are the property of their respective owners. Product listings are provided for enquiry. Brand names and trademarks remain the property of their respective owners.";

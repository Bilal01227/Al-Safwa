import type { Product } from "../../types";
import { supabase } from "../../supabase";
import { powerTools } from "./power-tools";
import { safetyEquipment } from "./safety-equipment";
import { motorsPumps } from "./motors-pumps";
import { handTools } from "./hand-tools";
import { spareParts } from "./spare-parts";

/**
 * Legacy catalogue data is retained only as an emergency fallback if the
 * database cannot be reached. Once Supabase is available, the database is
 * authoritative so Admin CRUD (create/edit/delete/active) controls the site.
 */
export const products: Product[] = [
  ...powerTools,
  ...safetyEquipment,
  ...motorsPumps,
  ...handTools,
  ...spareParts,
];

type DbProduct = {
  id: string;
  name: string;
  slug: string;
  brand_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  model_number: string | null;
  sku: string | null;
  short_description: string | null;
  full_description: string | null;
  specifications: Record<string, string> | null;
  name_ar: string | null;
  description_ar: string | null;
  specifications_ar: Record<string, string> | null;
  faq_en: Array<{ question: string; answer: string }> | null;
  faq_ar: Array<{ question: string; answer: string }> | null;
  meta_title_ar: string | null;
  meta_description_ar: string | null;
  quick_summary_en: string | null;
  quick_summary_ar: string | null;
  price: number | null;
  currency: string;
  price_type: string;
  availability_status: string;
  featured: boolean;
  verified: boolean;
  source_url: string | null;
  source_company: string | null;
  last_verified_at: string | null;
  active: boolean;
};

type Ref = { id: string; name: string; slug: string; image_path?: string | null; parent_id?: string | null };
type ImageRef = { product_id: string; storage_path: string; is_primary: boolean; sort_order: number };

function publicSpecifications(value: Record<string, string> | null | undefined): Record<string, string> {
  return Object.fromEntries(
    Object.entries(value || {}).filter(([rawKey]) => {
      const key = rawKey.trim().toLowerCase();
      return !key.includes("source") &&
        key !== "manufacturer / catalogue vendor" &&
        !key.startsWith("verification ");
    }),
  );
}

const categoryFallbackImages: Record<string, string> = {
  "agricultural-equipment": "/images/15-agricultural-equipment.png",
  "air-compressors": "/images/05-air-compressors.png",
  "angle-grinders": "/images/09-cutting-and-grinding.png",
  "battery-and-chargers": "/images/01-power-tools.png",
  "cleaner": "/images/13-cleaning-equipment.png",
  "cleaning": "/images/13-cleaning-equipment.png",
  "cleaning-equipment": "/images/13-cleaning-equipment.png",
  "combo-kit": "/images/01-power-tools.png",
  "concrete-drilling-demolition": "/images/16-rental-equipment.png",
  "cutting-concrete-metal": "/images/09-cutting-and-grinding.png",
  "cutting-tools": "/images/09-cutting-and-grinding.png",
  "die-grinders": "/images/09-cutting-and-grinding.png",
  "diesel-pumps": "/images/08-motors-and-pumps.png",
  "drilling-fixing": "/images/01-power-tools.png",
  "drills": "/images/01-power-tools.png",
  "ear-protection": "/images/06-safety-equipment.png",
  "electrical-equipment": "/images/14-electrical-equipment.png",
  "eye-protection": "/images/06-safety-equipment.png",
  "fall-protection": "/images/06-safety-equipment.png",
  "generators": "/images/04-generators.png",
  "gloves": "/images/06-safety-equipment.png",
  "grinders": "/images/09-cutting-and-grinding.png",
  "hammers": "/images/01-power-tools.png",
  "hand-tools": "/images/07-hand-tools.png",
  "heat-gun-laser": "/images/01-power-tools.png",
  "heat-gun-lasers": "/images/01-power-tools.png",
  "heat-guns": "/images/01-power-tools.png",
  "heavy-machinery": "/images/02-heavy-machinery.png",
  "helmets": "/images/06-safety-equipment.png",
  "high-vis-vests": "/images/06-safety-equipment.png",
  "impact-wrenches": "/images/01-power-tools.png",
  "industrial-equipment": "/images/16-rental-equipment.png",
  "jobsite-tool": "/images/07-hand-tools.png",
  "jobsite-tools": "/images/07-hand-tools.png",
  "lifting-equipment": "/images/12-lifting-and-material-handling.png",
  "makita-power-tools": "/images/01-power-tools.png",
  "measuring-tools": "/images/10-measuring-and-testing.png",
  "mixing-stirring": "/images/01-power-tools.png",
  "motors": "/images/08-motors-and-pumps.png",
  "motors-pumps": "/images/08-motors-and-pumps.png",
  "multi-tool-multi-cutter": "/images/01-power-tools.png",
  "nailers-staplers": "/images/01-power-tools.png",
  "ope": "/images/15-agricultural-equipment.png",
  "percussive-tools": "/images/01-power-tools.png",
  "pliers": "/images/07-hand-tools.png",
  "power-tools": "/images/01-power-tools.png",
  "pressure-pumps": "/images/08-motors-and-pumps.png",
  "pumps": "/images/08-motors-and-pumps.png",
  "ratchet-wrenches": "/images/07-hand-tools.png",
  "respiratory": "/images/06-safety-equipment.png",
  "rotary-hammers": "/images/01-power-tools.png",
  "router-bits": "/images/01-power-tools.png",
  "routers-planers": "/images/01-power-tools.png",
  "safety-equipment": "/images/06-safety-equipment.png",
  "safety-shoes": "/images/06-safety-equipment.png",
  "sanders": "/images/09-cutting-and-grinding.png",
  "sanding-polishing": "/images/09-cutting-and-grinding.png",
  "sawing": "/images/09-cutting-and-grinding.png",
  "screwdrivers": "/images/07-hand-tools.png",
  "sewage-pumps": "/images/08-motors-and-pumps.png",
  "spare-parts": "/images/11-spare-parts.png",
  "speciality-tools": "/images/07-hand-tools.png",
  "specialty-tools": "/images/07-hand-tools.png",
  "torque-wrenches": "/images/07-hand-tools.png",
  "water-pumps": "/images/08-motors-and-pumps.png",
  "welding-equipment": "/images/03-welding-equipment.png",
  "wrenches": "/images/07-hand-tools.png",
  "rental-equipment": "/images/16-rental-equipment.png",
};

async function fetchAllRows<T>(query: any): Promise<T[]> {
  const rows: T[] = [];
  // Keep catalogue requests below the Supabase statement-timeout threshold.
  // 250-row pages are also used by the production static generator.
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw error;
    const page = (data || []) as T[];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

async function fromSupabase(): Promise<Product[]> {
  const [p, b, c, i] = await Promise.all([
    fetchAllRows<DbProduct>(supabase.from("products").select(
      "id,name,slug,brand_id,category_id,subcategory_id,model_number,sku,short_description,specifications,name_ar,description_ar,specifications_ar,price,currency,price_type,availability_status,featured,verified,last_verified_at,active",
    ).eq("active", true)),
    fetchAllRows<Ref>(supabase.from("brands").select("id,name,slug")),
    fetchAllRows<Ref>(supabase.from("categories").select("id,name,slug,image_path,parent_id")),
    fetchAllRows<ImageRef>(supabase.from("product_images").select("product_id,storage_path,is_primary,sort_order").order("sort_order")),
  ]);

  const brandRefs = b;
  const categoryRefs = c;
  const images = i;

  return (p || []).map((x) => {
    const brand = brandRefs.find((v) => v.id === x.brand_id);
    const category = categoryRefs.find((v) => v.id === x.category_id);
    const subcategory = x.subcategory_id ? categoryRefs.find((v) => v.id === x.subcategory_id) : undefined;
    const parentCategory = category?.parent_id ? categoryRefs.find((v) => v.id === category.parent_id) : undefined;
    const primaryCategory = parentCategory || category;
    const image = images
      .filter((v) => v.product_id === x.id)
      .sort((a, z) => Number(z.is_primary) - Number(a.is_primary) || a.sort_order - z.sort_order)[0];

    // Exact product photo wins. Otherwise use the image managed on its category
    // in Admin > Categories, then fall back to the existing local category art.
    const categoryImage = category?.image_path
      ? supabase.storage.from("category-images").getPublicUrl(category.image_path).data.publicUrl
      : null;
    const fallbackImageUrl =
      categoryFallbackImages[primaryCategory?.slug || ""] ||
      categoryFallbackImages[category?.slug || ""] ||
      "/images/16-rental-equipment.png";
    const imageUrl = image
      ? ((image.storage_path.startsWith("https://") || image.storage_path.startsWith("http://")) ? image.storage_path : supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl)
      : categoryImage || fallbackImageUrl;

    return {
      slug: x.slug,
      productName: x.name,
      sku: x.sku || undefined,
      brand: brand?.name || "Al Safwa",
      brandSlug: brand?.slug || "al-safwa",
      modelNumber: x.model_number || "—",
      category: primaryCategory?.slug || "industrial-equipment",
      subcategory: subcategory?.name || (parentCategory ? category?.name : category?.name) || "Industrial Equipment",
      shortDescription: x.short_description || "",
      // Full descriptions and FAQs are loaded by the exact product-detail query.
      description: x.short_description || "",
      nameAr: x.name_ar || undefined,
      descriptionAr: x.description_ar || undefined,
      specificationsAr: x.specifications_ar || undefined,
      faqEn: x.faq_en || undefined,
      faqAr: x.faq_ar || undefined,
      metaTitleAr: x.meta_title_ar || undefined,
      metaDescriptionAr: x.meta_description_ar || undefined,
      quickSummaryEn: x.quick_summary_en || undefined,
      quickSummaryAr: x.quick_summary_ar || undefined,
      specifications: publicSpecifications(x.specifications),
      imageUrl,
      fallbackImageUrl,
      imageIsCategoryFallback: !image && !categoryImage,
      sourceUrl: x.source_url || "",
      sourceCompany: x.source_company || "",
      availability: x.availability_status,
      currency: x.currency,
      price: x.price,
      priceType: (x.price_type || "request_quote") as Product["priceType"],
      verified: x.verified,
      lastVerified: x.last_verified_at,
      featured: x.featured,
    };
  });
}

/** Count products only in their normalized parent division. Images are presentation fallbacks,
 * never category identifiers: using them here incorrectly merged unrelated catalogue counts. */
export function productMatchesDivision(product: Product, divisionSlug: string): boolean {
  return product.category === divisionSlug;
}

export async function fetchProducts(): Promise<Product[]> {
  try {
    // Supabase is authoritative. Every database product is retained in the public catalogue;
    // pagination prevents the default PostgREST row cap from truncating larger imports.
    return await fromSupabase();
  } catch (error) {
    // Keep a visible diagnostic in DevTools: never mistake this small legacy
    // emergency dataset for the complete live catalogue.
    console.error("Could not load the full Al Safwa product catalogue from Supabase:", error);
    return products;
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | undefined> {
  // Product detail routes must make a small, exact lookup. Fetching the entire
  // catalogue and every product image for a single URL can time out in crawlers.
  const { data: x, error } = await supabase
    .from("products")
    .select("id,name,slug,brand_id,category_id,subcategory_id,model_number,sku,short_description,full_description,specifications,name_ar,description_ar,specifications_ar,faq_en,faq_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,price,currency,price_type,availability_status,featured,verified,source_url,source_company,last_verified_at,active")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();

  if (error) {
    console.error("Product detail lookup failed:", slug, error);
    throw error;
  }
  if (!x) return undefined;

  const [brandResult, categoryResult, subcategoryResult, imageResult] = await Promise.all([
    supabase.from("brands").select("id,name,slug").eq("id", x.brand_id || "00000000-0000-0000-0000-000000000000").maybeSingle(),
    supabase.from("categories").select("id,name,slug,image_path,parent_id").eq("id", x.category_id || "00000000-0000-0000-0000-000000000000").maybeSingle(),
    supabase.from("categories").select("id,name,slug").eq("id", x.subcategory_id || "00000000-0000-0000-0000-000000000000").maybeSingle(),
    supabase.from("product_images").select("product_id,storage_path,is_primary,sort_order").eq("product_id", x.id).order("sort_order"),
  ]);

  const brand = brandResult.error ? null : brandResult.data as Ref | null;
  const category = (categoryResult.error ? null : categoryResult.data) as (Ref & { parent_id?: string | null }) | null;
  const subcategory = subcategoryResult.error ? null : subcategoryResult.data as Ref | null;
  const image = imageResult.error
    ? undefined
    : (imageResult.data || []).sort((a, z) => Number(z.is_primary) - Number(a.is_primary) || a.sort_order - z.sort_order)[0];

  let parentCategory: Ref | null = null;
  if (category?.parent_id) {
    const parentResult = await supabase.from("categories").select("id,name,slug").eq("id", category.parent_id).maybeSingle();
    if (!parentResult.error) parentCategory = parentResult.data as Ref | null;
  }

  const primaryCategory = parentCategory || category;
  const categoryImage = category?.image_path
    ? supabase.storage.from("category-images").getPublicUrl(category.image_path).data.publicUrl
    : null;
  const fallbackImageUrl =
    categoryFallbackImages[primaryCategory?.slug || ""] ||
    categoryFallbackImages[category?.slug || ""] ||
    "/images/16-rental-equipment.png";
  const imageUrl = image
    ? ((image.storage_path.startsWith("https://") || image.storage_path.startsWith("http://"))
      ? image.storage_path
      : supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl)
    : categoryImage || fallbackImageUrl;

  return {
    slug: x.slug,
    productName: x.name,
    sku: x.sku || undefined,
    brand: brand?.name || "Al Safwa",
    brandSlug: brand?.slug || "al-safwa",
    modelNumber: x.model_number || "—",
    category: primaryCategory?.slug || "industrial-equipment",
    subcategory: subcategory?.name || category?.name || "Industrial Equipment",
    shortDescription: x.short_description || "",
    description: x.full_description || x.short_description || "",
    nameAr: x.name_ar || undefined,
    descriptionAr: x.description_ar || undefined,
    specificationsAr: x.specifications_ar || undefined,
    faqEn: x.faq_en || undefined,
    faqAr: x.faq_ar || undefined,
    metaTitleAr: x.meta_title_ar || undefined,
    metaDescriptionAr: x.meta_description_ar || undefined,
    quickSummaryEn: x.quick_summary_en || undefined,
    quickSummaryAr: x.quick_summary_ar || undefined,
    specifications: publicSpecifications(x.specifications),
    imageUrl,
    fallbackImageUrl,
    imageIsCategoryFallback: !image && !categoryImage,
    sourceUrl: x.source_url || "",
    sourceCompany: x.source_company || "",
    availability: x.availability_status,
    currency: x.currency,
    price: x.price,
    priceType: (x.price_type || "request_quote") as Product["priceType"],
    verified: x.verified,
    lastVerified: x.last_verified_at,
    featured: x.featured,
  };
}

export async function fetchProductsByBrand(brandSlug: string): Promise<Product[]> {
  return (await fetchProducts()).filter((p) => p.brandSlug === brandSlug);
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  return (await fetchProducts()).filter((p) => p.featured);
}

export async function fetchRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const all = await fetchProducts();
  return all
    .filter((p) => p.slug !== product.slug && p.category === product.category)
    .concat(all.filter((p) => p.slug !== product.slug && p.category !== product.category))
    .slice(0, limit);
}

export function productCountByCategory(categorySlug: string): number {
  if (categorySlug === "rental-equipment") return 0;
  return products.filter((p) => p.category === categorySlug).length;
}

export function productCountByBrand(brandSlug: string): number {
  return products.filter((p) => p.brandSlug === brandSlug).length;
}

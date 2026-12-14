/** Shared data-model types — mirrors the Supabase catalogue schema. */

export type PriceType =
  | "fixed"
  | "starting_from"
  | "request_quote"
  | "request_rental_quote";

export interface Product {
  slug: string;
  productName: string;
  brand: string;
  brandSlug: string;
  modelNumber: string;
  sku?: string;
  category: string;
  subcategory: string;
  shortDescription: string;
  description?: string;
  /** Arabic translation of this same product record, not a separate product entity. */
  nameAr?: string;
  descriptionAr?: string;
  specificationsAr?: Record<string, string>;
  faqEn?: Array<{ question: string; answer: string }>;
  faqAr?: Array<{ question: string; answer: string }>;
  metaTitleAr?: string;
  metaDescriptionAr?: string;
  quickSummaryEn?: string;
  quickSummaryAr?: string;
  specifications: Record<string, string>;
  imageUrl: string;
  /** Local category art used when no verified individual product photo exists. */
  fallbackImageUrl?: string;
  imageIsCategoryFallback?: boolean;
  sourceUrl: string;
  sourceCompany: string;
  availability: string;
  price: number | null;
  currency: string;
  priceType: PriceType;
  verified: boolean;
  lastVerified: string | null;
  featured?: boolean;
}

export interface Brand {
  slug: string;
  name: string;
  monogram: string;
  divisions: string[];
  about: string;
  nameAr?: string;
  descriptionAr?: string;
  metaTitleAr?: string;
  metaDescriptionAr?: string;
  quickSummaryEn?: string;
  quickSummaryAr?: string;
  faqEn?: Array<{ question: string; answer: string }>;
  faqAr?: Array<{ question: string; answer: string }>;
  /** Relative path in the Supabase brand-images bucket. */
  logoPath?: string;
}

export interface Category {
  slug: string;
  name: string;
  blurb: string;
  nameAr?: string;
  descriptionAr?: string;
  blurbAr?: string;
  seoTitleAr?: string;
  seoDescriptionAr?: string;
  quickSummaryEn?: string;
  quickSummaryAr?: string;
  faqEn?: Array<{ question: string; answer: string }>;
  faqAr?: Array<{ question: string; answer: string }>;
  imageUrl: string;
  icon: IconKey;
  homepageVisible?: boolean;
  parentId?: string | null;
}

export interface RentalItem {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  description: string;
  condition: string;
  availability: string;
  dailyRate: string | null;
  weeklyRate: string | null;
  monthlyRate: string | null;
  imageUrl: string;
}

export interface Service {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  scope: string[];
  process: { title: string; detail: string }[];
  imageUrl: string;
  cta: "repair" | "maintenance" | "quote";
}

export type IconKey =
  | "drill"
  | "crane"
  | "helmet"
  | "wrench"
  | "motor"
  | "gear"
  | "hook"
  | "bolt";

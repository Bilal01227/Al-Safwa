export type BusinessLocale = "en" | "ar";

export interface ApprovedQuote {
  text: string;
  textAr: string;
  author: string;
  roleOrCompany: string;
  sourceUrl: string;
}

export interface ShopPhoto {
  src: string;
  alt: string;
  altAr: string;
  caption: string;
  captionAr: string;
  width: number;
  height: number;
}

export interface CatalogCounts {
  items: number;
  brands: number;
  categories: number;
}

export interface VerifiedCatalogStats extends CatalogCounts {
  location: string;
  disclaimer: string;
  disclaimerAr: string;
}

export interface VerifiedBusinessConfig {
  googleRating: number | null;
  googleReviewCount: number | null;
  googleMapsUrl: string | null;
  googleReviewLink: string | null;
  plusCode: string;
  phone: string;
  commercialRegistration: string | null;
  foundingYear: number | null;
  openingHours: { en: string; ar: string };
  approvedQuotes: ApprovedQuote[];
  shopPhotos: ShopPhoto[];
  serviceAreas: { en: string[]; ar: string[] };
  catalogStats: (counts: CatalogCounts) => VerifiedCatalogStats;
}

export const verifiedBusiness: VerifiedBusinessConfig = {
  // These proof fields intentionally remain empty until the owner supplies
  // current, verifiable values and approved media.
  googleRating: null,
  googleReviewCount: null,

  // Existing public shop pin and Google Business Profile place URL.
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=22.843413435210888%2C57.547324134826276",
  googleReviewLink:
    "https://search.google.com/local/writereview?placeid=ChIJJ2Frsf77jj4RyRewZBd2WIY",

  plusCode: "RGVW+9WM, Nizwa, Sinaya",
  phone: "+968 9016 7345",
  commercialRegistration: null,
  foundingYear: null,
  openingHours: {
    en: "Sun–Wed & Sat: 7:00 AM–1:00 PM and 3:30 PM–8:00 PM · Thu: 7:00 AM–1:00 PM and 1:30 PM–8:00 PM · Fri: 8:30 AM–11:00 AM",
    ar: "الأحد إلى الأربعاء والسبت: 7:00 صباحاً–1:00 ظهراً و3:30–8:00 مساءً · الخميس: 7:00 صباحاً–1:00 ظهراً و1:30–8:00 مساءً · الجمعة: 8:30–11:00 صباحاً",
  },

  approvedQuotes: [],
  shopPhotos: [],

  serviceAreas: {
    en: ["Nizwa, Sinaya", "Al Dakhiliyah Governorate", "Across Oman"],
    ar: ["نزوى، الصناعية", "محافظة الداخلية", "مختلف مناطق سلطنة عُمان"],
  },

  // Counts are passed from the existing live catalogue arrays in the page;
  // this keeps displayed totals tied to the catalogue rather than invented.
  catalogStats: (counts) => ({
    ...counts,
    location: "Nizwa, Sinaya",
    disclaimer: "A catalogue listing does not guarantee live stock.",
    disclaimerAr: "إدراج المنتج في الكتالوج لا يضمن توفره في المخزون حالياً.",
  }),
};

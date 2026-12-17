import { verifiedBusiness, type BusinessLocale } from "../data/verifiedBusiness";

export interface WhatsAppInquiry {
  locale?: BusinessLocale;
  productName?: string;
  serviceName?: string;
  modelNumber?: string;
  currentPageUrl?: string;
}

/**
 * Build a localized WhatsApp deep link with the relevant product/service,
 * model number and page URL. The current URL is read only in the browser;
 * callers may supply a canonical URL for static or server-side contexts.
 */
export function buildWhatsAppLink(options: WhatsAppInquiry = {}): string {
  const locale = options.locale ?? "en";
  const phone = verifiedBusiness.phone.replace(/\D/g, "");
  const pageUrl =
    options.currentPageUrl ??
    (typeof window !== "undefined" ? window.location.href : "https://alsafwaoman.com/");

  const subject = options.productName || options.serviceName;
  const lines =
    locale === "ar"
      ? [
          "مرحباً، أود الاستفسار لدى الصفوة للتجارة.",
          options.productName ? `المنتج: ${options.productName}` : "",
          options.serviceName ? `الخدمة: ${options.serviceName}` : "",
          options.modelNumber && options.modelNumber !== "—" ? `رقم الطراز: ${options.modelNumber}` : "",
          subject ? "" : "يرجى التواصل معي بشأن استفسار تجاري.",
          `صفحة الموقع: ${pageUrl}`,
        ]
      : [
          "Hello Al Safwa Trading, I would like to make an enquiry.",
          options.productName ? `Product: ${options.productName}` : "",
          options.serviceName ? `Service: ${options.serviceName}` : "",
          options.modelNumber && options.modelNumber !== "—" ? `Model number: ${options.modelNumber}` : "",
          subject ? "" : "Please contact me about a business enquiry.",
          `Page: ${pageUrl}`,
        ];

  const message = lines.filter(Boolean).join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

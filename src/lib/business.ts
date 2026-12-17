import { verifiedBusiness } from "../data/verifiedBusiness";

/**
 * Single source of truth for public business identity and contact details.
 * The website's direct-call and WhatsApp contact is the original customer line.
 * Google Maps is used only to identify the physical shop location.
 */
export const business = {
  name: "Al Safwa Trading",
  country: "Oman",
  tagline: "Industrial Tools, Equipment & Machinery",
  descriptor:
    "Industrial equipment supply, rental, repair and maintenance for contractors, workshops and industrial businesses across Oman.",

  // Original business contact line: direct calls and WhatsApp.
  phone: verifiedBusiness.phone,
  whatsappNumber: verifiedBusiness.phone.replace(/\D/g, ""),

  email: "",

  // Exact shop pin supplied by the user: 22.843413435210888, 57.547324134826276.
  addressLine1: "Nizwa, Sinaya",
  addressLine2: "Al Dakhiliyah Governorate, Sultanate of Oman",

  // Published Google Maps hours: daytime split shifts, with a short Friday morning session.
  hours: verifiedBusiness.openingHours.en,

  googleMapsEmbedUrl: "https://www.google.com/maps?q=22.843413435210888%2C57.547324134826276&z=19&output=embed",
  googleMapsUrl: verifiedBusiness.googleMapsUrl || "https://www.google.com/maps/search/?api=1&query=22.843413435210888%2C57.547324134826276",

  registration: verifiedBusiness.commercialRegistration || "",
  placeholdersPending: false,
} as const;

export const telHref = `tel:${business.phone.replace(/[^+\d]/g, "")}`;
export const mailHref = `mailto:${business.email}`;

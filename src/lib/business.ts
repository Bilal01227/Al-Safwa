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
  phone: "+968 9016 7345",
  whatsappNumber: "96890167345",

  email: "",

  // Exact shop pin supplied by the user.
  latitude: 22.843413435210888,
  longitude: 57.547324134826276,
  addressLine1: "Nizwa, Sinaya",
  addressLine2: "Al Dakhiliyah Governorate, Sultanate of Oman",

  // Public Google Business Profile snapshot checked 28 December 2026.
  // The check date is displayed with the numbers because ratings and review counts can change.
  googleRating: 4.7,
  googleReviewCount: 26,
  googleReviewsCheckedOn: "28 December 2026",

  // Published Google Maps hours: daytime split shifts, with a short Friday morning session.
  hours: "Sun–Wed & Sat: 7:00 AM–1:00 PM and 3:30 PM–8:00 PM · Thu: 7:00 AM–1:00 PM and 1:30 PM–8:00 PM · Fri: 8:30 AM–11:00 AM",

  googleMapsEmbedUrl: "https://www.google.com/maps?q=22.843413435210888%2C57.547324134826276&z=19&output=embed",
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=22.843413435210888%2C57.547324134826276",

  registration: "",
  placeholdersPending: false,
} as const;

export const telHref = `tel:${business.phone.replace(/[^+\d]/g, "")}`;
export const mailHref = `mailto:${business.email}`;

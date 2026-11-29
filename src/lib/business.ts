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

  // Exact shop pin supplied in DMS: 22°50'36.5\"N, 57°32'41.0\"E.\n  // Decimal coordinates: 22.8434722222, 57.5447222222.
  addressLine1: "RGVW+9WM, Nizwa, Sinaya",
  addressLine2: "Al Dakhiliyah Governorate, Sultanate of Oman",

  // Published Google Maps hours: daytime split shifts, with a short Friday morning session.
  hours: "Sun–Wed & Sat: 7:00 AM–1:00 PM and 3:30 PM–8:00 PM · Thu: 7:00 AM–1:00 PM and 1:30 PM–8:00 PM · Fri: 8:30 AM–11:00 AM",

  googleMapsEmbedUrl: "https://www.google.com/maps?q=22.8434722222%2C57.5447222222&z=19&output=embed",
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=22.8434722222%2C57.5447222222",

  registration: "",
  placeholdersPending: false,
} as const;

export const telHref = `tel:${business.phone.replace(/[^+\d]/g, "")}`;
export const mailHref = `mailto:${business.email}`;

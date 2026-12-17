import { verifiedBusiness } from "../data/verifiedBusiness";

interface TrustProofProps {
  items: number;
  brands: number;
  categories: number;
}

export default function TrustProof({ items, brands, categories }: TrustProofProps) {
  const stats = verifiedBusiness.catalogStats({ items, brands, categories });
  const hasGoogleProof =
    verifiedBusiness.googleRating !== null &&
    verifiedBusiness.googleReviewCount !== null &&
    Boolean(verifiedBusiness.googleMapsUrl);
  const hasThreeApprovedQuotes =
    verifiedBusiness.approvedQuotes.length === 3 &&
    verifiedBusiness.approvedQuotes.every(
      (quote) =>
        quote.text.trim() &&
        quote.author.trim() &&
        quote.roleOrCompany.trim() &&
        quote.sourceUrl.trim(),
    );

  return (
    <section aria-label="Business details and verified proof" className="border-b border-white/10 bg-ink py-7 text-paper">
      <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="grid gap-3 sm:grid-cols-2">
          {hasGoogleProof && (
            <a
              href={verifiedBusiness.googleReviewLink || verifiedBusiness.googleMapsUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-white/15 p-4 transition-colors hover:border-safety"
            >
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-mist">Verified Google profile</span>
              <span className="mt-2 block font-display text-2xl font-semibold">
                {verifiedBusiness.googleRating?.toFixed(1)} / 5
              </span>
              <span className="mt-1 block text-sm text-mist">
                {verifiedBusiness.googleReviewCount?.toLocaleString()} Google reviews
              </span>
            </a>
          )}

          <div className="border border-white/15 p-4">
            <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-mist">Catalogue scale</span>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { label: "Items", value: stats.items },
                { label: "Brands", value: stats.brands },
                { label: "Categories", value: stats.categories },
              ].map((stat) => (
                <div key={stat.label}>
                  <span className="block font-display text-2xl font-semibold tabular-nums">{stat.value.toLocaleString()}</span>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-mist">{stat.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-mist">{stats.disclaimer}</p>
          </div>

          {hasThreeApprovedQuotes && (
            <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
              {verifiedBusiness.approvedQuotes.map((quote, index) => (
                <figure key={quote.sourceUrl || index} className="border border-white/15 p-4">
                  <blockquote className="text-sm leading-relaxed">“{quote.text}”</blockquote>
                  <figcaption className="mt-3 border-t border-white/10 pt-3">
                    <span className="block text-sm font-semibold">{quote.author}</span>
                    <span className="block text-xs text-mist">{quote.roleOrCompany}</span>
                    <a href={quote.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-mono text-[9px] uppercase tracking-[0.12em] text-safety underline">
                      Source
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}

          {verifiedBusiness.shopPhotos.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
              {verifiedBusiness.shopPhotos.map((photo) => (
                <figure key={photo.src} className="overflow-hidden border border-white/15">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  {photo.caption && <figcaption className="p-2 text-xs text-mist">{photo.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </div>

        <a
          href={verifiedBusiness.googleMapsUrl || "https://www.google.com/maps/search/?api=1&query=RGVW%2B9WM%2C+Nizwa%2C+Sinaya"}
          target="_blank"
          rel="noopener noreferrer"
          className="group block overflow-hidden border border-white/15 transition-colors hover:border-safety"
          aria-label="Open Al Safwa Trading location in Google Maps"
        >
          <img
            src="/images/nizwa-sinaya-location-card.svg"
            alt="Schematic location card for Al Safwa Trading in Nizwa, Sinaya"
            width={720}
            height={260}
            loading="lazy"
            decoding="async"
            className="block aspect-[18/7] w-full object-cover"
          />
          <span className="flex items-center justify-between gap-3 bg-coal px-4 py-3">
            <span>
              <span className="block font-display text-lg font-semibold uppercase">Nizwa · Sinaya</span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-mist">{verifiedBusiness.plusCode}</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-safety group-hover:underline">Open map ↗</span>
          </span>
        </a>
      </div>
    </section>
  );
}

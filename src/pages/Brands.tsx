import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { brands as fallbackBrands, fetchBrand, fetchBrands, TRADEMARK_NOTE } from "../lib/data/brands";
import { fetchProducts, fetchProductsByBrand } from "../lib/data/products";
import { waHref, waBrandMessage } from "../lib/whatsapp";
import { business, telHref } from "../lib/business";
import { usePageMeta, siteTitle, revealStaticProductPrerender } from "../lib/seo";
import type { Brand, Product } from "../lib/types";
import { Reveal, CTAButton, PageHeader, SectionHead } from "../components/kit";
import { IcArrowUpRight, IcWhatsApp, IcPhone, IcArrowRight } from "../components/icons";
import ProductCard from "../components/ProductCard";
import BrandLogo from "../components/BrandLogo";
import { Link } from "react-router-dom";

export function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>(fallbackBrands);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let live = true;
    fetchBrands().then((rows) => live && setBrands(rows));
    fetchProducts().then((rows) => {
      if (!live) return;
      const next: Record<string, number> = {};
      rows.forEach((product) => { next[product.brandSlug] = (next[product.brandSlug] || 0) + 1; });
      setCounts(next);
    });
    return () => { live = false; };
  }, []);

  usePageMeta({
    title: siteTitle("Industrial Brands in Oman"),
    description: "Browse industrial and power-tool brands with products listed by Al Safwa Trading in Nizwa, Oman. Send the exact model, quantity and delivery location for a quotation; availability is confirmed per enquiry.",
    path: "/brands",
  });

  return (
    <>
      <PageHeader
        crumb="Brands"
        title="Brands We Supply"
        lead="Explore brands with products listed in our Nizwa catalogue. Send the exact model, quantity and delivery destination for an Oman quotation; current availability and delivery timing are confirmed per enquiry."
        ghost="BR"
      />
      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b, i) => {
              const count = counts[b.slug] ?? 0;
              return (
                <Reveal key={b.slug} delay={(i % 3) * 80}>
                  <Link to={`/brands/${b.slug}/`} className="card-hard group flex h-full flex-col p-6">
                    <div className="flex items-start justify-between">
                      <span className="grid h-14 w-14 place-items-center overflow-hidden bg-ink font-display text-2xl font-semibold text-safety transition-colors group-hover:bg-safety group-hover:text-paper">
                        <BrandLogo slug={b.slug} name={b.name} monogram={b.monogram} logoPath={b.logoPath} />
                      </span>
                      <span className="border border-ink/15 bg-paper-2 px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-smoke">
                        {count > 0 ? `${count} listed` : "On request"}
                      </span>
                    </div>
                    <h2 className="mt-5 font-display text-3xl font-semibold uppercase transition-colors group-hover:text-safety">{b.name}</h2>
                    <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-safety">{b.divisions.join(" · ")}</p>
                    <p className="mt-3 text-sm leading-relaxed text-smoke">{b.about}</p>
                    <span className="mt-auto flex items-center gap-2 border-t border-ink/10 pt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-safety">
                      View brand page
                      <IcArrowUpRight width={14} height={14} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
          <div className="mt-10 grid gap-5 border border-ink/15 bg-card p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.18em] text-safety">Contractor & project procurement</p>
              <h2 className="mt-2 font-display text-2xl font-semibold uppercase md:text-3xl">Bulk and multi-line brand quotations</h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-smoke">Send the brand, exact model or part number, quantity and BOQ for a project quotation. Volume pricing, spare-parts sourcing, manufacturer warranty coverage and any distributor or authorization status are confirmed for the specific product and supply channel before order confirmation.</p>
            </div>
            <div className="flex flex-wrap gap-3"><CTAButton to="/request-quote/?intent=tender" variant="dark">Submit project BOQ</CTAButton><CTAButton href={waHref(waBrandMessage("bulk brand supply"))} variant="wa"><IcWhatsApp /> Ask on WhatsApp</CTAButton></div>
          </div>
          <Reveal>
            <p className="mt-10 border border-dashed border-ink/25 bg-card px-4 py-3 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-smoke">{TRADEMARK_NOTE}</p>
          </Reveal>
        </div>
      </section>
    </>
  );
}

export function BrandDetailPage() {
  const { brand: brandSlug } = useParams();
  const [brand, setBrand] = useState<Brand | undefined | null>(null);
  const [items, setItems] = useState<Product[] | null>(null);
  const [lookupError, setLookupError] = useState(false);

  useEffect(() => {
    let live = true;
    setBrand(null);
    setItems(null);
    setLookupError(false);
    if (brandSlug) {
      fetchBrand(brandSlug).then((row) => {
        if (!live) return;
        setBrand(row);
        if (row) {
          fetchProductsByBrand(row.slug).then((list) => {
            if (!live) return;
            setItems(list);
            revealStaticProductPrerender();
          }).catch((error) => {
            console.error("Brand products could not be loaded:", brandSlug, error);
            if (live) { setItems([]); revealStaticProductPrerender(); }
          });
        } else {
          setItems([]);
          revealStaticProductPrerender();
        }
      }).catch((error) => {
        console.error("Brand detail could not be loaded:", brandSlug, error);
        if (!live) return;
        setLookupError(true);
        setBrand(null);
        setItems(null);
        revealStaticProductPrerender();
      });
    } else {
      setBrand(undefined);
      setItems([]);
    }
    return () => { live = false; };
  }, [brandSlug]);

  const fallbackBrand = brandSlug ? fallbackBrands.find((item) => item.slug === brandSlug) : undefined;
  const fallbackBrandName = brand?.name || fallbackBrand?.name ||
    (brandSlug ? brandSlug.split("-").filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ") : "Brand");

  const brandJsonLd = brand ? [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `https://alsafwaoman.com/brands/${brand.slug}/#brand`,
      name: brand.name,
      description: brand.about,
      url: `https://alsafwaoman.com/brands/${brand.slug}/`,
      isPartOf: { "@id": "https://alsafwaoman.com/#website" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
        { "@type": "ListItem", position: 2, name: "Brands", item: "https://alsafwaoman.com/brands/" },
        { "@type": "ListItem", position: 3, name: brand.name, item: `https://alsafwaoman.com/brands/${brand.slug}/` },
      ],
    },
    ...(brand.faqEn?.length ? [{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: brand.faqEn.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    }] : []),
  ] : undefined;

  usePageMeta({
    title: siteTitle(brand
      ? (brand.slug === "makita" ? "Makita Power Tools in Oman" : `${brand.name} in Oman`)
      : (brandSlug === "makita" ? "Makita Power Tools in Oman" : `${fallbackBrandName} in Oman`)),
    description: brand
      ? brand.slug === "makita"
        ? `Browse listed Makita power tools and models from ${business.name} in Nizwa, Sinaya, Oman. Send the model number and quantity for a quotation; pricing and availability are confirmed per enquiry.`
        : `${brand.name} products and models listed by ${business.name} in Nizwa, Oman. Send the exact model, quantity and delivery location for a quotation; current availability and delivery timing are confirmed per enquiry.`
      : `${fallbackBrandName} products listed by ${business.name} in Nizwa, Oman. Send the exact model and quantity to confirm quotation and availability.`,
    path: `/brands/${brandSlug ?? ""}`,
    jsonLd: brandJsonLd,
    indexable: Boolean(brandSlug && brand),
    enabled: Boolean(brandSlug) && brand !== null,
  });

  if (lookupError) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-4xl font-semibold uppercase">{fallbackBrandName}</h1>
      <p className="mt-4 text-smoke">Brand information is temporarily unavailable. Please contact Al Safwa Trading to confirm listed products and availability.</p>
      <div className="mt-8 flex justify-center gap-3">
        <CTAButton href={waHref(waBrandMessage(fallbackBrandName))} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton>
        <CTAButton to="/contact/" variant="dark">Contact us</CTAButton>
      </div>
    </div>;
  }

  if (brandSlug && brand === null && items === null) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6"><div className="skel mx-auto h-12 w-56" /><div className="skel mx-auto mt-5 h-4 w-72" /></div>;
  }

  if (!brand) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-5xl font-semibold uppercase">Brand not found</h1>
        <p className="mt-4 text-smoke">The brand page you requested is not active in the current catalogue.</p>
        <CTAButton to="/brands/" variant="dark" className="mt-8">All brands</CTAButton>
      </div>
    );
  }

  return (
    <>
      <section className="relative overflow-hidden bg-coal grid-dark">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-18">
          <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.22em] text-mist">
            <Link to="/" className="hover:text-safety">Home</Link><span className="mx-2 text-safety">/</span><Link to="/brands/" className="hover:text-safety">Brands</Link><span className="mx-2 text-safety">/</span><span className="text-safety">{brand.name}</span>
          </p>
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="flex items-center gap-6">
              <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden border border-steel-3 bg-steel font-display text-4xl font-semibold text-safety md:h-24 md:w-24">
                <BrandLogo slug={brand.slug} name={brand.name} monogram={brand.monogram} logoPath={brand.logoPath} />
              </span>
              <div>
                <h1 className="font-display text-5xl font-semibold uppercase leading-none text-paper md:text-7xl">{brand.name}</h1>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-mist">{brand.divisions.join(" · ")}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <CTAButton href={waHref(waBrandMessage(brand.name))} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton>
              <CTAButton to="/request-quote/" variant="safety">Request quote <IcArrowRight width={16} height={16} /></CTAButton>
              <CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call</CTAButton>
            </div>
          </div>
          <div className="mt-8 max-w-3xl space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-safety">Quick Technical Summary</p>
            <p className="leading-relaxed text-mist">{brand.quickSummaryEn || brand.about}</p>
            <p className="leading-relaxed text-mist">{brand.about}</p>
          </div>
          {brand.slug === "makita" && (
            <div className="mt-8 max-w-3xl border-l-2 border-safety bg-white/5 px-5 py-4">
              <h2 className="font-display text-2xl font-semibold uppercase text-paper">Makita Power Tools in Oman</h2>
              <p className="mt-2 leading-relaxed text-mist">
                Al Safwa Trading supplies Makita power tools alongside a wider range of industrial equipment,
                construction tools, safety products, motors, pumps and spare parts. Browse the Makita models
                currently listed below, or send the model number, required quantity and delivery location for a
                quotation. If the exact model is not shown, ask the team to source the required model.
              </p>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-mist">
                Product pricing is confirmed per quotation.
              </p>
            </div>
          )}
        </div>
        <div className="hazard h-2" aria-hidden="true" />
      </section>

      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead index="01" title={`${brand.name} — Listed Products`} lead="Catalogue entries currently published. Ask us about additional models from this brand." />
          {items === null ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="border border-ink/10 bg-card"><div className="skel aspect-[4/3]" /><div className="space-y-3 p-4"><div className="skel h-4 w-2/3" /><div className="skel h-3 w-full" /></div></div>)}</div>
          ) : items.length === 0 ? (
            <div className="border border-dashed border-ink/30 bg-card px-6 py-14 text-center">
              <h2 className="font-display text-3xl font-semibold uppercase">Ask us about {brand.name} products</h2>
              <p className="mx-auto mt-3 max-w-lg text-smoke">Catalogue entries for this brand are being verified before publication. Send us the model you need — pricing is confirmed per quotation.</p>
              <div className="mt-6 flex justify-center gap-3"><CTAButton href={waHref(waBrandMessage(brand.name))} variant="wa"><IcWhatsApp /> Ask on WhatsApp</CTAButton><CTAButton to="/request-quote/" variant="dark">Request a quote</CTAButton></div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((pr, i) => <Reveal key={pr.slug} delay={(i % 4) * 70}><ProductCard product={pr} index={i} /></Reveal>)}</div>
          )}
          {brand.faqEn?.length ? <section className="mt-10" aria-labelledby="brand-faq-heading">
            <h2 id="brand-faq-heading" className="font-display text-2xl font-semibold uppercase">Frequently Asked Questions</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {brand.faqEn.map((item,index)=><details key={index} className="border border-ink/10 bg-card p-4">
                <summary className="cursor-pointer font-semibold">{item.question}</summary>
                <p className="mt-3 text-sm leading-relaxed text-smoke">{item.answer}</p>
              </details>)}
            </div>
          </section> : null}
          <Reveal><p className="mt-10 border border-dashed border-ink/25 bg-card px-4 py-3 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-smoke">{TRADEMARK_NOTE}</p></Reveal>
        </div>
      </section>
    </>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Category, Product } from "../lib/types";
import { categories as fallbackCategories, fetchCategories } from "../lib/data/categories";
import { fetchProducts } from "../lib/data/products";
import { usePageMeta, siteTitle, revealStaticProductPrerender } from "../lib/seo";
import ProductCard from "../components/ProductCard";
import { PageHeader, SectionHead, CTAButton } from "../components/kit";

const humanize = (slug: string) =>
  slug.split("-").filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

export default function CategoryDetailPage() {
  const { slug = "" } = useParams();
  const [category, setCategory] = useState<Category | undefined>(() => fallbackCategories.find((item) => item.slug === slug));
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([fetchCategories(), fetchProducts()])
      .then(([rows, catalogue]) => {
        if (!live) return;
        const selected = rows.find((item) => item.slug === slug);
        setCategory(selected);
        setProducts(catalogue.filter((product) => product.category === slug));
      })
      .catch((error) => {
        console.error("Category page data could not be loaded:", slug, error);
        if (!live) return;
        setLoadError(true);
      })
      .finally(() => { if (live) { setLoading(false); revealStaticProductPrerender(); } });
    return () => { live = false; };
  }, [slug]);

  const title = category?.name || humanize(slug);
  const description = category?.blurb || `${title} products listed by Al Safwa Trading in Nizwa, Oman. Contact us to confirm model details, price and availability.`;
  const quickSummary = category?.quickSummaryEn || description;
  const faqs = category?.faqEn || [];
  const jsonLd = useMemo(() => [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `https://alsafwaoman.com/categories/${slug}/#category`,
      name: title,
      description,
      url: `https://alsafwaoman.com/categories/${slug}/`,
      isPartOf: { "@id": "https://alsafwaoman.com/#website" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
        { "@type": "ListItem", position: 2, name: "Categories", item: "https://alsafwaoman.com/categories/" },
        { "@type": "ListItem", position: 3, name: title, item: `https://alsafwaoman.com/categories/${slug}/` },
      ],
    },
    ...(faqs.length ? [{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    }] : []),
  ], [title, description, slug, faqs]);

  usePageMeta({
    title: siteTitle(title + " Equipment"),
    description,
    path: `/categories/${slug}`,
    jsonLd,
    indexable: Boolean(category && slug),
    enabled: !loading && Boolean(category && slug),
  });

  return (
    <>
      <PageHeader
        crumb="Product Categories"
        title={title}
        lead={description}
        ghost="CAT"
      />
      <section className="grid-light bg-paper py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 max-w-4xl border-l-2 border-safety bg-paper-2 px-5 py-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-safety">Quick Technical Summary</p>
            <p className="mt-2 leading-relaxed text-smoke">{quickSummary}</p>
          </div>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <SectionHead index="01" title={`${title} Catalogue`} lead={`${products.length} matching catalogue entries. Confirm the exact model and configuration before ordering.`} />
            <Link to="/products/" className="text-sm font-semibold text-safety underline underline-offset-4">View full catalogue</Link>
          </div>
          {loading ? (
            <p className="py-12 text-smoke">The live catalogue is loading; the static category links remain available above.</p>
          ) : loadError ? (
            <p className="py-12 text-smoke">The live catalogue could not be loaded. Please contact Al Safwa Trading for current product information.</p>
          ) : products.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
            </div>
          ) : (
            <div className="border border-dashed border-ink/20 bg-card px-6 py-12 text-center">
              <h2 className="font-display text-2xl font-semibold uppercase">No listed products in this category</h2>
              <p className="mx-auto mt-3 max-w-xl text-smoke">Ask the team about a model or specification that is not currently shown in the online catalogue.</p>
              <CTAButton to="/contact/" variant="dark" className="mt-6">Contact Al Safwa Trading</CTAButton>
            </div>
          )}
          {faqs.length ? <section className="mt-12" aria-labelledby="category-faq-heading">
            <h2 id="category-faq-heading" className="font-display text-2xl font-semibold uppercase">Frequently Asked Questions</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {faqs.map((item,index) => <details key={index} className="border border-ink/10 bg-card p-4">
                <summary className="cursor-pointer font-semibold">{item.question}</summary>
                <p className="mt-3 text-sm leading-relaxed text-smoke">{item.answer}</p>
              </details>)}
            </div>
          </section> : null}
        </div>
      </section>
    </>
  );
}

import { CTAButton, PageHeader } from "../components/kit";
import aboutContent from "../data/aboutContent.json";
import { verifiedBusiness, type BusinessLocale } from "../data/verifiedBusiness";
import { buildWhatsAppLink } from "../utils/whatsapp";
import { telHref } from "../lib/business";
import { usePageMeta } from "../lib/seo";

interface AboutProps {
  locale?: BusinessLocale;
}

export default function About({ locale = "en" }: AboutProps) {
  const content = aboutContent[locale];
  const arabic = locale === "ar";
  const route = arabic ? "/ar/about" : "/about";
  const pageUrl = `https://alsafwaoman.com${route}/`;
  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": pageUrl + "#about",
    name: content.metaTitle,
    description: content.metaDescription,
    url: pageUrl,
    inLanguage: arabic ? "ar-OM" : "en-OM",
    mainEntity: { "@id": "https://alsafwaoman.com/#organization" },
    about: { "@id": "https://alsafwaoman.com/#organization" },
    isPartOf: { "@id": "https://alsafwaoman.com/#website" },
  };

  const arabicCharCount = (value: string) => (value.match(/[\\u0600-\\u06FF]/g) || []).length;
  const arabicPageComplete =
    !arabic ||
    (arabicCharCount(content.metaTitle) >= 5 &&
      arabicCharCount(content.metaDescription) >= 20 &&
      arabicCharCount(content.lead) >= 20 &&
      content.sections.length === 6 &&
      content.sections.every((section) =>
        arabicCharCount(section.heading) >= 3 &&
        arabicCharCount(section.body) >= 20 &&
        (!section.cards ||
          section.cards.every((card) =>
            arabicCharCount(card.heading) >= 3 && arabicCharCount(card.body) >= 12
          ))
      ));

  usePageMeta({
    title: content.metaTitle,
    description: content.metaDescription,
    path: route,
    jsonLd: aboutSchema,
    indexable: arabicPageComplete,
  });

  return (
    <>
      <PageHeader
        crumb={arabic ? "من نحن" : "About"}
        title={content.title}
        lead={content.lead}
        ghost={arabic ? "من نحن" : "ABOUT"}
      />
      <section className="grid-light bg-paper py-14 md:py-20" lang={arabic ? "ar-OM" : "en-OM"} dir={arabic ? "rtl" : "ltr"}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-5 md:grid-cols-2">
            {content.sections.map((section) => (
              <article key={section.id} id={section.id} className="border border-ink/15 bg-card p-6 md:p-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-safety">{section.number}</p>
                <h2 className="mt-3 font-display text-2xl font-semibold uppercase leading-tight text-ink md:text-3xl">{section.heading}</h2>
                <p className="mt-4 text-sm leading-7 text-smoke">{section.body}</p>
                {"cards" in section && section.cards && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {section.cards.map((card) => (
                      <div key={card.heading} className="border border-ink/10 bg-paper p-4">
                        <h3 className="font-display text-lg font-semibold uppercase text-ink">{card.heading}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-smoke">{card.body}</p>
                      </div>
                    ))}
                  </div>
                )}
                {section.id === "contact-our-team" && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <CTAButton href={buildWhatsAppLink({ locale, serviceName: arabic ? "استفسار عام" : "general enquiry" })} variant="wa">
                      {arabic ? "راسلنا عبر واتساب" : "WhatsApp our team"}
                    </CTAButton>
                    <CTAButton href={telHref} variant="outlineDark">
                      {arabic ? "اتصل بنا" : "Call our team"}
                    </CTAButton>
                    <CTAButton to={arabic ? "/ar/request-quote/" : "/request-quote/"} variant="safety">
                      {arabic ? "طلب عرض سعر" : "Request a quote"}
                    </CTAButton>
                  </div>
                )}
              </article>
            ))}
          </div>
          <div className="mt-6 border border-ink/15 bg-paper-2 p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-smoke">{arabic ? "موقعنا" : "Our location"}</p>
            <p className="mt-2 font-semibold text-ink">{verifiedBusiness.plusCode}</p>
            <p className="mt-1 text-sm text-smoke">{arabic ? "ساعات العمل" : "Opening hours"}: {verifiedBusiness.openingHours[locale]}</p>
          </div>
        </div>
      </section>
    </>
  );
}

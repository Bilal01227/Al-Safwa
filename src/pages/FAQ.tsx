import { Link } from "react-router-dom";
import { business } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { usePageMeta } from "../lib/seo";
import { CTAButton, HazardBar, PageHeader } from "../components/kit";
import { IcArrowRight, IcWhatsApp } from "../components/icons";
import { faqContent } from "../lib/faqContent";

const pageTitle = "Industrial Equipment FAQs in Oman | Al Safwa Trading";
const pageDescription =
  "Answers about industrial equipment supply, power tools, machinery rental, spare parts, repairs and quotations from Al Safwa Trading in Nizwa, Oman.";

export default function FAQPage() {
  usePageMeta({
    title: pageTitle,
    description: pageDescription,
    path: "/faq",
    keywords: [
      "industrial equipment FAQs Oman",
      "industrial equipment supplier Oman",
      "power tools Oman",
      "equipment rental Oman",
      "industrial spare parts Oman",
      "equipment repair Oman",
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": "https://alsafwaoman.com/faq/#webpage",
        name: pageTitle,
        description: pageDescription,
        url: "https://alsafwaoman.com/faq/",
        inLanguage: "en-OM",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
          { "@type": "ListItem", position: 2, name: "FAQs", item: "https://alsafwaoman.com/faq/" },
        ],
      },
    ],
  });

  return (
    <>
      <PageHeader
        crumb="Help centre"
        title="Industrial Equipment FAQs"
        lead="Practical answers for contractors, workshops, maintenance teams and business buyers sourcing tools, machinery, spare parts and services in Oman."
        ghost="FAQ"
      />

      <section className="grid-light bg-paper py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col gap-5 border-l-2 border-safety bg-card p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Before you order</p>
              <p className="mt-2 text-sm leading-relaxed text-smoke">
                Product listings are for discovery. Exact specifications, price, availability, delivery timing and service or rental terms are confirmed for each enquiry.
              </p>
            </div>
            <Link to="/products/" className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-safety underline underline-offset-4">
              Browse the catalogue <IcArrowRight width={14} height={14} className="inline" />
            </Link>
          </div>

          <nav aria-label="Frequently asked questions sections" className="mb-12 flex flex-wrap gap-2">
            {faqContent.en.map((group, index) => (
              <a
                key={group.title}
                href={"#faq-group-" + (index + 1)}
                className="border border-ink/20 bg-card px-3 py-2 text-sm transition-colors hover:border-safety hover:text-safety"
              >
                {group.title}
              </a>
            ))}
          </nav>

          <div className="space-y-14">
            {faqContent.en.map((group, index) => (
              <section key={group.title} id={"faq-group-" + (index + 1)} className="scroll-mt-28">
                <div className="mb-5 flex items-end gap-4 border-b border-ink/20 pb-3">
                  <span className="font-mono text-sm text-safety">0{index + 1}</span>
                  <h2 className="font-display text-2xl font-semibold uppercase leading-tight md:text-3xl">{group.title}</h2>
                </div>
                <div className="space-y-3">
                  {group.items.map((item) => (
                    <details key={item.q} className="group border border-ink/15 bg-card p-4 transition-colors open:border-safety/50 sm:p-5">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold leading-snug text-ink marker:hidden">
                        <span>{item.q}</span>
                        <span aria-hidden="true" className="shrink-0 font-mono text-lg text-safety">+</span>
                      </summary>
                      <p className="mt-3 max-w-4xl border-t border-ink/10 pt-3 text-sm leading-7 text-smoke">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-coal grid-dark py-14 md:py-18">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-caution">Need a specific answer?</p>
            <h2 className="mt-2 font-display text-3xl font-semibold uppercase leading-tight text-paper md:text-4xl">Send your equipment requirement</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
              Share the model, quantity, application and site location. The team can review the request and confirm the next step.
            </p>
            <p className="mt-3 text-sm text-mist">{business.phone}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <CTAButton to="/request-quote/" variant="safety">Request a quote <IcArrowRight width={16} height={16} /></CTAButton>
            <CTAButton href={waHref(waGeneralMessage())} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton>
            <CTAButton to="/contact/" variant="outlineLight">Contact</CTAButton>
          </div>
        </div>
        <HazardBar className="absolute inset-x-0 bottom-0 h-2" />
      </section>
    </>
  );
}

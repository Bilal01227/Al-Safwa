import { Link } from "react-router-dom";
import { business, telHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { usePageMeta } from "../lib/seo";
import { CTAButton, HazardBar, PageHeader } from "../components/kit";
import { IcWhatsApp, IcPhone } from "../components/icons";
import policy from "../lib/returnPolicyContent.json";

const title = "Returns & Refunds Policy | Al Safwa Trading Oman";
const description = "Clear returns, refunds, defective product, warranty and business-order guidance from Al Safwa Trading in Nizwa, Oman.";
const pageUrl = "https://alsafwaoman.com/return-policy/";

export default function ReturnPolicyPage() {
  usePageMeta({
    title, description, path: "/return-policy",
    keywords: ["Al Safwa return policy", "returns and refunds Oman", "industrial equipment warranty Oman", "defective products Oman"],
    jsonLd: [
      { "@context": "https://schema.org", "@type": "WebPage", "@id": pageUrl + "#webpage", name: title, description, url: pageUrl, inLanguage: "en-OM" },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
        { "@type": "ListItem", position: 2, name: "Returns & Refunds Policy", item: pageUrl }
      ]}
    ]
  });

  return <>
    <PageHeader crumb="Customer information" title="Returns & Refunds Policy" lead="A practical, fair guide to product concerns, delivery issues, returns, refunds, warranties, rentals and business orders. We will explain the next step and consider the rights that apply to your purchase." ghost="RETURNS" />
    <section className="grid-light bg-paper py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 border-l-2 border-safety bg-card p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">A fair and clear process</p>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-smoke">{policy.intro}</p>
          <p className="mt-3 text-xs leading-6 text-smoke">Last reviewed: {policy.lastReviewed}</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-[270px_1fr]">
          <aside className="h-fit border border-ink/15 bg-card p-5 lg:sticky lg:top-28">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.18em] text-safety">On this page</p>
            <nav aria-label="Return policy sections" className="space-y-3">
              {policy.sections.map((section) => <a key={section.id} href={"#policy-" + section.id} className="block text-sm text-smoke transition-colors hover:text-safety">{section.title}</a>)}
              <a href="#official-legal-reference" className="block text-sm text-smoke transition-colors hover:text-safety">Official legal reference</a>
            </nav>
          </aside>
          <div className="space-y-10">
            {policy.sections.map((section, sectionIndex) => <section key={section.id} id={"policy-" + section.id} className="scroll-mt-28 border-b border-ink/15 pb-8 last:border-0">
              <div className="mb-3 flex items-baseline gap-4"><span className="font-mono text-sm text-safety">{String(sectionIndex + 1).padStart(2, "0")}</span><h2 className="font-display text-xl font-semibold uppercase leading-tight text-ink md:text-2xl">{section.title}</h2></div>
              <div className="max-w-4xl text-sm leading-7 text-smoke">
                {section.paragraphs.map((paragraph, index) => <p key={index} className={index ? "mt-3" : ""}>{paragraph}</p>)}
                {section.items.length > 0 && (section.listType === "ordered"
                  ? <ol className="ml-5 mt-3 list-decimal space-y-2">{section.items.map((item, index) => <li key={index}>{item}</li>)}</ol>
                  : <ul className="ml-5 mt-3 list-disc space-y-2">{section.items.map((item, index) => <li key={index}>{item}</li>)}</ul>)}
                {("links" in section ? section.links ?? [] : []).map((link) => <p key={link.url} className="mt-3"><a href={link.url} target={link.url.startsWith("https://cpa.gov.om/") ? "_blank" : undefined} rel={link.url.startsWith("https://cpa.gov.om/") ? "noopener noreferrer" : undefined} className="text-safety underline underline-offset-4">{link.label}</a></p>)}
              </div>
            </section>)}
            <section id="official-legal-reference" className="border-b border-ink/15 pb-8">
              <h2 className="mb-3 font-display text-xl font-semibold uppercase text-ink md:text-2xl">Official legal reference</h2>
              <p className="max-w-4xl text-sm leading-7 text-smoke">This page is a practical customer guide, not legal advice. Read the official law and Executive Regulation for the legal text. Where a mandatory legal requirement differs from this summary, the law prevails.</p>
              <p className="mt-3 text-sm"><a href={policy.legalSourceUrl} target="_blank" rel="noopener noreferrer" className="text-safety underline underline-offset-4">{policy.legalSourceLabel}</a></p>
            </section>
            <section className="pb-2">
              <h2 className="mb-3 font-display text-xl font-semibold uppercase text-ink md:text-2xl">Shop contact details</h2>
              <p className="text-sm leading-7 text-smoke">{business.name}<br />{business.addressLine1}, {business.addressLine2}<br />Telephone / WhatsApp: {business.phone}</p>
              <p className="mt-3 text-sm"><a href={waHref(waGeneralMessage())} className="text-safety underline underline-offset-4">Contact us on WhatsApp</a> · <Link to="/contact/" className="text-safety underline underline-offset-4">Website contact page</Link></p>
            </section>
            <div className="text-sm text-smoke">For product and purchasing questions, visit our <Link to="/faq/" className="text-safety underline underline-offset-4">FAQs</Link> or <Link to="/contact/" className="text-safety underline underline-offset-4">contact page</Link>.</div>
          </div>
        </div>
      </div>
    </section>
    <section className="relative overflow-hidden bg-coal grid-dark py-14">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 sm:px-6 md:grid-cols-[1fr_auto]">
        <div><p className="font-mono text-[11px] uppercase tracking-[0.2em] text-caution">Need help with an order?</p><h2 className="mt-2 font-display text-3xl font-semibold uppercase text-paper md:text-4xl">Speak with our team</h2><p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">Have your invoice, order or job reference ready if available. You can contact us even if you are still gathering the documents.</p></div>
        <div className="flex flex-wrap gap-3"><CTAButton href={waHref(waGeneralMessage())} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton><CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call {business.phone}</CTAButton><CTAButton to="/contact/" variant="safety">Contact</CTAButton></div>
      </div>
      <HazardBar className="absolute inset-x-0 bottom-0 h-2" />
    </section>
  </>;
}

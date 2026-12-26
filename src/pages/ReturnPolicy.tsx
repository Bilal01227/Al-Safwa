import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { business, telHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { usePageMeta } from "../lib/seo";
import { CTAButton, HazardBar, PageHeader } from "../components/kit";
import { IcWhatsApp, IcPhone } from "../components/icons";

const title = "Returns & Refunds Policy | Al Safwa Trading Oman";
const description = "Read Al Safwa Trading's returns, refunds, defective goods, warranty and return-request procedures for purchases in Oman.";

export default function ReturnPolicyPage() {
  const pageUrl = "https://alsafwaoman.com/return-policy/";
  usePageMeta({
    title, description, path: "/return-policy",
    keywords: ["Al Safwa return policy", "returns and refunds Oman", "defective products Oman", "Al Safwa Trading warranty"],
    jsonLd: [
      { "@context": "https://schema.org", "@type": "WebPage", "@id": pageUrl + "#webpage", name: title, description, url: pageUrl, inLanguage: "en-OM" },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
        { "@type": "ListItem", position: 2, name: "Returns & Refunds Policy", item: pageUrl }
      ]}
    ]
  });
  const sections: [string, string, ReactNode][] = [
    ["01", "Your statutory consumer rights", <>
      <p>This policy explains how to contact Al Safwa Trading about a return, replacement, refund or product issue. It does not limit rights available under the laws of the Sultanate of Oman.</p>
      <p className="mt-3">Under Article 16 of Oman's Consumer Protection Law (Royal Decree 66/2014), qualifying goods that are defective, do not conform to standard specifications or are unfit for the agreed purpose may be eligible for return or exchange and a refund within fifteen (15) days of receipt, without additional cost, subject to the legal conditions. Proof of purchase is required, and the defect must not have resulted from consumer misuse. The law and its Executive Regulation determine the goods and procedures to which these provisions apply.</p>
      <p className="mt-3">Nothing in this policy removes any mandatory consumer-protection, warranty or other legal right.</p>
    </>],
    ["02", "When to contact us", <>
      <p>Contact us as soon as reasonably possible if an item arrives visibly damaged, differs from the item agreed in your order, is missing components, or appears not to meet the agreed specification. For a claim under the statutory fifteen-day period, contact us promptly and within that period where applicable.</p>
      <p className="mt-3">Keep the product, packaging, accessories, delivery documents and purchase invoice until we have reviewed your request. Do not attempt a repair or modification before speaking with us if you intend to report a defect.</p>
    </>],
    ["03", "How to submit a return or refund request", <>
      <ol className="ml-5 list-decimal space-y-2">
        <li>Contact our team by telephone or WhatsApp using the details on this page.</li>
        <li>Provide your invoice or other proof of purchase, order details and the date you received the goods.</li>
        <li>Describe the issue and share clear photographs or a short video where helpful.</li>
        <li>Wait for our instructions before transporting or handing over the item. We will confirm the appropriate inspection or return arrangement.</li>
        <li>Following assessment, we will explain the available resolution in accordance with applicable law and the circumstances of the purchase.</li>
      </ol>
    </>],
    ["04", "Condition, inspection and documentation", <>
      <p>We may need to inspect the product and verify the reported issue, model, serial number, accessories and proof of purchase. Please retain all supplied parts and packaging where possible.</p>
      <p className="mt-3">A claim may be affected where evidence shows that damage was caused by misuse, improper installation, unauthorised modification, accidental damage or use contrary to the manufacturer's instructions. This does not override mandatory legal rights or applicable warranty obligations.</p>
    </>],
    ["05", "Special orders and product-specific terms", <>
      <p>For specially sourced, configured, cut-to-size or otherwise customised items, confirm the specification carefully before approving the order. Any limitation on a change-of-mind return will be communicated before purchase and will not restrict rights relating to defective or non-conforming goods under applicable Omani law.</p>
      <p className="mt-3">Perishable goods and other categories may be treated differently under applicable law. No exclusion in this policy is intended to remove a right that the law grants.</p>
    </>],
    ["06", "Warranty and after-sales support", <>
      <p>Product warranties may be provided by the manufacturer, authorised distributor or supplier and can vary by brand, model and product category. Refer to the warranty documentation supplied with the item or ask us to confirm the applicable warranty before purchase.</p>
      <p className="mt-3">Where a product is covered by warranty or applicable consumer-protection law, we will review the issue and explain the available repair, replacement or refund process.</p>
    </>],
    ["07", "Rental equipment and services", <>
      <p>Equipment rentals, repair work, maintenance and other services are governed by the scope, quotation and terms agreed for the particular booking or job. Please report any concern promptly so that it can be assessed.</p>
      <p className="mt-3">This goods-return policy does not automatically cancel a rental booking or service engagement. Cancellation, rental-period, deposit, damage or service remedies will be considered under the agreed terms and applicable Omani law.</p>
    </>],
    ["08", "Refund method and timing", <>
      <p>If a refund is approved or required, the amount, method and processing arrangements will be confirmed with the customer. Any refund will be handled in accordance with applicable Omani law and the original payment circumstances. We will not impose an additional charge where the law requires a return or refund without additional cost.</p>
    </>],
    ["09", "Contact Al Safwa Trading", <>
      <p>For return, replacement, refund or warranty enquiries, contact our Nizwa team:</p>
      <p className="mt-3 font-semibold text-ink">{business.name}</p>
      <p>{business.addressLine1}, {business.addressLine2}</p>
      <p>Telephone / WhatsApp: {business.phone}</p>
      <p className="mt-3">Please include your invoice number and product details so we can direct your request to the appropriate team.</p>
    </>]
  ];
  return <>
    <PageHeader crumb="Customer information" title="Returns & Refunds Policy" lead="Clear guidance on product returns, defective goods, refunds, warranty enquiries and after-sales support from Al Safwa Trading in Oman." ghost="RETURNS" />
    <section className="grid-light bg-paper py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 border-l-2 border-safety bg-card p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Policy overview</p>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-smoke">If you believe an item is defective, damaged, incorrect or not as agreed, contact us with your proof of purchase. We will review the matter under the applicable order terms and Oman's consumer-protection requirements.</p>
          <p className="mt-3 text-xs leading-6 text-smoke">Last reviewed: 27 December 2026</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
          <aside className="h-fit border border-ink/15 bg-card p-5 lg:sticky lg:top-28">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.18em] text-safety">On this page</p>
            <nav aria-label="Return policy sections" className="space-y-3">
              {sections.map((s) => <a key={s[0]} href={"#policy-" + s[0]} className="block text-sm text-smoke transition-colors hover:text-safety">{s[0]}. {s[1]}</a>)}
            </nav>
          </aside>
          <div className="space-y-10">
            {sections.map((s) => <section key={s[0]} id={"policy-" + s[0]} className="scroll-mt-28 border-b border-ink/15 pb-8 last:border-0">
              <div className="mb-3 flex items-baseline gap-4"><span className="font-mono text-sm text-safety">{s[0]}</span><h2 className="font-display text-xl font-semibold uppercase leading-tight text-ink md:text-2xl">{s[1]}</h2></div>
              <div className="max-w-4xl text-sm leading-7 text-smoke">{s[2]}</div>
            </section>)}
            <div className="text-sm text-smoke">For general product questions, visit our <Link to="/faq/" className="text-safety underline underline-offset-4">FAQs</Link> or <Link to="/contact/" className="text-safety underline underline-offset-4">contact page</Link>.</div>
          </div>
        </div>
      </div>
    </section>
    <section className="relative overflow-hidden bg-coal grid-dark py-14">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 sm:px-6 md:grid-cols-[1fr_auto]">
        <div><p className="font-mono text-[11px] uppercase tracking-[0.2em] text-caution">Need help with an order?</p><h2 className="mt-2 font-display text-3xl font-semibold uppercase text-paper md:text-4xl">Speak with our team</h2><p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">Have your invoice number, product model and a brief description of the issue ready.</p></div>
        <div className="flex flex-wrap gap-3"><CTAButton href={waHref(waGeneralMessage())} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton><CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call {business.phone}</CTAButton><CTAButton to="/contact/" variant="safety">Contact</CTAButton></div>
      </div>
      <HazardBar className="absolute inset-x-0 bottom-0 h-2" />
    </section>
  </>;
}

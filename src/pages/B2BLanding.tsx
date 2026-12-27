import { Link, useLocation } from "react-router-dom";
import { telHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { siteTitle, usePageMeta } from "../lib/seo";
import { CTAButton, PageHeader } from "../components/kit";
import { IcPhone, IcWhatsApp, IcArrowRight } from "../components/icons";

type ContentSection = { heading: string; body: string; points?: string[] };
type Landing = { crumb: string; title: string; description: string; ghost: string; sections: ContentSection[]; note: string };

const landings: Record<string, Landing> = {
  "/compliance": {
    crumb: "Vendor onboarding", title: "Corporate Compliance & Vendor Onboarding",
    description: "Al Safwa Trading supports supplier onboarding for contractors, project buyers, workshops and industrial procurement teams in Oman.", ghost: "AVL",
    sections: [
      { heading: "Company and tax documents", body: "Current company identity and supporting registration documents are provided directly to procurement teams as part of a secure vendor-onboarding request. Ask for the latest copies rather than relying on an old public scan.", points: ["Oman Commercial Registration details and trade documentation", "Oman VAT registration information and tax-invoice details", "OCCI membership evidence, where applicable and current", "Bank letter: current document availability is confirmed individually, and an approved copy is shared only through a secure channel"] },
      { heading: "JSRS and tender-specific requirements", body: "JSRS status is not represented as an active certification on this website. Where a tender requires JSRS or another operator-specific registration, the current status and eligibility must be confirmed before Al Safwa is represented as compliant for that tender." },
      { heading: "Purchase orders and invoicing", body: "Al Safwa Trading accepts official corporate Local Purchase Order (LPO) enquiries subject to the agreed commercial terms and order review. Oman VAT tax invoices can be issued for eligible supplies. Credit terms, payment milestones, line-item availability and delivery commitments are confirmed in the written quotation." },
      { heading: "Request the vendor pack", body: "The current vendor pack is supplied directly to procurement contacts after the requested documents have been checked and assembled. Use WhatsApp to request the company profile, CR and VAT documentation, OCCI evidence where applicable, and bank letter. A public one-click PDF is not published until the pack is complete and approved for release." }
    ],
    note: "Registration identifiers and certificates are not displayed as unverified badges. Procurement teams can request current documentation directly."
  },
  "/sectors/mep-contractors": {
    crumb: "MEP & construction", title: "MEP & Construction Supply in Oman",
    description: "Project-focused supply enquiries for mechanical, electrical, plumbing, civil and building-services contractors working across Oman.", ghost: "MEP",
    sections: [
      { heading: "Tools and materials for site teams", body: "Consolidate project requirements across power tools, hand tools, safety equipment, motors, pumps, site equipment and spare parts. Send the approved make, model, specification, quantity and required-on-site date so the team can check each line before quoting.", points: ["Drilling, cutting, grinding and fastening tools", "Electrical and mechanical workshop equipment", "PPE and site-safety product enquiries", "Pumps, motors, maintenance items and spare-parts sourcing", "Bulk and multi-line BOQ review for project packages"] },
      { heading: "Procurement support", body: "Submit the BOQ with approved brands or acceptable equivalents, delivery phases, site access constraints and required documentation. Corporate LPOs and Oman VAT invoice requirements can be included in the quotation brief; credit and payment terms are agreed before order confirmation." },
      { heading: "How to specify a package", body: "For an accurate comparison, include manufacturer, model or part number, technical rating, unit of measure, quantity, approved alternative rules and any inspection or submittal requirements. Unspecified lines are clarified rather than silently substituted." }
    ],
    note: "Catalogue entries are not live-stock guarantees. Brand authorization, warranty cover, exact specifications, price and delivery are confirmed against the specific supply channel and model."
  },
  "/sectors/oil-gas": {
    crumb: "Oil, gas & industrial", title: "Oil, Gas & Industrial Maintenance Supply in Oman",
    description: "Industrial procurement enquiries for maintenance contractors, workshops and project subcontractors serving Oman's energy and heavy-industry sectors.", ghost: "IND",
    sections: [
      { heading: "Maintenance and MRO requirements", body: "Send maintenance schedules, equipment nameplates, part references and approved-vendor specifications for review. The catalogue includes industrial tools, workshop equipment, motors, pumps, generators, safety products and related spare-parts enquiries.", points: ["Heavy-duty power and workshop tools", "Pumps, motors, generator and engine-related requirements", "Maintenance consumables and replacement parts", "Safety equipment and site-support products", "Multi-line BOQ and planned-maintenance supply requests"] },
      { heading: "Site and operator requirements", body: "For PDO, OQ or other operator-related projects, include the project owner, subcontractor, worksite, technical standards, hazardous-area classification and any approved-vendor or material-submittal requirements. Spark-resistant, intrinsically safe or other certified equipment must be specified by exact standard and model; never assume a general-purpose item is suitable for a hazardous area." },
      { heading: "Supplier registration accuracy", body: "This page does not claim PDO approval, OQ approval, JSRS certification or an operator-approved-vendor status. Current registration status and eligibility must be checked and documented against the specific tender before any compliance representation is made." }
    ],
    note: "Safety-critical equipment must be selected to the project's exact specification and certification requirements. Alternatives require buyer approval."
  },
  "/locations/duqm": {
    crumb: "Duqm", title: "Industrial Supply Enquiries for Duqm & SEZAD",
    description: "Industrial tools, site equipment, safety products and maintenance-supply enquiries for contractors and projects in Duqm, Oman.", ghost: "DQM",
    sections: [
      { heading: "Serving project requirements in Duqm", body: "Al Safwa Trading receives supply and equipment enquiries for Duqm Special Economic Zone and nearby project sites from its operating base in Nizwa, Oman. Send a BOQ or equipment list with the exact destination, site contact and required delivery date.", points: ["Project and contractor BOQ review", "Industrial tools, site equipment and PPE enquiries", "Pumps, motors, generators and spare-parts requirements", "Bulk transport, packaging and unloading needs recorded in the quote"] },
      { heading: "Logistics and lead-time checks", body: "There is no local warehouse or Duqm stockholding claim on this page. Stock, supplier sourcing, freight option, transport cost, access arrangements and realistic lead time are confirmed for the actual order before acceptance." }
    ],
    note: "For a Duqm quotation, include the project name, gate or delivery point, required-on-site date and any site induction or vehicle-access constraints."
  },
  "/locations/sohar": {
    crumb: "Sohar", title: "Industrial Supply Enquiries for Sohar & Sohar Freezone",
    description: "Procurement enquiries for industrial maintenance, workshops, factories and contractor sites in Sohar and Sohar Freezone, Oman.", ghost: "SOH",
    sections: [
      { heading: "Industrial and freezone supply", body: "Al Safwa Trading reviews requirements for Sohar industrial operations from its Nizwa base. Submit the equipment model, technical data, quantity and exact delivery location for a project quotation.", points: ["Plant and workshop tools", "Motors, pumps, generators and maintenance spare parts", "PPE, site-support equipment and consumables", "Contractor and multi-line BOQ submissions"] },
      { heading: "Delivery planning", body: "This page does not imply a Sohar branch, warehouse or locally held stock. Availability, sourcing, freight, transport method, delivery sequence and lead time are confirmed per request, including any industrial-port or freezone access requirements." }
    ],
    note: "Include whether delivery is to Sohar Industrial Port, Sohar Freezone, a factory, workshop or contractor's laydown area."
  },
  "/locations/muscat": {
    crumb: "Muscat", title: "Industrial Supply Enquiries for Muscat, Ghala & Rusayl",
    description: "Tools, equipment, safety products and industrial maintenance supply enquiries for contractors and businesses in Muscat, Ghala and Rusayl, Oman.", ghost: "MCT",
    sections: [
      { heading: "Supply for Muscat contractors and workshops", body: "Send project requirements for Ghala, Rusayl, Muscat workshops, warehouses and construction sites to Al Safwa Trading in Nizwa. The team reviews exact make, model, quantity and delivery destination before confirming the supply route.", points: ["Power tools and hand tools", "Electrical, mechanical and maintenance equipment", "Safety and site-support products", "Motors, pumps, generators and spare parts", "Project BOQ and corporate procurement enquiries"] },
      { heading: "Transport and availability", body: "This page does not claim a Muscat showroom, branch or warehouse. Product availability, supplier lead time, transport option, freight cost and site delivery arrangements are confirmed in the quotation." }
    ],
    note: "Specify Ghala, Rusayl or the exact Muscat project location, access hours and delivery contact when submitting a request."
  }
};

export default function B2BLandingPage() {
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const page = landings[path] || landings["/compliance"];
  const whatsappMessage = path === "/compliance" ? "Hello Al Safwa Trading, please share your current vendor onboarding documents and confirm CR, Oman VAT, OCCI and bank-letter details for supplier registration." : waGeneralMessage();
  usePageMeta({ title: siteTitle(page.title), description: page.description, path });
  return <>
    <PageHeader crumb={page.crumb} title={page.title} lead={page.description} ghost={page.ghost} />
    <section className="grid-light bg-paper py-14 md:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-8 font-mono text-[11px] uppercase tracking-[0.14em] text-smoke"><Link to="/" className="hover:text-safety">Home</Link><span className="mx-2">/</span><span>{page.crumb}</span></nav>
        <div className="grid gap-5 lg:grid-cols-2">
          {page.sections.map((section, index) => <article key={section.heading} className="border border-ink/15 bg-card p-6 md:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">0{index + 1} · Procurement</p>
            <h2 className="mt-3 font-display text-2xl font-semibold uppercase md:text-3xl">{section.heading}</h2>
            <p className="mt-4 text-sm leading-7 text-smoke">{section.body}</p>
            {section.points && <ul className="mt-5 space-y-2 border-t border-ink/10 pt-4">{section.points.map(point => <li key={point} className="flex gap-3 text-sm leading-relaxed"><span className="text-safety">—</span><span>{point}</span></li>)}</ul>}
          </article>)}
        </div>
        <div className="mt-8 border-l-4 border-caution bg-card px-5 py-4 text-sm leading-relaxed text-smoke">{page.note}</div>
        <div className="mt-10 flex flex-col gap-5 bg-ink p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div><h2 className="font-display text-2xl font-semibold uppercase text-paper md:text-3xl">Send your project requirement</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">Share a BOQ, model list, project location and required delivery date. Al Safwa Trading will review the scope and confirm what can be supplied.</p></div>
          <div className="flex flex-wrap gap-3"><CTAButton to="/request-quote/?intent=tender" variant="safety">Submit BOQ <IcArrowRight width={16} height={16} /></CTAButton><CTAButton href={waHref(whatsappMessage)} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton><CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call</CTAButton></div>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-ink/10 pt-6 text-sm">
          <Link to="/brands/" className="text-safety underline-offset-4 hover:underline">Browse brands</Link><Link to="/rental/" className="text-safety underline-offset-4 hover:underline">Equipment rental enquiries</Link><Link to="/industrial-tools-nizwa/" className="text-safety underline-offset-4 hover:underline">Nizwa industrial supply</Link><Link to="/locations/duqm/" className="text-safety underline-offset-4 hover:underline">Duqm</Link><Link to="/locations/sohar/" className="text-safety underline-offset-4 hover:underline">Sohar</Link><Link to="/locations/muscat/" className="text-safety underline-offset-4 hover:underline">Muscat</Link><Link to="/compliance/" className="text-safety underline-offset-4 hover:underline">Vendor onboarding</Link>
        </div>
      </div>
    </section>
  </>;
}

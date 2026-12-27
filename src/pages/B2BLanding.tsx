import { Link, useLocation } from "react-router-dom";
import { telHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { siteTitle, usePageMeta } from "../lib/seo";
import { CTAButton, HazardBar } from "../components/kit";
import {
  IcArrowRight, IcBolt, IcCheck, IcFileCheck, IcGear, IcHelmet,
  IcMotor, IcPhone, IcPin, IcShield, IcTruck, IcWrench, IcWhatsApp,
} from "../components/icons";

type IconName = "file" | "shield" | "gear" | "wrench" | "motor" | "helmet" | "truck" | "pin" | "bolt";
type ContentSection = { eyebrow: string; heading: string; body: string; points?: string[] };
type Landing = {
  crumb: string; title: string; description: string; ghost: string; heroAlt: string;
  intro: string; sectors: { title: string; detail: string; icon: IconName }[];
  sections: ContentSection[]; process: string[]; faqs: { q: string; a: string }[];
  note: string; focus: string[];
};

const iconMap = {
  file: IcFileCheck, shield: IcShield, gear: IcGear, wrench: IcWrench,
  motor: IcMotor, helmet: IcHelmet, truck: IcTruck, pin: IcPin, bolt: IcBolt,
};

const landings: Record<string, Landing> = {
  "/compliance": {
    crumb: "Corporate procurement", title: "Corporate Compliance & Vendor Onboarding in Oman",
    description: "A practical supplier-onboarding route for Omani contractors, procurement teams, workshops and project buyers. Request Al Safwa Trading's current corporate, tax and supplier-registration documents for your vendor file.",
    ghost: "AVL", heroAlt: "Industrial workshop and equipment prepared for corporate procurement and project supply in Oman",
    intro: "Need to add an industrial supplier to your Approved Vendor List (AVL)? Al Safwa Trading supports corporate vendor registration and procurement due diligence with current company documentation shared directly with the requesting buyer.",
    sectors: [
      { title: "Company credentials", detail: "Commercial Registration and corporate identity documents for supplier onboarding.", icon: "file" },
      { title: "Tax & membership", detail: "Oman VAT and OCCI supporting details for procurement records.", icon: "shield" },
      { title: "Supplier registration", detail: "JSRS supplier-registration information for buyer review and tender checks.", icon: "gear" },
      { title: "Purchase orders", detail: "Corporate LPO enquiries, written quotations and VAT invoice requirements.", icon: "wrench" },
    ],
    sections: [
      { eyebrow: "01 / DOCUMENTATION", heading: "Corporate documents for your vendor file", body: "Request the latest supplier documents for your procurement or accounts-payable team. Documents are supplied through a direct, controlled channel so your team can retain the current copies rather than relying on old public scans.", points: ["Oman Commercial Registration (CR) details and company identity documents", "Oman Chamber of Commerce and Industry (OCCI) membership information", "Oman VAT registration details and tax-invoice information", "JSRS supplier registration information for tender due diligence", "Company profile and bank documentation, where required by the buyer"] },
      { eyebrow: "02 / PROCUREMENT", heading: "LPO, quotation and VAT invoice workflow", body: "Corporate buyers can submit an item list, purchase request or bill of quantities. The written quotation confirms the offered make/model, quantities, pricing, availability, delivery estimate, payment terms and any supporting documents relevant to the order.", points: ["Official Local Purchase Order (LPO) enquiries", "Itemised quotations for multi-line purchase requests", "Oman VAT invoice requirements for eligible supplies", "Payment milestones and any credit terms agreed before order confirmation"] },
      { eyebrow: "03 / TENDER SUPPORT", heading: "Supplier checks before tender submission", body: "For tenders and framework agreements, identify the project owner, buyer entity, required supplier category, submission deadline and document checklist. Al Safwa Trading can confirm which current records are available for that specific onboarding pack; buyer or operator approval remains subject to the buyer's own evaluation." },
    ],
    process: ["Share the buyer's vendor form or document checklist.", "Tell us which credentials and supporting records are required.", "Receive the current approved documents through the agreed channel.", "Submit your BOQ or LPO enquiry for a separate commercial quotation."],
    faqs: [
      { q: "Can Al Safwa Trading provide documents for an Approved Vendor List (AVL)?", a: "Yes. Procurement teams can request current company, OCCI, Oman VAT and supplier-registration information for their onboarding checks. The buyer determines final AVL acceptance." },
      { q: "Can we purchase against a corporate LPO?", a: "Corporate LPO enquiries are accepted subject to line-item review and agreed commercial terms. The quotation confirms payment and delivery conditions before the order is accepted." },
      { q: "Can you issue an Oman VAT invoice?", a: "Oman VAT invoice requirements can be included in the request and are handled for eligible supplies. Share your billing entity and tax-document requirements when requesting a quotation." },
    ],
    note: "Registration documents support due diligence; final vendor approval, tender eligibility and operator-specific requirements are determined by the relevant buyer.",
    focus: ["corporate vendor registration Oman", "industrial supplier onboarding", "Approved Vendor List (AVL)", "Oman CR and OCCI documents", "Oman VAT supplier", "JSRS supplier registration", "corporate LPO supplier Oman"],
  },
  "/sectors/mep-contractors": {
    crumb: "MEP & construction", title: "MEP & Construction Supply for Contractors in Oman",
    description: "Project procurement for mechanical, electrical, plumbing and construction contractors. Request power tools, hand tools, site-safety products, pumps, motors, equipment and multi-line BOQ quotations in Oman.",
    ghost: "MEP", heroAlt: "Industrial tools and site equipment for mechanical, electrical and construction contractors",
    intro: "Support your next MEP, fit-out or construction package with a clear, specification-led supply enquiry. Al Safwa Trading reviews project BOQs, approved makes, quantities and delivery phases for contractors and maintenance teams across Oman.",
    sectors: [
      { title: "Mechanical works", detail: "Workshop tools, pumps, motors, fastening and maintenance requirements.", icon: "motor" },
      { title: "Electrical works", detail: "Installation tools, testing requirements and electrical worksite equipment enquiries.", icon: "bolt" },
      { title: "Plumbing & HVAC", detail: "Pumps, pipe-work accessories and building-services procurement requests.", icon: "wrench" },
      { title: "Site safety", detail: "PPE, protective equipment and construction site essentials.", icon: "helmet" },
    ],
    sections: [
      { eyebrow: "01 / PROJECT SUPPLY", heading: "MEP tools, equipment and construction materials", body: "Consolidate your project's tool and equipment needs into one schedule. Submit the specification and preferred manufacturer for each line so procurement can check suitable catalogue items or sourcing options before the quotation is prepared.", points: ["Cordless drills, rotary hammers, impact wrenches and fastening tools", "Angle grinders, circular saws, cutting and grinding accessories", "Hand tools, measuring tools and workshop equipment", "Motors, water pumps, generators and maintenance spare parts", "PPE, worksite safety products and contractor support equipment"] },
      { eyebrow: "02 / BOQ & SUBMITTALS", heading: "BOQ review and specification matching", body: "A detailed bill of quantities helps reduce substitutions and quote revisions. Include manufacturer, model or part number, technical rating, quantity, unit of measure, approved-equivalent rules and any inspection or material-submittal requirements. Unclear lines should be clarified before an alternative is proposed.", points: ["Excel, CSV or PDF BOQ and material schedules", "Approved brand lists and acceptable-equivalent rules", "Required-on-site dates, phased deliveries and site access details", "LPO, billing entity and Oman VAT invoice requirements"] },
      { eyebrow: "03 / DELIVERY PLANNING", heading: "Construction procurement across Oman", body: "For multi-site projects, identify each work package and delivery point separately. Product availability, supplier lead time, packing, transport, unloading needs and delivery sequence are confirmed against the actual order before commitment." },
    ],
    process: ["Send the BOQ, MTO or equipment schedule.", "Confirm approved brands, technical specifications and alternatives.", "Review the itemised quotation, lead times and delivery plan.", "Confirm the LPO/payment terms and release the order."],
    faqs: [
      { q: "Can you quote an MEP bill of quantities?", a: "Yes. Submit the BOQ as Excel, CSV or PDF with quantities, specifications, approved makes and the project delivery location. The team reviews the listed lines and confirms what can be offered." },
      { q: "Can you supply equipment for HVAC, electrical and plumbing contractors?", a: "You can submit requirements for mechanical, electrical, plumbing, HVAC, building-services and general construction packages. The exact product, make, specification and availability are confirmed line by line." },
      { q: "Can you deliver to more than one project site?", a: "Multi-site and phased delivery requirements can be included in the quotation request. Provide each site's address, contact, access information and required date so logistics can be reviewed." },
    ],
    note: "Catalogue listings are not a live-stock guarantee. Technical suitability, approved alternatives, warranty conditions, price and delivery are confirmed against the exact model and supply channel.",
    focus: ["MEP suppliers Oman", "construction tools supplier Oman", "mechanical electrical plumbing supplies", "contractor BOQ quotation Oman", "HVAC tools and equipment", "power tools for construction", "site safety PPE supplier"],
  },
  "/sectors/oil-gas": {
    crumb: "Oil, gas & industrial", title: "Oil & Gas, Industrial MRO and Maintenance Supply in Oman",
    description: "Industrial procurement enquiries for maintenance contractors, workshops and subcontractors supporting Oman's oil, gas, energy and heavy-industry supply chains. Submit model references, specifications and project BOQs for review.",
    ghost: "MRO", heroAlt: "Industrial equipment, tools and workshop supplies for oil and gas maintenance procurement",
    intro: "For maintenance, repair and operations (MRO), the right item is the one that matches the equipment, duty and site specification. Al Safwa Trading reviews tools, workshop equipment, motors, pumps, generators, safety products and spare-parts enquiries for industrial buyers.",
    sectors: [
      { title: "Maintenance tools", detail: "Industrial power tools, hand tools and workshop equipment.", icon: "wrench" },
      { title: "Rotating equipment", detail: "Motors, pumps, generator and engine-related requirements.", icon: "motor" },
      { title: "Safety products", detail: "PPE and task-specific site safety enquiries.", icon: "helmet" },
      { title: "MRO procurement", detail: "Planned maintenance lists, critical spares and BOQ requests.", icon: "gear" },
    ],
    sections: [
      { eyebrow: "01 / MRO PROCUREMENT", heading: "Industrial tools, workshop equipment and spare parts", body: "Submit your maintenance list, equipment nameplate, manufacturer part number or sample photograph. Clear reference data helps the team distinguish between similar models and review potential sourcing options for your plant, workshop or contractor requirement.", points: ["Heavy-duty power tools, drills, grinders and impact tools", "Workshop equipment, measuring tools and maintenance consumables", "Electric motors, water pumps and generator-related requirements", "Replacement parts and equipment-specific accessories", "PPE and site-support products for industrial maintenance teams"] },
      { eyebrow: "02 / TECHNICAL REVIEW", heading: "Specification-led oilfield and plant supply enquiries", body: "For energy and industrial environments, include the project owner, site, equipment tag, operating duty, technical standard, hazardous-area classification and material documentation required. Certified or hazardous-area equipment must be specified by exact standard and model; never infer suitability from a general product description.", points: ["Manufacturer, model, part number and equipment tag", "Voltage, power, flow, pressure, material and duty conditions where relevant", "Applicable API, IEC, ISO or project standards as stated by the buyer", "Inspection, traceability, test certificates and material-submittal requirements"] },
      { eyebrow: "03 / TENDER READINESS", heading: "Tender, subcontractor and supplier-registration checks", body: "Share tender-specific registration and documentation requirements early. Current corporate and JSRS supplier-registration information can be provided for due diligence; PDO, OQ or other operator-specific Approved Vendor List status is only represented where the relevant approval is explicitly confirmed for that entity and scope." },
    ],
    process: ["Identify the plant, project, equipment and delivery point.", "Provide part numbers, technical standards and inspection requirements.", "Review the itemised offer, documentation basis and lead time.", "Confirm buyer approvals, commercial terms and delivery arrangements."],
    faqs: [
      { q: "Can you quote oil and gas maintenance BOQs in Oman?", a: "Yes. Submit the maintenance BOQ or equipment list with part numbers, quantity, technical specifications, project location and required date. Each line is reviewed for a suitable offer or sourcing route." },
      { q: "Can you provide material certificates or inspection documents?", a: "List the exact documents required by the buyer or project specification. The quotation review confirms which documents are available for the offered product and source; do not assume a certificate is included unless it is stated." },
      { q: "Are all products suitable for hazardous areas?", a: "No. Hazardous-area suitability depends on the exact certification, zone, gas group, temperature class and model. Specify the required classification and obtain written confirmation before purchase or use." },
    ],
    note: "No general-purpose item should be treated as hazardous-area certified. Product certification, operator acceptance and tender eligibility are checked against the exact product and project.",
    focus: ["oil and gas supplier Oman", "industrial MRO supplies Oman", "oilfield maintenance tools", "industrial spare parts sourcing Oman", "plant maintenance procurement", "JSRS supplier Oman", "industrial equipment tender BOQ"],
  },
  "/locations/duqm": {
    crumb: "Duqm · SEZAD", title: "Industrial Equipment & Project Supply Enquiries for Duqm, Oman",
    description: "BOQ, industrial tools, site equipment, safety products and maintenance-supply enquiries for contractors and projects in Duqm Special Economic Zone (SEZAD), Oman.",
    ghost: "DQM", heroAlt: "Industrial workshop and site tools for project procurement enquiries serving Duqm, Oman",
    intro: "Planning a project or maintenance delivery in Duqm? Send the project BOQ, item specifications and exact destination so Al Safwa Trading can review supply options and logistics from its Nizwa operating base.",
    sectors: [
      { title: "SEZAD projects", detail: "Tender and contractor procurement enquiries for Duqm project sites.", icon: "file" },
      { title: "Site equipment", detail: "Power tools, workshop gear, PPE and worksite essentials.", icon: "gear" },
      { title: "Industrial MRO", detail: "Motors, pumps, generator requirements and replacement parts.", icon: "motor" },
      { title: "Delivery planning", detail: "Freight, access, unloading and phased delivery details.", icon: "truck" },
    ],
    sections: [
      { eyebrow: "01 / PROJECT REQUIREMENTS", heading: "Supply enquiries for Duqm Special Economic Zone", body: "Al Safwa Trading receives supply enquiries for contractors, workshops and industrial projects in Duqm and the Special Economic Zone at Duqm (SEZAD). Send a consolidated schedule to review construction tools, machinery-related requirements, safety products and maintenance items.", points: ["Contractor BOQ and material-list quotations", "Industrial tools, power tools and workshop equipment", "Pumps, motors, generators and spare-parts enquiries", "PPE and project site-support requirements"] },
      { eyebrow: "02 / TRANSPORT & LEAD TIME", heading: "Plan delivery to the actual project gate", body: "The published operating base is in Nizwa; this page does not imply a Duqm branch, local warehouse or Duqm-held stock. The quotation should confirm supplier lead time, freight option, transport cost, packaging, unloading responsibilities and realistic delivery window for the actual order.", points: ["Project name and exact gate, laydown area or delivery coordinates", "Required-on-site date and any phased delivery schedule", "Site induction, vehicle access, delivery-hour and unloading rules", "On-site contact name and receiving phone number"] },
    ],
    process: ["Send the Duqm project BOQ and target delivery date.", "Confirm specifications, quantity and any approved brands.", "Review sourcing, transport cost and delivery estimate.", "Approve the final quotation and written order terms."],
    faqs: [
      { q: "Do you handle industrial supply enquiries for Duqm and SEZAD?", a: "Yes. Contractors can submit Duqm and SEZAD project requirements for review from Al Safwa Trading's Nizwa operating base." },
      { q: "Do you have a warehouse or branch in Duqm?", a: "The published operating locality is Nizwa, Sinaya. No Duqm branch or warehouse is represented on this page; logistics and lead time are confirmed per order." },
      { q: "What information should a Duqm contractor include?", a: "Include the project or company name, BOQ, exact gate or delivery point, site contact, required-on-site date, access restrictions and unloading requirements." },
    ],
    note: "Service-area enquiries do not imply a local branch, warehouse or guaranteed local stock. Delivery feasibility is confirmed for each order.",
    focus: ["industrial supplier Duqm Oman", "SEZAD contractor supplies", "Duqm project BOQ quotation", "industrial tools Duqm", "construction equipment supply Duqm", "Duqm site delivery procurement"],
  },
  "/locations/sohar": {
    crumb: "Sohar · Freezone", title: "Industrial Supply & Contractor Procurement for Sohar, Oman",
    description: "Industrial tools, factory maintenance, workshop equipment, safety products and BOQ quotation enquiries for Sohar Industrial Port, Sohar Freezone and contractor sites in Oman.",
    ghost: "SOH", heroAlt: "Industrial tools and workshop equipment for factory and contractor supply enquiries in Sohar",
    intro: "For factories, workshops and contractors in Sohar, send the product references, technical details and receiving location together. Al Safwa Trading reviews each request from its Nizwa operating base and confirms sourcing and transport before order acceptance.",
    sectors: [
      { title: "Factory maintenance", detail: "Plant tools, maintenance consumables and critical spare enquiries.", icon: "gear" },
      { title: "Workshop supply", detail: "Power tools, hand tools, pumps and motors.", icon: "wrench" },
      { title: "Safety & PPE", detail: "Protective equipment and site-support requirements.", icon: "helmet" },
      { title: "Freezone logistics", detail: "Delivery-point, gate-access and receiving arrangements.", icon: "truck" },
    ],
    sections: [
      { eyebrow: "01 / INDUSTRIAL PROCUREMENT", heading: "Factory, plant and workshop equipment", body: "Submit industrial maintenance requirements for factories, plants, workshops and contractor operations in Sohar Industrial Port and Sohar Freezone. Exact models, ratings and technical requirements help avoid incorrect substitutions.", points: ["Workshop and industrial power tools", "Motors, water pumps and generator-related requirements", "Replacement parts, accessories and maintenance consumables", "PPE, safety products and contractor equipment", "Single-line and multi-line procurement requests"] },
      { eyebrow: "02 / SOHAR DELIVERY", heading: "Delivery planning for industrial and freezone sites", body: "Al Safwa Trading's published operating base is Nizwa. This page does not claim a Sohar office, warehouse or locally held stock. Supplier sourcing, freight, transport, site access and delivery estimates are checked against the actual destination and order.", points: ["Sohar Industrial Port, Sohar Freezone or named factory/workshop", "Gate-pass and security requirements for the receiving site", "Delivery window, vehicle restrictions and unloading arrangements", "Purchase order reference and receiving contact"] },
    ],
    process: ["Send the line-item list and technical references.", "Identify the factory, port, freezone or contractor destination.", "Review availability, freight and lead-time information.", "Confirm the quote and receiving arrangements in writing."],
    faqs: [
      { q: "Can I request a quotation for Sohar Freezone delivery?", a: "Yes. Identify the exact Sohar Freezone or industrial-site delivery point, required date, receiving contact and any access or gate-pass requirements." },
      { q: "Do you have a Sohar branch or local stock?", a: "The published shop locality is Nizwa, Sinaya. No Sohar branch, warehouse or local stockholding is claimed here; availability and transport are checked for each order." },
      { q: "What products can Sohar factories enquire about?", a: "Factories and contractors can submit requirements for industrial tools, workshop equipment, pumps, motors, generators, spare parts, maintenance consumables and PPE. Exact availability is confirmed after review." },
    ],
    note: "Sohar delivery is handled as a project-specific enquiry from the published Nizwa base; no local branch or stock promise is implied.",
    focus: ["industrial supplies Sohar Oman", "Sohar Freezone equipment supplier", "Sohar industrial maintenance tools", "factory MRO procurement Oman", "Sohar contractor BOQ", "industrial tools and PPE Sohar"],
  },
  "/locations/muscat": {
    crumb: "Muscat · Ghala · Rusayl", title: "Industrial Tools & Equipment Supply Enquiries for Muscat, Oman",
    description: "Power tools, workshop equipment, safety products, motors, pumps, spare parts and contractor BOQ enquiries for Muscat, Ghala, Rusayl and surrounding industrial areas.",
    ghost: "MCT", heroAlt: "Workshop tools, industrial equipment and site supplies for contractor procurement in Muscat",
    intro: "Muscat buyers can request project and workshop quotations by sharing a model list, quantities and the delivery destination. Al Safwa Trading reviews requirements from its Nizwa operating base and confirms the practical supply route before committing.",
    sectors: [
      { title: "Ghala workshops", detail: "Workshop tools, repair equipment and maintenance products.", icon: "wrench" },
      { title: "Rusayl industry", detail: "Factory, warehouse and industrial maintenance enquiries.", icon: "gear" },
      { title: "MEP contractors", detail: "Construction, electrical, mechanical and plumbing tool lists.", icon: "bolt" },
      { title: "Project delivery", detail: "BOQ review, sourcing and site delivery arrangements.", icon: "truck" },
    ],
    sections: [
      { eyebrow: "01 / MUSCAT BUYERS", heading: "Tools and equipment for contractors and workshops", body: "Submit equipment requirements for Ghala Industrial Area, Rusayl Industrial Estate, workshops, warehouses and construction sites across Muscat. The team reviews the exact make, model, quantity and intended application before preparing the quotation.", points: ["Professional power tools, hand tools and accessories", "Electrical and mechanical workshop equipment", "Motors, pumps, generators and spare parts", "Safety products, PPE and site-support equipment", "Bulk procurement and multi-line BOQ submissions"] },
      { eyebrow: "02 / TRANSPORT & AVAILABILITY", heading: "Confirm the route, cost and delivery window", body: "The public operating base is in Nizwa, not a Muscat showroom. The page makes no Muscat branch, warehouse or live-stock claim. Supplier availability, lead time, transport method, freight cost and site delivery are confirmed in writing for each request.", points: ["Choose Ghala, Rusayl or provide the complete Muscat destination", "Include site access hours, receiving contact and offloading needs", "State whether the order is urgent, phased or scheduled", "Include LPO and billing documentation requirements"] },
    ],
    process: ["Share the Muscat project or workshop requirement.", "Provide exact models, quantities and delivery location.", "Review the quotation and confirmed logistics estimate.", "Approve the order and agreed payment terms."],
    faqs: [
      { q: "Can Muscat companies request a quotation from Al Safwa Trading?", a: "Yes. Muscat contractors, workshops and businesses can submit product lists, BOQs and equipment enquiries for review from the Nizwa operating base." },
      { q: "Do you have a Muscat showroom?", a: "The published shop locality is Nizwa, Sinaya. This page does not represent a Muscat showroom or warehouse." },
      { q: "Can you quote for Ghala and Rusayl industrial areas?", a: "Yes. State whether delivery is for Ghala, Rusayl or another Muscat location, and include the receiving contact, access requirements and required-on-site date." },
    ],
    note: "Muscat is a service-area procurement enquiry, not a representation of a local branch. Availability, transport and delivery timings are confirmed per order.",
    focus: ["industrial equipment supplier Muscat", "industrial tools Muscat Oman", "Ghala workshop supplies", "Rusayl Industrial Estate supplier", "Muscat MEP contractor tools", "Muscat factory maintenance equipment"],
  },
};

function IconTile({ name }: { name: IconName }) {
  const Icon = iconMap[name];
  return <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-safety/25 bg-safety/10 text-safety"><Icon width={24} height={24} /></span>;
}

export default function B2BLandingPage() {
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const page = landings[path] || landings["/compliance"];
  const whatsappMessage = path === "/compliance"
    ? "Hello Al Safwa Trading, please share the current company, Oman VAT, OCCI and JSRS supplier-registration documents for corporate onboarding."
    : waGeneralMessage();

  usePageMeta({ title: siteTitle(page.title), description: page.description, path });

  return <>
    <header className="relative isolate overflow-hidden bg-coal text-paper">
      <img
        src="/images/b2b-industrial-workshop.webp"
        alt={page.heroAlt}
        width={960}
        height={540}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#081525]/95 via-[#081525]/82 to-[#081525]/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#081525]/55 via-transparent to-[#081525]/10" />
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 md:pb-20 md:pt-14">
        <nav aria-label="Breadcrumb" className="mb-8 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75">
          <Link to="/" className="hover:text-white">Home</Link><span className="mx-2 text-safety">/</span><span className="text-white">{page.crumb}</span>
        </nav>
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="max-w-4xl">
            <p className="mb-4 inline-flex items-center gap-2 border border-white/20 bg-white/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.19em] text-white/90 backdrop-blur-sm">
              <span className="h-2 w-2 bg-safety" /> Al Safwa Trading · Sultanate of Oman
            </p>
            <h1 className="font-display text-4xl font-semibold uppercase leading-[0.96] tracking-tight text-white md:text-6xl lg:text-7xl">{page.title}</h1>
            <p className="mt-6 max-w-3xl text-base leading-relaxed text-white/85 md:text-lg">{page.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CTAButton to="/request-quote/?intent=tender" variant="safety">Request a BOQ Quote <IcArrowRight width={16} height={16} /></CTAButton>
              <CTAButton href={waHref(whatsappMessage)} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton>
              <CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call</CTAButton>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-mono uppercase tracking-[0.12em] text-white/75">
              {page.focus.slice(0, 4).map((term) => <span key={term} className="flex items-center gap-2"><span className="h-1.5 w-1.5 bg-safety" />{term}</span>)}
            </div>
          </div>
          <aside className="border border-white/20 bg-[#071321]/80 p-5 shadow-2xl backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Procurement desk</p>
            <h2 className="mt-2 font-display text-2xl font-semibold uppercase text-white">Make the enquiry quote-ready</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">A clear specification saves time. Include the exact item, model, quantity, project and delivery point in your request.</p>
            <ul className="mt-5 space-y-3 border-t border-white/15 pt-4 text-sm text-white/85">
              {["BOQ or itemised product list", "Brand, model or part number", "Required-on-site date", "Company, project and site contact"].map((item) => <li key={item} className="flex gap-2"><IcCheck className="mt-0.5 text-safety" width={17} height={17} /><span>{item}</span></li>)}
            </ul>
          </aside>
        </div>
      </div>
      <HazardBar className="h-2" />
    </header>

    <main className="grid-light bg-paper py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section className="grid gap-8 border-b border-ink/15 pb-12 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Buyer information · {page.crumb}</p>
            <h2 className="mt-3 max-w-3xl font-display text-3xl font-semibold uppercase leading-tight md:text-4xl">{page.intro}</h2>
          </div>
          <div className="border-l-4 border-safety bg-card p-5 text-sm leading-relaxed text-smoke shadow-sm">
            <strong className="block font-display text-lg uppercase text-ink">Built for real procurement work</strong>
            Share the actual specification and delivery requirement. Product suitability, supplier availability, price, warranty conditions and delivery commitments are checked against the model and order.
          </div>
        </section>

        <section className="py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div><p className="font-mono text-[10px] uppercase tracking-[0.17em] text-safety">What buyers can request</p><h2 className="mt-2 font-display text-3xl font-semibold uppercase md:text-4xl">Supply capabilities & procurement areas</h2></div>
            <Link to="/products/" className="font-mono text-[10px] uppercase tracking-[0.13em] text-safety underline underline-offset-4">Browse catalogue <IcArrowRight className="ml-1 inline" width={14} height={14} /></Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {page.sectors.map((item, index) => <article key={item.title} className="group border border-ink/15 bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-safety hover:shadow-lg">
              <div className="flex items-center justify-between"><IconTile name={item.icon} /><span className="font-mono text-[10px] text-smoke">0{index + 1}</span></div>
              <h3 className="mt-5 font-display text-xl font-semibold uppercase">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-smoke">{item.detail}</p>
            </article>)}
          </div>
        </section>

        <section className="grid gap-5 py-8 lg:grid-cols-2">
          {page.sections.map((section, index) => <article key={section.heading} className="relative overflow-hidden border border-ink/15 bg-card p-6 shadow-sm md:p-8">
            <span aria-hidden="true" className="absolute -right-2 -top-7 font-display text-8xl font-bold text-ink/[0.035]">0{index + 1}</span>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">{section.eyebrow}</p>
            <h2 className="mt-3 max-w-xl font-display text-2xl font-semibold uppercase leading-tight md:text-3xl">{section.heading}</h2>
            <p className="mt-4 text-sm leading-7 text-smoke">{section.body}</p>
            {section.points && <ul className="mt-5 space-y-2 border-t border-ink/10 pt-4">{section.points.map((point) => <li key={point} className="flex gap-3 text-sm leading-relaxed"><IcCheck className="mt-0.5 shrink-0 text-safety" width={16} height={16} /><span>{point}</span></li>)}</ul>}
          </article>)}
        </section>

        <section className="my-12 grid gap-8 bg-ink p-6 text-paper md:p-9 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.19em] text-safety">A clear route from enquiry to order</p>
            <h2 className="mt-3 font-display text-3xl font-semibold uppercase leading-tight md:text-4xl">How procurement works</h2>
            <p className="mt-4 text-sm leading-relaxed text-mist">One complete request gives the team enough context to check specifications, pricing and logistics before you approve the supply.</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {page.process.map((step, index) => <li key={step} className="flex gap-4 border border-white/15 bg-white/[0.045] p-4"><span className="font-display text-3xl font-semibold text-safety">0{index + 1}</span><span className="pt-1 text-sm leading-relaxed text-white/85">{step}</span></li>)}
          </ol>
        </section>

        <section className="grid gap-8 py-8 lg:grid-cols-[.72fr_1.28fr]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Buyer questions</p>
            <h2 className="mt-3 font-display text-3xl font-semibold uppercase md:text-4xl">Frequently asked questions</h2>
            <p className="mt-4 text-sm leading-relaxed text-smoke">Answers for contractors, corporate procurement teams and industrial buyers requesting supply support in Oman.</p>
          </div>
          <div className="space-y-3">
            {page.faqs.map((faq) => <details key={faq.q} className="group border border-ink/15 bg-card p-5 open:border-safety">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold uppercase marker:hidden">{faq.q}<span className="text-2xl font-normal text-safety transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-4 border-t border-ink/10 pt-4 text-sm leading-7 text-smoke">{faq.a}</p>
            </details>)}
          </div>
        </section>

        <div className="mt-8 border-l-4 border-caution bg-card px-5 py-4 text-sm leading-relaxed text-smoke">{page.note}</div>
        <section className="relative mt-12 overflow-hidden bg-coal p-7 text-paper md:p-10">
          <img src="/images/b2b-industrial-workshop.webp" alt="" width={960} height={540} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[65%_55%] opacity-20" />
          <div className="relative">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Start your procurement request</p>
            <div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div><h2 className="font-display text-3xl font-semibold uppercase md:text-4xl">Send your project requirement</h2><p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">Share your BOQ, manufacturer and model references, quantity, project location and required delivery date. Request an itemised quotation and confirm supply details in writing.</p></div>
              <div className="flex flex-wrap gap-3"><CTAButton to="/request-quote/?intent=tender" variant="safety">Submit BOQ <IcArrowRight width={16} height={16} /></CTAButton><CTAButton href={waHref(whatsappMessage)} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton><CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call</CTAButton></div>
            </div>
          </div>
        </section>

        <nav aria-label="Related procurement pages" className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-ink/10 pt-6 text-sm">
          <Link to="/brands/" className="text-safety underline-offset-4 hover:underline">Browse brands</Link>
          <Link to="/rental/" className="text-safety underline-offset-4 hover:underline">Equipment rental</Link>
          <Link to="/industrial-tools-nizwa/" className="text-safety underline-offset-4 hover:underline">Nizwa industrial tools</Link>
          <Link to="/locations/duqm/" className="text-safety underline-offset-4 hover:underline">Duqm supply enquiries</Link>
          <Link to="/locations/sohar/" className="text-safety underline-offset-4 hover:underline">Sohar industrial supply</Link>
          <Link to="/locations/muscat/" className="text-safety underline-offset-4 hover:underline">Muscat equipment supply</Link>
          <Link to="/compliance/" className="text-safety underline-offset-4 hover:underline">Vendor onboarding</Link>
        </nav>
        <div className="mt-8 flex flex-wrap gap-2">{page.focus.map((term) => <span key={term} className="border border-ink/10 bg-card px-3 py-2 font-mono text-[9px] uppercase tracking-[0.08em] text-smoke">{term}</span>)}</div>
      </div>
    </main>
  </>;
}

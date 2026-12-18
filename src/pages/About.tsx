import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Factory,
  MapPin,
  MessageCircle,
  Package,
  Settings,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { business, telHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { IMG } from "../lib/data/images";
import { CTAButton, PageHeader, Reveal, SectionHead } from "../components/kit";
import { siteTitle, usePageMeta } from "../lib/seo";

const supplyAreas = [
  {
    number: "01",
    icon: Settings,
    title: "Power & hand tools",
    detail: "Drilling, cutting, grinding, fastening and general trade tools for workshop and site use.",
    href: "/categories/power-tools/",
    link: "Explore tool categories",
  },
  {
    number: "02",
    icon: Factory,
    title: "Motors, pumps & generators",
    detail: "Equipment enquiries for power generation, water movement and industrial drive applications.",
    href: "/categories/motors-pumps/",
    link: "Browse motors & pumps",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Safety equipment",
    detail: "Personal protective equipment and worksite safety products listed in the catalogue.",
    href: "/categories/safety-equipment/",
    link: "View safety equipment",
  },
  {
    number: "04",
    icon: Building2,
    title: "Machinery & site equipment",
    detail: "Industrial and construction equipment enquiries for projects, workshops and site operations.",
    href: "/categories/heavy-machinery/",
    link: "Browse equipment",
  },
  {
    number: "05",
    icon: Package,
    title: "Spare parts & consumables",
    detail: "Part and consumable enquiries matched against the equipment make, model and part reference.",
    href: "/categories/spare-parts/",
    link: "Find spare parts",
  },
];

const supportRoutes = [
  {
    icon: Package,
    title: "Product supply & sourcing",
    detail: "Request a quotation for a listed product or ask about an item that is not currently shown. The team confirms sourcing feasibility, specification and availability per enquiry.",
    href: "/products/",
    action: "Browse the catalogue",
  },
  {
    icon: ClipboardList,
    title: "Equipment rental enquiries",
    detail: "Share the equipment required, intended rental period and site location. Rates, availability and hire terms are confirmed against the specific request.",
    href: "/rental/",
    action: "View rental information",
  },
  {
    icon: Wrench,
    title: "Repair & maintenance enquiries",
    detail: "Provide the equipment type, make, model, fault or maintenance requirement and location so the scope can be reviewed and quoted.",
    href: "/services/",
    action: "Explore services",
  },
  {
    icon: Settings,
    title: "Spare-parts identification",
    detail: "Send the part number, equipment nameplate or clear photographs. Matching and supply are confirmed before an order is placed.",
    href: "/services/spare-parts/",
    action: "Ask about spare parts",
  },
];

const buyerTypes = [
  ["Contractors & project teams", "Tools, site equipment, machinery and project-specific quotation requests."],
  ["Workshops & fabrication businesses", "Workshop tools, consumables, equipment and repair enquiries."],
  ["Maintenance & facilities teams", "Replacement parts, motors, pumps, planned maintenance and breakdown enquiries."],
  ["Industrial & operational buyers", "Specification-led procurement for equipment, safety products and recurring requirements."],
];

const quoteSteps = [
  ["Define the requirement", "Share the equipment type, intended application, quantity and required location."],
  ["Identify the specification", "Provide the brand, exact model, rating, part number or nameplate details where available."],
  ["Review the quotation", "Confirm price, configuration, availability, lead time and any service or rental terms."],
  ["Approve the scope", "Proceed only after the product, work scope and commercial terms have been agreed."],
];

export default function AboutPage() {
  const description =
    "Learn about Al Safwa Trading, an Oman-based supplier of industrial tools, equipment and machinery operating from Nizwa, Sinaya. Explore its product, rental, repair and maintenance enquiry services.";
  const pageUrl = "https://alsafwaoman.com/about/";

  usePageMeta({
    title: siteTitle("About"),
    description,
    path: "/about",
    image: "https://alsafwaoman.com" + IMG.hero,
    keywords: [
      "Al Safwa Trading",
      "industrial equipment supplier Oman",
      "industrial tools Nizwa",
      "machinery and equipment Oman",
      "equipment rental Nizwa",
      "industrial repair and maintenance Oman",
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": pageUrl + "#about",
        name: "About Al Safwa Trading",
        description,
        url: pageUrl,
        mainEntity: {
          "@type": "Organization",
          name: business.name,
          url: "https://alsafwaoman.com/",
          telephone: business.phone,
          address: {
            "@type": "PostalAddress",
            addressLocality: business.addressLine1,
            addressRegion: "Al Dakhiliyah Governorate",
            addressCountry: "OM",
          },
          knowsAbout: [
            "Industrial tools",
            "Power tools and hand tools",
            "Safety equipment",
            "Industrial motors and pumps",
            "Generators and site equipment",
            "Spare parts",
            "Equipment rental enquiries",
            "Equipment repair and maintenance",
          ],
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://alsafwaoman.com/" },
          { "@type": "ListItem", position: 2, name: "About", item: pageUrl },
        ],
      },
    ],
  });

  return (
    <>
      <PageHeader
        crumb="About Al Safwa"
        title="Industrial supply for business-critical work."
        lead="Al Safwa Trading is an Oman-based supplier of industrial tools, equipment and machinery, operating from Nizwa, Sinaya. The business supports product, rental, repair and maintenance enquiries through a clear, specification-led quotation process."
        ghost="AL SAFWA"
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <CTAButton to="/products/" variant="safety">
            Explore catalogue <ArrowRight size={17} />
          </CTAButton>
          <CTAButton href={waHref(waGeneralMessage())} variant="outlineLight">
            <MessageCircle size={17} /> Speak with the team
          </CTAButton>
        </div>
      </PageHeader>

      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          <Reveal>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-safety">01 / Company profile</p>
            <h2 className="font-display text-4xl font-semibold uppercase leading-[0.98] md:text-5xl">
              A practical supply point for industrial buyers.
            </h2>
            <div className="mt-6 space-y-4 text-base leading-8 text-smoke">
              <p>
                Al Safwa Trading serves industrial and commercial requirements from Nizwa, in
                Al Dakhiliyah Governorate, Oman. Its public catalogue covers power tools, hand
                tools, safety equipment, motors, pumps, generators, spare parts and related
                industrial and site equipment.
              </p>
              <p>
                The business brings product enquiries together with channels for equipment
                rental, repair, preventive maintenance, field service and spare-parts sourcing.
                This gives procurement teams one place to begin a requirement, explain the
                application and request a quotation.
              </p>
              <p>
                The catalogue is a reference for product discovery, not a live-stock guarantee.
                Exact model configuration, specifications, price, availability and lead time are
                confirmed with the team for each enquiry before an order is agreed.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <CTAButton to="/about/" variant="outlineDark">
                Company profile <ArrowRight size={16} />
              </CTAButton>
              <CTAButton to="/request-quote/" variant="dark">
                Request a quotation <ArrowUpRight size={16} />
              </CTAButton>
            </div>
          </Reveal>

          <Reveal delay={120} className="relative">
            <figure className="relative overflow-hidden border border-ink/15 bg-steel">
              <img
                src={IMG.hero}
                alt="Industrial power tools arranged for workshop and site applications"
                loading="lazy"
                width={1600}
                height={1100}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 via-ink/35 to-transparent p-6 pt-20">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-caution">Operating base</p>
                <p className="mt-2 font-display text-2xl font-semibold uppercase text-paper">Nizwa · Oman</p>
                <p className="mt-1 text-sm text-mist">Sinaya, Al Dakhiliyah Governorate</p>
              </div>
              <span className="hazard-thin absolute inset-x-0 top-0 h-2" aria-hidden="true" />
            </figure>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="border border-ink/10 bg-card p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-smoke">Commercial model</p>
                <p className="mt-2 font-display text-xl font-semibold uppercase">Quote-led</p>
                <p className="mt-1 text-xs leading-relaxed text-smoke">Price and availability confirmed per request.</p>
              </div>
              <div className="border border-ink/10 bg-card p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-smoke">Market</p>
                <p className="mt-2 font-display text-xl font-semibold uppercase">Oman</p>
                <p className="mt-1 text-xs leading-relaxed text-smoke">Enquiries assessed by item and location.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-coal grid-dark py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            dark
            index="02"
            title="Supply areas"
            lead="Product categories available for enquiry through the Al Safwa Trading catalogue. Specific products, configurations and availability are confirmed individually."
            right={<CTAButton to="/categories/" variant="outlineLight">View product divisions <ArrowRight size={16} /></CTAButton>}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {supplyAreas.map((area, index) => {
              const Icon = area.icon;
              return (
                <Reveal key={area.number} delay={(index % 5) * 60}>
                  <article className="flex h-full flex-col border border-white/12 bg-white/[0.035] p-5 transition-colors hover:border-safety/70">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.18em] text-caution">{area.number}</span>
                      <Icon size={22} strokeWidth={1.6} className="text-safety" />
                    </div>
                    <h3 className="mt-7 font-display text-xl font-semibold uppercase leading-tight text-paper">{area.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-mist">{area.detail}</p>
                    <Link to={area.href} className="mt-5 inline-flex items-center gap-2 border-t border-white/10 pt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-caution hover:text-paper">
                      {area.link} <ArrowUpRight size={14} />
                    </Link>
                  </article>
                </Reveal>
              );
            })}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-mist/70">
            Brand names and trademarks shown on the website belong to their respective owners.
            A catalogue listing identifies a brand or product; it does not, by itself, represent
            a claim of exclusive distribution or manufacturer authorisation.
          </p>
        </div>
      </section>

      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            index="03"
            title="More than a product listing"
            lead="Alongside product supply, the website provides clear enquiry routes for equipment and after-purchase support requirements."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {supportRoutes.map((route, index) => {
              const Icon = route.icon;
              return (
                <Reveal key={route.title} delay={index * 70}>
                  <article className="card-hard flex h-full flex-col p-6 md:p-7">
                    <div className="flex items-start justify-between">
                      <span className="grid h-12 w-12 place-items-center border border-ink/15 bg-paper-2 text-safety">
                        <Icon size={23} strokeWidth={1.7} />
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-smoke">0{index + 1} / Support</span>
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-semibold uppercase">{route.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-smoke">{route.detail}</p>
                    <Link to={route.href} className="mt-6 inline-flex items-center gap-2 border-t border-ink/10 pt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-safety hover:text-ink">
                      {route.action} <ArrowRight size={15} />
                    </Link>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-steel py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-caution">04 / Procurement approach</p>
            <h2 className="font-display text-4xl font-semibold uppercase leading-[0.98] text-paper md:text-5xl">
              Clear requirements make better quotations.
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-mist">
              Industrial equipment is selected by its specification and intended duty—not only
              by its product name. A few accurate details help the team check the right item and
              return a more useful quotation.
            </p>
            <div className="mt-7 border border-white/15 bg-ink/30 p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-caution">Useful enquiry details</p>
              <ul className="mt-4 space-y-2.5 text-sm text-paper">
                {[
                  "Equipment type and intended application",
                  "Brand, exact model or part number",
                  "Required rating, capacity or key specification",
                  "Quantity, rental period or service requirement",
                  "Delivery destination or site location in Oman",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-caution" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-2">
            {quoteSteps.map(([title, detail], index) => (
              <Reveal key={title} delay={index * 65}>
                <article className="h-full border border-white/12 bg-white/[0.045] p-5 md:p-6">
                  <p className="font-mono text-xs tracking-[0.18em] text-caution">STEP 0{index + 1}</p>
                  <h3 className="mt-5 font-display text-2xl font-semibold uppercase text-paper">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-mist">{detail}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            index="05"
            title="Built around operational buyers"
            lead="The catalogue and enquiry routes are structured for organisations that need to identify, compare and source equipment for real work."
          />
          <div className="grid gap-0 border-y border-ink/15 md:grid-cols-2">
            {buyerTypes.map(([title, detail], index) => (
              <div key={title} className="grid grid-cols-[52px_1fr] gap-4 border-b border-ink/10 px-2 py-6 last:border-0 md:px-5 md:odd:border-r md:odd:border-ink/10">
                <span className="font-mono text-sm text-safety">0{index + 1}</span>
                <div>
                  <h3 className="font-display text-xl font-semibold uppercase">{title}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-smoke">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-coal grid-dark py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_0.9fr]">
          <Reveal>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-safety">06 / Location & contact</p>
            <h2 className="font-display text-4xl font-semibold uppercase leading-[0.98] text-paper md:text-5xl">
              Start with the requirement. We will confirm the details.
            </h2>
            <p className="mt-5 max-w-xl leading-relaxed text-mist">
              Al Safwa Trading operates from Nizwa, Sinaya, in Al Dakhiliyah Governorate.
              Product, rental and service requests from elsewhere in Oman can be discussed;
              response, site coverage and commercial terms are confirmed for each requirement.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CTAButton to="/request-quote/" variant="safety">Request a B2B quote <ArrowRight size={17} /></CTAButton>
              <CTAButton href={waHref(waGeneralMessage())} variant="wa"><MessageCircle size={17} /> WhatsApp</CTAButton>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="border border-white/15 bg-white/[0.035] p-6 md:p-8">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center border border-white/15 text-caution"><MapPin size={21} /></span>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist">Operating location</p>
                  <p className="mt-1 font-display text-xl font-semibold uppercase text-paper">Nizwa, Oman</p>
                </div>
              </div>
              <p className="mt-5 border-b border-white/10 pb-5 text-sm leading-relaxed text-mist">
                {business.addressLine1}<br />{business.addressLine2}
              </p>
              <a href={telHref} className="mt-5 inline-flex items-center gap-3 text-paper transition-colors hover:text-caution">
                <Building2 size={17} className="text-caution" /> {business.phone}
              </a>
              <div className="mt-6 flex flex-wrap gap-4 border-t border-white/10 pt-5 font-mono text-[10px] uppercase tracking-[0.13em]">
                <Link to="/contact/" className="inline-flex items-center gap-2 text-caution hover:text-paper">Contact details <ArrowUpRight size={14} /></Link>
                <a href={business.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-caution hover:text-paper">Open map <ArrowUpRight size={14} /></a>
                <a href={telHref} className="inline-flex items-center gap-2 text-caution hover:text-paper">Call Al Safwa <ArrowUpRight size={14} /></a>
              </div>
            </div>
          </Reveal>
        </div>
        <div className="hazard absolute inset-x-0 bottom-0 h-2" aria-hidden="true" />
      </section>
    </>
  );
}

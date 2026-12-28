import { business, telHref, mailHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { usePageMeta, siteTitle } from "../lib/seo";
import { CTAButton, PageHeader } from "../components/kit";
import { IcPhone, IcWhatsApp, IcMail, IcPin, IcClock, IcArrowUpRight } from "../components/icons";
import { useState, type FormEvent, type ReactNode } from "react";
import { saveSubmission } from "../lib/submissions";
import { trackEvent } from "../lib/analytics";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", company: "", phone: "", email: "", location: "", message: "", website: "" });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const submitEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.website.trim()) {
      setNotice({ kind: "success", text: "Thank you. Your enquiry has been received." });
      return;
    }
    const phoneValid = /^[+\d][\d\s()\-]{6,}$/.test(form.phone.trim());
    const emailValid = !form.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    if (!form.name.trim() || !phoneValid || !form.message.trim() || !emailValid) {
      setNotice({
        kind: "error",
        text: !form.name.trim()
          ? "Enter your name."
          : !phoneValid
            ? "Enter a valid phone number."
            : !emailValid
              ? "Enter a valid email address or leave the email field blank."
              : "Describe your requirement so the team can review it.",
      });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      const saved = await saveSubmission("quote", {
        name: form.name.trim(),
        company: form.company.trim(),
        phone: form.phone.trim(),
        whatsapp: form.phone.trim(),
        email: form.email.trim(),
        product: "General contact enquiry",
        model: "",
        quantity: "",
        location: form.location.trim(),
        projectName: "",
        deliveryTimeline: "",
        paymentPreference: "",
        requirement: form.message.trim(),
        website: "",
        intent: "general_contact",
      });
      trackEvent("contact_enquiry_submitted", { form_location: "contact_page", enquiry_type: "general" });
      setNotice({ kind: "success", text: "Your enquiry has been recorded. Reference: " + saved.id });
      setForm({ name: "", company: "", phone: "", email: "", location: "", message: "", website: "" });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Your enquiry could not be saved. Please contact us by phone or WhatsApp.",
      });
    } finally {
      setSending(false);
    }
  };

  usePageMeta({
    title: siteTitle("Contact"),
    description: `Contact ${business.name} in Nizwa, Sinaya, Oman by phone or WhatsApp, or find our shop using its Google Maps location. Request quotes, rental and repair support.`,
    path: "/contact",
  });

  const waDisplay = `+${business.whatsappNumber.replace(/\D/g, "")}`;

  const cards: { icon: ReactNode; label: string; value: string; sub?: string; href?: string; external?: boolean }[] = [
    { icon: <IcPhone width={20} height={20} />, label: "Business phone", value: business.phone, sub: "Primary shop contact", href: telHref },
    { icon: <IcWhatsApp width={20} height={20} />, label: "WhatsApp", value: waDisplay, sub: "WhatsApp enquiries", href: waHref(waGeneralMessage()), external: true },
    ...(business.email ? [{ icon: <IcMail width={20} height={20} />, label: "Email", value: business.email, sub: "Written quotations", href: mailHref }] : []),
    { icon: <IcPin width={20} height={20} />, label: "Address", value: business.addressLine1, sub: business.addressLine2 },
    { icon: <IcClock width={20} height={20} />, label: "Opening hours", value: business.hours },
    {
      icon: <IcArrowUpRight width={20} height={20} />,
      label: "Google Maps",
      value: "Open verified shop location",
      sub: "Nizwa, Sinaya — RGVW+9WM",
      href: business.googleMapsUrl,
      external: true,
    },
  ];

  return (
    <>
      <PageHeader
        crumb="Contact"
        title={`Contact ${business.name}`}
        lead="Quotes, rental, repair and maintenance — contact our team by phone or WhatsApp, or find our shop in Nizwa, Sinaya."
        ghost="TEL"
      />

      <section className="grid-light bg-paper py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => (
              <div key={c.label}>
                <div className="card-hard flex h-full flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center bg-ink text-safety">{c.icon}</span>
                  </div>
                  <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.18em] text-smoke">{c.label}</p>
                  {c.href ? (
                    <a
                      href={c.href}
                      {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="mt-1.5 font-display text-2xl font-semibold uppercase leading-tight transition-colors hover:text-safety"
                    >
                      {c.value}
                    </a>
                  ) : (
                    <p className="mt-1.5 font-display text-2xl font-semibold uppercase leading-tight">{c.value}</p>
                  )}
                  {c.sub && <p className="mt-1.5 text-sm text-smoke">{c.sub}</p>}
                </div>
              </div>
            ))}
          </div>

          <section className="mt-12 grid gap-8 border border-ink/15 bg-card p-6 md:grid-cols-[0.8fr_1.2fr] md:p-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Direct enquiry</p>
              <h2 className="mt-2 font-display text-3xl font-semibold uppercase text-ink">Tell us what you need</h2>
              <p className="mt-3 text-sm leading-7 text-smoke">
                Send a product, spare-parts, rental, repair or maintenance enquiry. Include the model, quantity and delivery or service location where known. The team checks the details before confirming price or availability.
              </p>
              <p className="mt-5 text-sm text-smoke">Prefer a direct conversation? Call <a className="font-semibold text-ink underline underline-offset-4" href={telHref}>{business.phone}</a> or use WhatsApp.</p>
            </div>
            <form className="grid gap-4" onSubmit={submitEnquiry} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Name <span className="sr-only">required</span>
                  <input required autoComplete="name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Your name" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Company (optional)
                  <input autoComplete="organization" value={form.company} onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Company name" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Phone / WhatsApp <span className="text-safety">*</span>
                  <input required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="+968 ..." />
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Email (optional)
                  <input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="name@company.com" />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium text-ink">
                Delivery / service location (optional)
                <input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="City, site or governorate" />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-ink">
                How can we help? <span className="text-safety">*</span>
                <textarea required rows={4} value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} className="min-h-28 border border-ink/20 bg-paper px-3 py-2 text-sm leading-6" placeholder="Product or service, model/part number, quantity and requirements..." />
              </label>
              <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
                <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => setForm((current) => ({ ...current, website: event.target.value }))} /></label>
              </div>
              <button type="submit" disabled={sending} className="inline-flex min-h-12 items-center justify-center bg-safety px-6 font-display text-base font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-safety-deep disabled:cursor-wait disabled:opacity-60">
                {sending ? "Sending enquiry..." : "Send enquiry"}
              </button>
              <p role="status" aria-live="polite" className={notice ? (notice.kind === "error" ? "text-sm text-red-700" : "text-sm text-green-700") : "sr-only"}>
                {notice?.text ?? ""}
              </p>
              <p className="text-xs leading-5 text-smoke">Your details are used to review and respond to this enquiry. Do not include passwords or sensitive financial information.</p>
            </form>
          </section>

          <div>
            <div className="mt-12 border border-ink/15 bg-card p-2">
              <iframe
                src={business.googleMapsEmbedUrl}
                title="Al Safwa Trading — verified Google Maps location, Nizwa Sinaya, Oman"
                loading="lazy"
                className="h-[340px] w-full border-0 grayscale-[35%] md:h-[440px]"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <p className="px-3 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-smoke">
                Shop location: RGVW+9WM, Nizwa, Sinaya, Al Dakhiliyah Governorate, Oman.
              </p>
            </div>
          </div>

          <div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-6 bg-ink p-6 md:p-8">
              <div>
                <h2 className="font-display text-3xl font-semibold uppercase text-paper">Start with a quote request</h2>
                <p className="mt-1 text-mist">Product, quantity and location — we respond with real pricing.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <CTAButton to="/request-quote/" variant="safety">Request a quote</CTAButton>
                <CTAButton href={waHref(waGeneralMessage())} variant="wa"><IcWhatsApp /> WhatsApp</CTAButton>
                <CTAButton href={telHref} variant="outlineLight"><IcPhone /> Call</CTAButton>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

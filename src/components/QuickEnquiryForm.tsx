import { useState, type FormEvent } from "react";
import { saveSubmission } from "../lib/submissions";
import { trackEvent } from "../lib/analytics";
import { business } from "../lib/business";

type QuickEnquiry = {
  name: string;
  company: string;
  phone: string;
  email: string;
  product: string;
  model: string;
  quantity: string;
  location: string;
  requirement: string;
  website: string;
};

const emptyForm: QuickEnquiry = {
  name: "",
  company: "",
  phone: "",
  email: "",
  product: "",
  model: "",
  quantity: "",
  location: "",
  requirement: "",
  website: "",
};

export default function QuickEnquiryForm() {
  const [form, setForm] = useState<QuickEnquiry>(emptyForm);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const update = (field: keyof QuickEnquiry, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validPhone = /^[+\d][\d\s()\-]{6,}$/.test(form.phone.trim());
    const validEmail = !form.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    if (!form.name.trim() || !validPhone || !form.product.trim() || !form.requirement.trim() || !validEmail) {
      setNotice({
        kind: "error",
        text: !form.name.trim()
          ? "Enter your name."
          : !validPhone
            ? "Enter a valid phone number."
            : !form.product.trim()
              ? "Tell us which product or service you need."
              : !validEmail
                ? "Enter a valid email address or leave it blank."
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
        product: form.product.trim(),
        model: form.model.trim(),
        quantity: form.quantity.trim(),
        location: form.location.trim(),
        projectName: "",
        deliveryTimeline: "",
        paymentPreference: "",
        requirement: form.requirement.trim(),
        website: form.website.trim(),
        intent: "homepage_enquiry",
      });
      trackEvent("homepage_enquiry_submitted", { form_location: "homepage", enquiry_type: "general" });
      setNotice({ kind: "success", text: "Your enquiry has been recorded. Reference: " + saved.id });
      setForm(emptyForm);
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error
          ? error.message
          : "Your enquiry could not be saved. Please call or WhatsApp Al Safwa Trading.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="homepage-enquiry" className="grid-light bg-paper py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-safety">Direct business enquiry</p>
          <h2 className="mt-3 font-display text-4xl font-semibold uppercase leading-[0.98] text-ink md:text-5xl">
            Tell us what your project needs.
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-7 text-smoke">
            Request product supply, spare parts, equipment rental, repair or maintenance support from {business.name}.
            Share the exact model, quantity and delivery or service location. The team will review your details and
            confirm pricing, availability and scope before you commit.
          </p>
          <p className="mt-6 text-sm text-smoke">
            Prefer to speak directly? Call{" "}
            <a className="font-semibold text-ink underline underline-offset-4" href={"tel:" + business.phone.replace(/[^+\d]/g, "")}>
              {business.phone}
            </a>
            .
          </p>
          <p className="mt-3 text-xs leading-6 text-smoke">
            Do not include passwords, card details or confidential financial information.
          </p>
        </div>

        <form onSubmit={submit} noValidate className="grid gap-4 border border-ink/15 bg-card p-5 shadow-[8px_8px_0_rgba(23,27,32,0.08)] md:grid-cols-2 md:p-7">
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Your name <span className="text-safety">*</span>
            <input required autoComplete="name" value={form.name} onChange={(event) => update("name", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Name" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Company (optional)
            <input autoComplete="organization" value={form.company} onChange={(event) => update("company", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Company name" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Phone / WhatsApp <span className="text-safety">*</span>
            <input required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="+968 ..." />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Email (optional)
            <input type="email" autoComplete="email" value={form.email} onChange={(event) => update("email", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="name@company.com" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Product or service <span className="text-safety">*</span>
            <input required value={form.product} onChange={(event) => update("product", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Power tool, pump, rental, repair..." />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Model / part number
            <input value={form.model} onChange={(event) => update("model", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Exact model or part number" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Quantity
            <input inputMode="numeric" value={form.quantity} onChange={(event) => update("quantity", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="Required quantity" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Delivery / service location
            <input value={form.location} onChange={(event) => update("location", event.target.value)} className="min-h-11 border border-ink/20 bg-paper px-3 text-sm" placeholder="City, site or governorate" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-ink md:col-span-2">
            Tell us what you need <span className="text-safety">*</span>
            <textarea required rows={4} value={form.requirement} onChange={(event) => update("requirement", event.target.value)} className="min-h-28 border border-ink/20 bg-paper px-3 py-2 text-sm leading-6" placeholder="Application, specification, rental period, fault or project requirement..." />
          </label>
          <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
            <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => update("website", event.target.value)} /></label>
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={sending} className="inline-flex min-h-12 w-full items-center justify-center bg-safety px-6 font-display text-base font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-safety-deep disabled:cursor-wait disabled:opacity-60 sm:w-auto">
              {sending ? "Sending enquiry..." : "Send enquiry"}
            </button>
            <p role="status" aria-live="polite" className={notice ? (notice.kind === "error" ? "mt-3 text-sm text-red-700" : "mt-3 text-sm text-green-700") : "sr-only"}>
              {notice?.text ?? ""}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}

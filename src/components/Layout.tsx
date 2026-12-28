import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { business, telHref, mailHref } from "../lib/business";
import { waHref, waGeneralMessage } from "../lib/whatsapp";
import { categories } from "../lib/data/categories";
import { brands } from "../lib/data/brands";
import { services } from "../lib/data/services";
import { CTAButton, HazardBar } from "./kit";
import { IcWhatsApp, IcPhone, IcMenu, IcX, IcArrowUpRight, IcMail } from "./icons";
import { Moon, Sun } from "lucide-react";
import alSafwaLogo from "../assets/al-safwa-logo.svg";

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <img
      src={alSafwaLogo}
      alt="Al Safwa Trading"
      width={size * 10}
      height={size * 3}
      className="block h-12 w-[180px] rounded-sm bg-white object-contain p-1"
      style={{ width: "clamp(76px, 25vw, 180px)", maxWidth: "180px" }}
      loading="eager"
      decoding="async"
      fetchPriority="high"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = "/images/al-safwa-logo.jpg";
      }}
    />
  );
}

const navItems = [
  { to: "/", label: "Home" },
  { to: "/products/", label: "Products" },
  { to: "/brands/", label: "Brands" },
  { to: "/faq/", label: "FAQs" },
  { to: "/about/", label: "About" },
  { to: "/rental/", label: "Rental" },
  { to: "/services/", label: "Services" },
  { to: "/repair/", label: "Repair" },
  { to: "/contact/", label: "Contact" },
];

function Header({ theme, onToggleTheme, locale = "en" }: { theme: "light" | "dark"; onToggleTheme: () => void; locale?: "en" | "ar" }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const prefix = locale === "ar" ? "/ar" : "";
  const arabicNav: Record<string, string> = { Home: "الرئيسية", Products: "المنتجات", Brands: "العلامات التجارية", FAQs: "الأسئلة الشائعة", About: "من نحن", Rental: "التأجير", Services: "الخدمات", Repair: "الإصلاح", Contact: "اتصل بنا" };
  const localizedNavItems = navItems.map((item) => ({ ...item, to: prefix + item.to, label: locale === "ar" ? arabicNav[item.label] : item.label }));
  const languageTarget = locale === "ar" ? (location.pathname.replace(/^\/ar(?=\/|$)/, "") || "/") : ("/ar" + (location.pathname === "/" ? "/" : location.pathname));

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Utility strip */}
      <div className="hidden border-b border-white/10 bg-coal md:block">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 font-mono text-[10px] uppercase tracking-[0.18em] text-mist sm:px-6">
          <span>Supply · Rental · Repair · Maintenance — {business.country}</span>
          <span className="flex items-center gap-5">
            <a href={telHref} className="flex items-center gap-1.5 transition-colors hover:text-safety">
              <IcPhone width={12} height={12} /> {business.phone}
            </a>
            {business.email && (
              <a href={mailHref} className="flex items-center gap-1.5 transition-colors hover:text-safety">
                <IcMail width={12} height={12} /> {business.email}
              </a>
            )}
          </span>
        </div>
      </div>

      {/* Main header */}
      <header
        className={`sticky top-0 z-40 border-b border-white/10 bg-coal/95 backdrop-blur transition-shadow ${
          scrolled ? "shadow-[0_10px_30px_rgba(0,0,0,0.45)]" : ""
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-6">
          <Link to={`${prefix}/`} className="group flex items-center gap-3" aria-label={`${business.name} — home`}>
            <LogoMark size={38} />
          </Link>

          <nav className="hidden items-center gap-4 xl:gap-5 lg:flex" aria-label="Primary">
            {localizedNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `navlink font-display text-[15px] uppercase tracking-[0.05em] transition-colors ${
                    isActive ? "active text-safety" : "text-mist hover:text-paper"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <a
              href={telHref}
              title={business.phone}
              aria-label={locale === "ar" ? "اتصل بالصفوة للتجارة على +968 9016 7345" : "Call Al Safwa Trading at +968 9016 7345"}
              className="inline-flex h-10 w-auto shrink-0 items-center gap-1 border border-white/20 px-1.5 text-paper transition-colors hover:border-safety hover:text-safety sm:px-3"
            >
              <IcPhone width={15} height={15} />
              <span className="whitespace-nowrap font-mono text-[9px] tracking-normal sm:text-[10px] md:hidden">{business.phone}</span>
            </a>
            <Link to={languageTarget} lang={locale === "ar" ? "en" : "ar"} aria-label={locale === "ar" ? "View English website" : "عرض الموقع باللغة العربية"} className="inline-flex h-10 items-center border border-white/20 px-1.5 font-mono text-[11px] font-semibold text-paper transition-colors hover:border-safety hover:text-safety sm:px-3">
              <span className="hidden sm:inline">{locale === "ar" ? "English" : "العربية"}</span>
              <span className="sm:hidden">{locale === "ar" ? "EN" : "AR"}</span>
            </Link>
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "dark"}
              className={`theme-toggle hidden h-10 items-center justify-center gap-2 border px-2.5 font-mono text-[10px] uppercase tracking-[0.12em] sm:inline-flex sm:px-3 ${theme === "dark" ? "theme-toggle-dark" : "theme-toggle-light"}`}
            >
              <span key={theme} className="theme-toggle-icon" aria-hidden="true">
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </span>
              <span className="theme-toggle-label hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
              <span className="theme-toggle-indicator hidden sm:block" aria-hidden="true" />
            </button>
            <CTAButton to="/request-quote/" variant="safety" className="hidden h-10 px-4 text-[15px] md:inline-flex">
              Request Quote
            </CTAButton>
            <button
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 place-items-center border border-white/15 text-paper transition-colors hover:border-safety hover:text-safety lg:hidden"
              aria-label="Open menu"
            >
              <IcMenu width={22} height={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-50 flex flex-col bg-coal grid-dark transition-all duration-300 lg:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4 sm:px-6">
          <span className="flex items-center gap-3">
            <LogoMark size={30} />
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "dark"}
              className={`grid h-10 w-10 place-items-center border border-white/15 text-paper hover:border-safety hover:text-safety ${theme === "dark" ? "theme-toggle-dark" : "theme-toggle-light"}`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              onClick={() => setOpen(false)}
              className="grid h-10 w-10 place-items-center border border-white/15 text-paper hover:border-safety hover:text-safety"
              aria-label="Close menu"
            >
              <IcX width={22} height={22} />
            </button>
          </div>
        </div>
        <nav className="flex flex-1 flex-col justify-center gap-1 overflow-y-auto px-6 py-8" aria-label="Mobile">
          {localizedNavItems.map((item, i) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }}
              className={({ isActive }) =>
                `group flex items-baseline gap-4 border-b border-white/8 py-3 transition-all duration-500 ${
                  open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
                } ${isActive ? "text-safety" : "text-paper hover:text-safety"}`
              }
            >
              <span className="font-mono text-[11px] text-smoke">0{i + 1}</span>
              <span className="font-display text-4xl font-semibold uppercase tracking-[0.02em]">{item.label}</span>
              <IcArrowUpRight width={20} height={20} className="ml-auto text-smoke transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-safety" />
            </NavLink>
          ))}
        </nav>
        <div className="flex gap-3 border-t border-white/10 p-4 sm:px-6">
          <Link to={languageTarget} lang={locale === "ar" ? "en" : "ar"} className="inline-flex items-center justify-center border border-white/20 px-4 py-2 font-mono text-xs text-paper hover:border-safety hover:text-safety">{locale === "ar" ? "English" : "العربية"}</Link>
          <CTAButton href={waHref(waGeneralMessage())} variant="wa" className="flex-1">
            <IcWhatsApp /> WhatsApp
          </CTAButton>
          <CTAButton href={telHref} variant="outlineLight" className="flex-1">
            <IcPhone /> {locale === "ar" ? "اتصل بنا" : "Call Us"}
          </CTAButton>
        </div>
      </div>
    </>
  );
}

function Footer({ locale = "en" }: { locale?: "en" | "ar" }) {
  const prefix = locale === "ar" ? "/ar" : "";
  const arabic = locale === "ar";
  return (
    <footer className="bg-coal text-mist">
      <HazardBar className="h-2.5" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to={`${prefix}/`} className="flex items-center gap-3">
            <LogoMark size={38} />
            <span className="flex flex-col leading-none">
              <span className="font-display text-2xl font-semibold tracking-[0.06em] text-paper">AL SAFWA</span>
              <span className="mt-1 font-mono text-[9px] tracking-[0.32em]">TRADING — OMAN</span>
            </span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-mist/85">{arabic ? "توريد الأدوات والمعدات الصناعية وخيارات التأجير والإصلاح والصيانة للمقاولين والورش والمنشآت في سلطنة عُمان." : business.descriptor}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CTAButton href={waHref(waGeneralMessage())} variant="wa" className="h-10 px-4 text-[15px]">
              <IcWhatsApp /> WhatsApp
            </CTAButton>
            <CTAButton href={telHref} variant="outlineLight" className="h-10 px-4 text-[15px]">
              <IcPhone /> Call
            </CTAButton>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4">
            <Link to={`${prefix}/about/`} className="font-mono text-[11px] uppercase tracking-[0.14em] text-caution transition-colors hover:text-paper">
              {arabic ? "من نحن" : "About Al Safwa"} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <FooterCol title={arabic ? "الأقسام" : "Divisions"}>
          {categories.map((c) => (
            <FooterLink key={c.slug} to={prefix + (c.slug === "rental-equipment" ? "/rental/" : `/categories/${c.slug}/`)}>
              {c.name}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title={arabic ? "العلامات التجارية" : "Brands"}>
          {brands.slice(0, 8).map((b) => (
            <FooterLink key={b.slug} to={`${prefix}/brands/${b.slug}/`}>
              {b.name}
            </FooterLink>
          ))}
          <FooterLink to={`${prefix}/brands/`}>{arabic ? "جميع العلامات التجارية ←" : "All brands →"}</FooterLink>
        </FooterCol>

        <FooterCol title={arabic ? "الخدمات" : "Services"}>
          {services.map((s) => (
            <FooterLink key={s.slug} to={`${prefix}/services/${s.slug}/`}>
              {s.name}
            </FooterLink>
          ))}
          <FooterLink to={`${prefix}/industrial-tools-nizwa/`}>{arabic ? "الأدوات الصناعية في نزوى" : "Industrial tools in Nizwa"}</FooterLink>
          <FooterLink to={`${prefix}/catalogue-qr/`}>{arabic ? "رمز QR للكتالوج" : "Catalogue QR code"}</FooterLink>
          <FooterLink to={`${prefix}/faq/`}>{arabic ? "الأسئلة الشائعة" : "FAQs"}</FooterLink>
          <FooterLink to={`${prefix}/return-policy/`}>{arabic ? "سياسة الإرجاع والاسترداد" : "Returns & Refunds Policy"}</FooterLink>
          {!arabic && <>
            <FooterLink to="/compliance/">Vendor onboarding</FooterLink>
            <FooterLink to="/sectors/mep-contractors/">MEP & construction supply</FooterLink>
            <FooterLink to="/sectors/oil-gas/">Oil & gas supply</FooterLink>
            <FooterLink to="/locations/duqm/">Duqm project supply</FooterLink>
            <FooterLink to="/locations/sohar/">Sohar industrial supply</FooterLink>
            <FooterLink to="/locations/muscat/">Muscat, Ghala & Rusayl</FooterLink>
          </>}
        </FooterCol>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[12px] text-mist/70 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} <span className="text-paper">{business.name}</span> — {business.country}. {arabic ? "جميع الحقوق محفوظة." : "All rights reserved."}
          </p>
          <p>{arabic ? "العلامات التجارية ملك لأصحابها." : "Product brands & trademarks belong to their respective owners."}</p>
          <p>{arabic ? "يرجى تأكيد المواصفات والتفاصيل قبل الطلب." : "Specifications compiled from public sources — verify before ordering."}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-paper">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-sm text-mist/85 transition-colors hover:text-safety">
        {children}
      </Link>
    </li>
  );
}

function FloatingWhatsApp() {
  return (
    <div className="fixed bottom-5 right-5 z-40">
      <a
        href={waHref(waGeneralMessage())}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with ${business.name} on WhatsApp`}
        className="group relative block"
      >
        <span className="wa-ping relative block">
          <span className="relative grid h-14 w-14 place-items-center rounded-full bg-wa text-white shadow-[0_10px_28px_rgba(0,0,0,0.4)] transition-all duration-200 group-hover:scale-105 group-hover:bg-wa-deep">
            <IcWhatsApp width={26} height={26} />
          </span>
        </span>
        <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap bg-ink px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-paper opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
          Chat on WhatsApp
        </span>
      </a>
    </div>
  );
}

export default function Layout({ children, locale = "en" }: { children: ReactNode; locale?: "en" | "ar" }) {
  const navigate = useNavigate();
  useEffect(() => {
    const normalizeInternalAnchors = () => {
      document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach((anchor) => {
        const raw = anchor.getAttribute("href");
        if (!raw || raw.startsWith("//")) return;
        const url = new URL(raw, window.location.origin);
        if (url.origin !== window.location.origin || url.pathname === "/" ||
            url.pathname.startsWith("/admin/") || url.pathname === "/403") return;
        if (!url.pathname.endsWith("/")) {
          url.pathname += "/";
          anchor.setAttribute("href", url.pathname + url.search + url.hash);
        }
      });
    };
    normalizeInternalAnchors();
    const observer = new MutationObserver(normalizeInternalAnchors);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Static route snapshots remain visible until this route's data has rendered.
    // Product detail pages retain their own async reveal control.
    const root = document.documentElement;
    const oldLang = root.lang;
    const oldDir = root.dir;
    root.lang = locale === "ar" ? "ar-OM" : "en-OM";
    root.dir = locale === "ar" ? "rtl" : "ltr";
    return () => { root.lang = oldLang || "en-OM"; root.dir = oldDir || "ltr"; };
  }, [locale]);
  // Always start each fresh page load in light mode. Visitors can still
  // switch to dark mode for the current visit using the header toggle.
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  const handleLocalizedNavigation = (event: React.MouseEvent<HTMLDivElement>) => {
    if (locale !== "ar" || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
    const url = new URL(anchor.href, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith("/ar/") || url.pathname === "/ar") return;
    if (!url.pathname.startsWith("/")) return;
    event.preventDefault();
    navigate(`/ar${url.pathname}${url.search}${url.hash}`);
  };

  return (
    <div onClick={handleLocalizedNavigation} className={`public-site flex min-h-screen flex-col ${locale === "ar" ? "arabic-page" : ""} ${theme === "dark" ? "theme-dark" : ""}`} dir={locale === "ar" ? "rtl" : "ltr"}>
      <Header theme={theme} onToggleTheme={toggleTheme} locale={locale} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} />
      <FloatingWhatsApp />
    </div>
  );
}

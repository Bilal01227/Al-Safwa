import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, Link, useNavigate } from "react-router-dom";
import Layout from "./components/Layout";
import { business } from "./lib/business";
import { revealStaticProductPrerender } from "./lib/seo";
import { CTAButton } from "./components/kit";
import { trackEvent, trackPageView } from "./lib/analytics";

const Home = lazy(() => import("./pages/Home"));
const ArabicHome = lazy(() => import("./pages/ArabicHome"));
const ArabicPages = lazy(() => import("./pages/ArabicPages"));
const ProductsPage = lazy(() => import("./pages/Products").then((m) => ({ default: m.ProductsPage })));
const ProductDetailPage = lazy(() => import("./pages/Products").then((m) => ({ default: m.ProductDetailPage })));
const BrandsPage = lazy(() => import("./pages/Brands").then((m) => ({ default: m.BrandsPage })));
const BrandDetailPage = lazy(() => import("./pages/Brands").then((m) => ({ default: m.BrandDetailPage })));
const RentalPage = lazy(() => import("./pages/Rental"));
const ServicesPage = lazy(() => import("./pages/Services").then((m) => ({ default: m.ServicesPage })));
const ServiceDetailPage = lazy(() => import("./pages/Services").then((m) => ({ default: m.ServiceDetailPage })));
const RequestQuotePage = lazy(() => import("./pages/Forms").then((m) => ({ default: m.RequestQuotePage })));
const RepairPage = lazy(() => import("./pages/Forms").then((m) => ({ default: m.RepairPage })));
const AboutPage = lazy(() => import("./pages/About"));
const ContactPage = lazy(() => import("./pages/Contact"));
const FAQPage = lazy(() => import("./pages/FAQ"));
const ReturnPolicyPage = lazy(() => import("./pages/ReturnPolicy"));
const CatalogueQRPage = lazy(() => import("./pages/CatalogueQR"));
const CategoryDetailPage = lazy(() => import("./pages/CategoryDetail"));
const LocalLandingPage = lazy(() => import("./pages/LocalLandingPage"));
const B2BLandingPage = lazy(() => import("./pages/B2BLanding"));
const Admin = lazy(() => import("./pages/Admin"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [pathname]);
  return null;
}

/**
 * Keep links emitted by hydrated React components aligned with the site's
 * trailing-slash canonical URLs. The build-time HTML normalizer cannot prevent
 * React from re-rendering a Link with a slashless href after hydration.
 */
function CanonicalInternalLinks() {
  useEffect(() => {
    const normalizeAnchor = (anchor: HTMLAnchorElement) => {
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") ||
          (!href.startsWith("/") && !/^https?:\/\//i.test(href))) return;

      let target: URL;
      try {
        target = new URL(href, window.location.origin);
      } catch {
        return;
      }
      if (target.origin !== window.location.origin) return;

      const pathname = target.pathname || "/";
      if (pathname === "/" || pathname === "/403" ||
          /^\/(?:admin|api)(?:\/|$)/i.test(pathname) ||
          /\.[^/]+$/.test(pathname)) return;

      if (!pathname.endsWith("/")) {
        target.pathname = pathname + "/";
        const normalized = target.pathname + target.search + target.hash;
        const absolute = /^https?:\/\//i.test(href);
        const protocolRelative = href.startsWith("//");
        anchor.setAttribute(
          "href",
          absolute ? target.toString() : protocolRelative ? "//" + target.host + normalized : normalized
        );
      }

      if (/^\/(?:ar\/)?request-quote\/?$/i.test(target.pathname)) {
        const rel = (anchor.getAttribute("rel") || "").split(/\s+/).filter(Boolean);
        if (!rel.includes("nofollow")) anchor.setAttribute("rel", [...rel, "nofollow"].join(" "));
      }
    };

    const visit = (node: Node) => {
      if (node instanceof HTMLAnchorElement) normalizeAnchor(node);
      if (node instanceof Element) {
        node.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(normalizeAnchor);
      }
    };

    visit(document.body);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes" && record.target instanceof HTMLAnchorElement) {
          normalizeAnchor(record.target);
        }
        record.addedNodes.forEach(visit);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["href"],
    });

    return () => observer.disconnect();
  }, []);
  return null;
}

function CanonicalTrailingSlash() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const pathname = location.pathname || "/";
    const exempt = pathname === "/" || pathname.startsWith("/admin") || pathname === "/403";
    if (!exempt && !pathname.endsWith("/")) {
      navigate({ pathname: pathname + "/", search: location.search, hash: location.hash }, { replace: true });
    }
  }, [location.pathname, location.search, location.hash, navigate]);
  return null;
}

function ReleaseStaticSnapshotForRegularRoutes() {
  const location = useLocation();
  useEffect(() => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const dataDetail =
      /^\/(ar\/)?products\/[^/]+$/.test(path) ||
      /^\/(ar\/)?brands\/[^/]+$/.test(path) ||
      /^\/(ar\/)?categories\/[^/]+$/.test(path);
    if (!dataDetail) revealStaticProductPrerender();
  }, [location.pathname]);
  return null;
}
function RouteAnalytics() {
  const location = useLocation();
  useEffect(() => { trackPageView(location.pathname + location.search); }, [location.pathname, location.search]);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      const href = anchor?.getAttribute("href") || "";
      if (href.startsWith("tel:")) trackEvent("phone_click", { link_url: href });
      else if (href.includes("wa.me/")) trackEvent("whatsapp_click", { link_url: href.split("?")[0] });
      else if (href.startsWith("mailto:")) trackEvent("email_click");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

function useErrorMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex,nofollow";
    document.querySelector('link[rel="canonical"]')?.remove();
    document.querySelector('meta[property="og:url"]')?.remove();
    let descriptionMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!descriptionMeta) {
      descriptionMeta = document.createElement("meta");
      descriptionMeta.name = "description";
      document.head.appendChild(descriptionMeta);
    }
    descriptionMeta.content = description;
  }, [title, description]);
}

function NotFound() {
  useErrorMeta("Page Not Found — Al Safwa Trading", "The requested page could not be found. Browse Al Safwa Trading's products, brands and services in Oman.");
  return <div className="grid-light bg-paper px-4 py-28 text-center">
    <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-safety">Error · Route not found</p>
    <h1 className="mt-4 font-display text-7xl font-semibold uppercase leading-none md:text-9xl">404</h1>
    <p className="mx-auto mt-5 max-w-md text-smoke">This page is not in the {business.name} site map. The catalogue, rental fleet and services are one click away.</p>
    <div className="mt-8 flex justify-center gap-3"><CTAButton to="/" variant="dark">Back to home</CTAButton><CTAButton to="/products/" variant="safety">Browse products</CTAButton></div>
    <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.16em] text-smoke">Lost? <Link to="/contact/" className="text-safety underline-offset-4 hover:underline">Contact us</Link></p>
  </div>;
}

function Forbidden() {
  useErrorMeta("Access Restricted — Al Safwa Trading", "You do not have permission to access this resource. Contact Al Safwa Trading if you believe this is an error.");
  return <div className="grid-light bg-paper px-4 py-28 text-center">
    <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-safety">Access control · Restricted</p>
    <h1 className="mt-4 font-display text-7xl font-semibold uppercase leading-none md:text-9xl">403</h1>
    <p className="mx-auto mt-5 max-w-md text-smoke">You do not have permission to access this resource. If you need access, contact the Al Safwa Trading team.</p>
    <div className="mt-8 flex justify-center gap-3"><CTAButton to="/" variant="dark">Back to home</CTAButton><CTAButton to="/contact/" variant="safety">Contact us</CTAButton></div>
  </div>;
}

export default function App() {
  return <BrowserRouter>
    <CanonicalInternalLinks />
    <CanonicalTrailingSlash />
    <ReleaseStaticSnapshotForRegularRoutes />
    <RouteAnalytics />
    <ScrollToTop />
    <Suspense fallback={null}>
      <Routes>
        <Route path="/admin/*" element={<Admin />} />
        <Route path="/" element={<Layout><Home /></Layout>} />
        <Route path="/ar" element={<ArabicHome />} />
        <Route path="/ar/" element={<ArabicHome />} />
        <Route path="/ar/catalogue-qr" element={<Layout locale="ar"><CatalogueQRPage locale="ar" /></Layout>} />
        <Route path="/ar/industrial-tools-nizwa" element={<Layout locale="ar"><LocalLandingPage locale="ar" /></Layout>} />
        <Route path="/ar/*" element={<Layout locale="ar"><ArabicPages /></Layout>} />
        <Route path="/products" element={<Layout><ProductsPage /></Layout>} />
        <Route path="/categories/:slug" element={<Layout><CategoryDetailPage /></Layout>} />
        <Route path="/products/:slug" element={<Layout><ProductDetailPage /></Layout>} />
        <Route path="/brands" element={<Layout><BrandsPage /></Layout>} />
        <Route path="/brands/:brand" element={<Layout><BrandDetailPage /></Layout>} />
        <Route path="/rental" element={<Layout><RentalPage /></Layout>} />
        <Route path="/services" element={<Layout><ServicesPage /></Layout>} />
        <Route path="/services/:slug" element={<Layout><ServiceDetailPage /></Layout>} />
        <Route path="/repair" element={<Layout><RepairPage /></Layout>} />
        <Route path="/request-quote" element={<Layout><RequestQuotePage /></Layout>} />
        <Route path="/about" element={<Layout><AboutPage /></Layout>} />
        <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
        <Route path="/faq" element={<Layout><FAQPage /></Layout>} />
        <Route path="/return-policy" element={<Layout><ReturnPolicyPage /></Layout>} />
        <Route path="/catalogue-qr" element={<Layout><CatalogueQRPage /></Layout>} />
        <Route path="/industrial-tools-nizwa" element={<Layout><LocalLandingPage /></Layout>} />
        <Route path="/compliance" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/sectors/oil-gas" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/sectors/mep-contractors" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/locations/duqm" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/locations/sohar" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/locations/muscat" element={<Layout><B2BLandingPage /></Layout>} />
        <Route path="/403" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </BrowserRouter>;
}

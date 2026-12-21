// Route-specific SEO metadata is generated in dist by scripts/prepare-pages.mjs.
// The Worker must never rewrite titles, descriptions, canonicals, hreflang, or robots
// metadata for HTML pages. Only sitemap XML responses receive X-Robots-Tag: noindex.
const SITEMAP_XML_PATHS = new Set([
  "/sitemap.xml",
  "/sitemap-products-en.xml",
  "/sitemap-products-ar.xml",
  "/sitemap-pages.xml",
]);

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const pathname = new URL(request.url).pathname;

    if (!SITEMAP_XML_PATHS.has(pathname)) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

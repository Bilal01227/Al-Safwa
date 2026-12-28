// Route-specific SEO metadata is generated in dist by scripts/prepare-pages.mjs.
// The Worker preserves page metadata and only handles canonical path redirects plus
// the noindex header for sitemap XML responses.
const SITEMAP_XML_PATHS = new Set([
  "/sitemap.xml",
  "/sitemap-products-en.xml",
  "/sitemap-products-ar.xml",
  "/sitemap-pages.xml",
]);

/**
 * Return a permanent redirect for non-canonical public route paths.
 * GET/HEAD only: form submissions and other methods are never redirected.
 * Query strings are preserved (for example catalogue filters and quote intents).
 */
export function canonicalPathRedirect(request) {
  if (!["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (
    pathname === "/" ||
    pathname === "/403" ||
    /^\/(?:admin|api)(?:\/|$)/i.test(pathname) ||
    /(?:^|\/)\.[^/]+$/.test(pathname) ||
    /\.[^/]+$/.test(pathname)
  ) return null;

  const normalized = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const canonicalPath = normalized === "/brands/ongco" ? "/brands/ingco/" : normalized + "/";
  if (pathname === canonicalPath) return null;

  url.pathname = canonicalPath;
  return Response.redirect(url.toString(), 301);
}

export default {
  async fetch(request, env) {
    const redirect = canonicalPathRedirect(request);
    if (redirect) return redirect;

    const response = await env.ASSETS.fetch(request);
    const pathname = new URL(request.url).pathname;

    if (!SITEMAP_XML_PATHS.has(pathname)) return response;

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, follow");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

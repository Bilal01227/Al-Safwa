/** Route-aware technical SEO for the SPA. */
import { useEffect } from "react";
import { business } from "./business";
interface PageMeta { title:string; description:string; path:string; image?:string; type?:"website"|"article"|"product"; keywords?:string[]; jsonLd?:Record<string,unknown>|Record<string,unknown>[]; indexable?:boolean; enabled?:boolean; }
const SITE_ORIGIN = "https://alsafwaoman.com";

/**
 * Reveal the client-rendered product page after its live catalogue lookup settles.
 * The build-time product HTML lives outside #root so React createRoot cannot erase
 * it before Google or a visitor has received meaningful product content.
 */
export function revealStaticProductPrerender(): void {
  const prerender = document.getElementById("static-product-prerender");
  if (!prerender) return;
  prerender.remove();
  document.documentElement.classList.remove("static-product-prerender-active");
}
const normalizePath = (value: string): string => {
  const clean = (value || "/").split(/[?#]/, 1)[0] || "/";
  const rooted = clean.startsWith("/") ? clean : "/" + clean;
  return rooted === "/" ? "/" : rooted.toLowerCase().replace(/\/+$/, "") + "/";
};
const upsertMeta=(selector:string,attrs:Record<string,string>,content:string)=>{let node=document.querySelector<HTMLMetaElement>(selector);if(!node){node=document.createElement("meta");Object.entries(attrs).forEach(([key,value])=>node!.setAttribute(key,value));document.head.appendChild(node);}node.content=content;};
export function usePageMeta({title,description,path,image,type="website",keywords,jsonLd,indexable=true,enabled=true}:PageMeta):void{
const queryString = window.location.search;
useEffect(()=>{
if (!enabled) return;
const canonicalPath = normalizePath(path);
const hasQueryString = queryString.length > 0;
const staticIndexability = document.querySelector<HTMLMetaElement>('meta[name="al-safwa-indexability"]');
const staticIndexabilityRoute = staticIndexability?.getAttribute("data-route") || "";
const existingCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
const staticCanonicalHref = staticIndexabilityRoute === canonicalPath ? existingCanonical?.getAttribute("href") || "" : "";
const canonicalUrl = staticCanonicalHref.startsWith(SITE_ORIGIN + "/")
  ? staticCanonicalHref
  : SITE_ORIGIN + canonicalPath;
const canonicalPathForLinks = new URL(canonicalUrl).pathname;
const staticallyNoindexed = staticIndexabilityRoute === canonicalPath && staticIndexability?.content === "noindex";
const effectiveIndexable = indexable && !hasQueryString && !staticallyNoindexed;
const isArabic=canonicalPathForLinks==="/ar/"||canonicalPathForLinks.startsWith("/ar/");
const englishPath=isArabic?(canonicalPathForLinks.replace(/^\/ar(?=\/|$)/,"")||"/"):canonicalPathForLinks;
const arabicPath=isArabic?canonicalPathForLinks:(canonicalPathForLinks==="/" ? "/ar/" : "/ar"+canonicalPathForLinks);
const localizedUrl=(value:string)=>SITE_ORIGIN+normalizePath(value);
document.title=title;
upsertMeta('meta[name="description"]',{name:"description"},description);
upsertMeta('meta[name="robots"]',{name:"robots"},effectiveIndexable?"index, follow":"noindex, follow");
upsertMeta('meta[property="og:title"]',{property:"og:title"},title);
upsertMeta('meta[property="og:description"]',{property:"og:description"},description);
upsertMeta('meta[property="og:type"]',{property:"og:type"},type==="product"?"product":type);
upsertMeta('meta[property="og:url"]',{property:"og:url"},canonicalUrl);
upsertMeta('meta[property="og:site_name"]',{property:"og:site_name"},business.name);
upsertMeta('meta[property="og:locale"]',{property:"og:locale"},isArabic?"ar_OM":"en_OM");
const staticallyGeneratedAlternates = staticIndexabilityRoute === canonicalPath &&
  Boolean(document.querySelector('link[rel="alternate"][hreflang="x-default"]'));
if (!staticallyGeneratedAlternates) {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(node=>node.remove());
  if(effectiveIndexable){[{lang:"en",href:localizedUrl(englishPath)},{lang:"ar",href:localizedUrl(arabicPath)},{lang:"x-default",href:localizedUrl(englishPath)}].forEach(({lang,href})=>{const link=document.createElement("link");link.rel="alternate";link.hreflang=lang;link.href=href;document.head.appendChild(link);});}
}
if(image)upsertMeta('meta[property="og:image"]',{property:"og:image"},image);
upsertMeta('meta[name="twitter:card"]',{name:"twitter:card"},"summary_large_image");
upsertMeta('meta[name="twitter:title"]',{name:"twitter:title"},title);
upsertMeta('meta[name="twitter:description"]',{name:"twitter:description"},description);
if(image)upsertMeta('meta[name="twitter:image"]',{name:"twitter:image"},image);
if(keywords?.length)upsertMeta('meta[name="keywords"]',{name:"keywords"},keywords.join(", "));
let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.appendChild(canonical);}
document.querySelectorAll('link[rel="canonical"]').forEach(node=>{if(node!==canonical)node.remove();});
canonical.href=canonicalUrl;
const oldLd=document.getElementById("route-jsonld");oldLd?.remove();
if(jsonLd){const script=document.createElement("script");script.id="route-jsonld";script.type="application/ld+json";script.textContent=JSON.stringify(jsonLd);document.head.appendChild(script);}
},[title,description,path,image,type,keywords,jsonLd,indexable,enabled,queryString]);}
export const siteTitle = (page?: string): string => {
  const label = (page || "Power Tools in Nizwa").replace(/\s+/g, " ").trim();
  const suffix = /[\u0600-\u06FF]/.test(label) ? " | الصفوة" : ` | ${business.name}`;
  const budget = Math.max(1, 60 - suffix.length);
  if (label.length <= budget) return label + suffix;
  const shortened = label.slice(0, budget).replace(/\s+\S*$/, "").trim();
  return (shortened || label.slice(0, budget).trim()) + suffix;
};

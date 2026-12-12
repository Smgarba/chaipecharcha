import { useEffect } from "react";
import { useLocation } from "react-router-dom";
function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}
function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}
let gaInitializedForId = "";
function SeoHead({
  title,
  description,
  keywords,
  canonicalPath,
  noIndex = false,
  ogType = "website",
  schema
}) {
  const location = useLocation();
  useEffect(() => {
    const origin = window.location.origin;
    const path = canonicalPath || location.pathname || "/";
    const canonicalUrl = `${origin}${path.startsWith("/") ? path : `/${path}`}`;
    document.title = title;
    upsertMeta("name", "description", description);
    if (keywords) {
      upsertMeta("name", "keywords", keywords);
    }
    upsertMeta(
      "name",
      "robots",
      noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
    );
    upsertCanonical(canonicalUrl);
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:site_name", "Chai Pe Charcha \u2014 Powered by ITN");
    upsertMeta("property", "og:locale", "en_IN");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:url", canonicalUrl);
    const existingScript = document.getElementById("itn-route-jsonld");
    if (schema) {
      const script = existingScript || document.createElement("script");
      script.id = "itn-route-jsonld";
      script.setAttribute("type", "application/ld+json");
      script.textContent = JSON.stringify(schema);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
    const gaId = String(import.meta.env.VITE_GA_MEASUREMENT_ID || "").trim();
    if (/^G-[A-Z0-9]+$/i.test(gaId)) {
      if (gaInitializedForId !== gaId) {
        gaInitializedForId = gaId;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function gtag(...args) {
          window.dataLayer?.push(args);
        };
        window.gtag("js", /* @__PURE__ */ new Date());
        window.gtag("config", gaId, { send_page_view: false });
        if (!document.getElementById("itn-ga4-script")) {
          const gaScript = document.createElement("script");
          gaScript.id = "itn-ga4-script";
          gaScript.async = true;
          gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
          document.head.appendChild(gaScript);
        }
      }
      if (!noIndex && window.gtag) {
        window.gtag("event", "page_view", {
          page_title: title,
          page_location: canonicalUrl,
          page_path: location.pathname + location.search
        });
      }
    }
  }, [title, description, keywords, canonicalPath, noIndex, ogType, schema, location.pathname, location.search]);
  return null;
}
export {
  SeoHead
};

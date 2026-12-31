import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const DEFAULT_SEO = {
  title: "Chuskify – Late-Night Kulhad Chai & Hub Indore",
  description:
    "Order steaming late-night kulhad chai, bun maska, and Indori poha across Indore (10 PM–4 AM), or collaborate on ideas at Charcha Hub.",
  keywords:
    "chuskify, late night chai indore, kulhad chai delivery, vijay nagar chai, bhawarkuan midnight chai, sarafa poha, charcha hub",
  robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
};

const ROUTE_SEO = {
  "/": DEFAULT_SEO,
  "/menu": {
    title: "Midnight Chai & Snacks Menu (100ml–500ml) | Chuskify",
    description:
      "Browse Chuskify's full late-night Indore menu: kulhad chai in 100ml, 250ml & 500ml flasks, sandwiches, and snacks delivered hot 10 PM–4 AM.",
    robots: DEFAULT_SEO.robots
  },
  "/community": {
    title: "Charcha Hub – Stories, Ideas & Projects | Chuskify",
    description:
      "Share tapri stories, pitch 300-character startup ideas, and team up on open-loop projects with Indore builders at Charcha Hub.",
    robots: DEFAULT_SEO.robots
  },
  "/orders": {
    title: "My Orders, Live Tracking & Invoices | Chuskify",
    description:
      "Track your live late-night chai order, call your assigned delivery partner, check Chai Club 50 rewards, and download GST invoices.",
    robots: "noindex, nofollow"
  },
  "/indore/vijay-nagar": {
    title: "Late-Night Chai Delivery Vijay Nagar | Chuskify",
    description:
      "Fast late-night kulhad chai, bun maska, and snacks delivered across Vijay Nagar & Scheme 54, Indore from 10 PM to 4 AM.",
    robots: DEFAULT_SEO.robots
  },
  "/indore/bhawarkuan": {
    title: "Late-Night Chai Delivery Bhawarkuan | Chuskify",
    description:
      "Midnight kulhad chai, study snacks, and hostel delivery in Bhawarkuan, Indore from 10 PM to 4 AM. Order hot tea online now.",
    robots: DEFAULT_SEO.robots
  },
  "/indore/sarafa": {
    title: "Late-Night Chai & Poha Sarafa Indore | Chuskify",
    description:
      "Order steaming kulhad chai, Indori poha, and tapri snacks near Sarafa & Old Palasia late at night (10 PM–4 AM).",
    robots: DEFAULT_SEO.robots
  },
  "/terms": {
    title: "Terms & Conditions | Chuskify",
    description:
      "Official Terms & Conditions for Chuskify accounts, 6-digit Email OTP verification, Indore delivery, Wallet Coins, and Charcha Hub.",
    robots: DEFAULT_SEO.robots
  },
  "/refund-policy": {
    title: "Refund & Cancellation Policy | Chuskify",
    description:
      "Read Chuskify's transparent policy on UPI refunds, COD order cancellations, Email OTP coins, and customer protection.",
    robots: DEFAULT_SEO.robots
  },
  "/registrations": {
    title: "Business Registrations & Udyam License | Chuskify",
    description:
      "Verify Chuskify official Udyam MSME registration, food safety licenses, and legal credentials.",
    robots: DEFAULT_SEO.robots
  },
  "/influencer-partnership": {
    title: "Influencer Partnership Program (IPP) | Chuskify",
    description:
      "Become a Chuskify creator partner in Indore. Earn up to 5% commission on eligible delivered orders with Weekly/Monthly payouts.",
    robots: DEFAULT_SEO.robots
  },
  "/ipptermsandcondition": {
    title: "IPP Terms & Conditions (23 Sections) | Chuskify",
    description:
      "Official 23-section Chuskify Influencer Partnership Program agreement covering commissions, 90-day target, payouts, and compliance.",
    robots: DEFAULT_SEO.robots
  },
  "/ipp/apply": {
    title: "Apply for Influencer Partnership | Chuskify",
    description: "Submit your creator application to join the Chuskify Influencer Partnership Program.",
    robots: DEFAULT_SEO.robots
  },
  "/ipp/login": {
    title: "Partner Dashboard Login | Chuskify",
    description: "Sign in to your Chuskify Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/dashboard": {
    title: "Influencer Partner Dashboard | Chuskify",
    description: "Track referral clicks, orders, commissions, payouts, QR codes, and marketing kit assets.",
    robots: "noindex, nofollow"
  },
  "/ipp/orders": {
    title: "Partner Orders | Chuskify",
    description: "Track referred orders in your Chuskify Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/earnings": {
    title: "Partner Earnings | Chuskify",
    description: "Track referral commissions in your Chuskify Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/payouts": {
    title: "Partner Payouts | Chuskify",
    description: "View commission payouts in your Chuskify Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/marketing-kit": {
    title: "Partner Marketing Kit | Chuskify",
    description: "Access referral banners and QR assets in your Chuskify Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/profile": {
    title: "Partner Profile | Chuskify",
    description: "Manage your Chuskify Influencer Partner profile settings.",
    robots: "noindex, nofollow"
  },
  "/delivery-partner": {
    title: "Delivery Partner Portal | Chuskify",
    description: "Manage live late-night chai deliveries, pickup statuses, and rider payouts.",
    robots: "noindex, nofollow"
  },
  "/admin": {
    title: "Admin Dashboard | Chuskify",
    description: "Internal operations console for Chuskify.",
    robots: "noindex, nofollow"
  },
  "/admin/login": {
    title: "Admin Sign In | Chuskify",
    description: "Internal admin sign in for Chuskify.",
    robots: "noindex, nofollow"
  }
};

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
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

function upsertRouteJsonLd(schema) {
  const id = "chuskify-route-jsonld";
  const existing = document.getElementById(id);
  if (!schema || typeof schema !== "object") {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement("script");
  script.id = id;
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(schema);
  if (!existing) document.head.appendChild(script);
}

function resolveCanonicalOrigin() {
  const host = window.location.hostname.toLowerCase();
  if (host === "chuskify.live" || host === "www.chuskify.live") {
    return "https://www.chuskify.live";
  }
  return window.location.origin;
}

function SeoHead({ title, description, keywords, canonicalPath, noIndex, schema } = {}) {
  const { pathname } = useLocation();
  const schemaJson = schema ? JSON.stringify(schema) : "";

  useEffect(() => {
    const cleanPath = (canonicalPath || (pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/"));
    const routeMeta = ROUTE_SEO[cleanPath] || DEFAULT_SEO;
    const finalTitle = title || routeMeta.title;
    const finalDescription = description || routeMeta.description;
    const finalKeywords = keywords || routeMeta.keywords || DEFAULT_SEO.keywords;
    const finalRobots = noIndex ? "noindex, nofollow" : routeMeta.robots;
    const canonicalOrigin = resolveCanonicalOrigin();
    const canonicalUrl = `${canonicalOrigin}${cleanPath}`;
    const ogImage = `${canonicalOrigin}/assets/chuskify/chuskify-og-badge.png`;

    document.title = finalTitle;
    upsertMeta("name", "description", finalDescription);
    upsertMeta("name", "keywords", finalKeywords);
    upsertMeta("name", "robots", finalRobots);
    upsertMeta("property", "og:title", finalTitle);
    upsertMeta("property", "og:description", finalDescription);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("name", "twitter:title", finalTitle);
    upsertMeta("name", "twitter:description", finalDescription);
    upsertMeta("name", "twitter:image", ogImage);
    upsertCanonical(canonicalUrl);
    upsertRouteJsonLd(schemaJson ? JSON.parse(schemaJson) : null);
  }, [pathname, title, description, keywords, canonicalPath, noIndex, schemaJson]);

  return null;
}

export { SeoHead };

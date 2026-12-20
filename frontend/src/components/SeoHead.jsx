import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const DEFAULT_SEO = {
  title: "Chai Pe Charcha Indore – Late-Night Kulhad Chai & Hub",
  description:
    "Order steaming late-night kulhad chai, bun maska, and Indori poha (10 PM–4 AM) in Indore, or collaborate on ideas at Charcha Hub.",
  robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
};

const ROUTE_SEO = {
  "/": DEFAULT_SEO,
  "/menu": {
    title: "Late-Night Chai Menu Indore | Chai Pe Charcha",
    description:
      "Browse kulhad masala chai, adrak chai, bun maska, maggi, and Indori poha combos delivered hot from 10 PM to 4 AM across Indore.",
    robots: DEFAULT_SEO.robots
  },
  "/community": {
    title: "Charcha Hub – Stories, Ideas & Projects | Chai Pe Charcha",
    description:
      "Share tapri stories, pitch 300-character startup ideas, and team up on open-loop projects with Indore builders at Charcha Hub.",
    robots: DEFAULT_SEO.robots
  },
  "/orders": {
    title: "My Orders, Live Tracking & Invoices | Chai Pe Charcha",
    description:
      "Track your live late-night chai order, call your assigned delivery partner, check Chai Club 50 rewards, and download GST invoices.",
    robots: DEFAULT_SEO.robots
  },
  "/indore/vijay-nagar": {
    title: "Late-Night Chai Delivery Vijay Nagar | Chai Pe Charcha",
    description:
      "Fast late-night kulhad chai, bun maska, and snacks delivered across Vijay Nagar & Scheme 54, Indore from 10 PM to 4 AM.",
    robots: DEFAULT_SEO.robots
  },
  "/indore/bhawarkuan": {
    title: "Late-Night Chai Delivery Bhawarkuan | Chai Pe Charcha",
    description:
      "Midnight kulhad chai, study snacks, and hostel delivery in Bhawarkuan, Indore from 10 PM to 4 AM. Order hot tea online now.",
    robots: DEFAULT_SEO.robots
  },
  "/indore/sarafa": {
    title: "Late-Night Chai & Poha Sarafa Indore | Chai Pe Charcha",
    description:
      "Order steaming kulhad chai, Indori poha, and tapri snacks near Sarafa & Old Palasia late at night (10 PM–4 AM).",
    robots: DEFAULT_SEO.robots
  },
  "/refund-policy": {
    title: "Refund & Cancellation Policy | Chai Pe Charcha",
    description:
      "Read Chai Pe Charcha's transparent policy on UPI refunds, COD order cancellations, wallet credits, and customer protection.",
    robots: DEFAULT_SEO.robots
  },
  "/registrations": {
    title: "Business Registrations & Udyam License | Chai Pe Charcha",
    description:
      "Verify Chai Pe Charcha (Powered by Indori Tea Night) official Udyam MSME registration, food safety licenses, and legal credentials.",
    robots: DEFAULT_SEO.robots
  },
  "/influencer-partnership": {
    title: "Influencer Partnership Program (IPP) | Chai Pe Charcha",
    description:
      "Become a Chai Pe Charcha creator partner in Indore. Earn up to 5% commission on eligible delivered orders with Weekly/Monthly payouts and live dashboard.",
    robots: DEFAULT_SEO.robots
  },
  "/ipptermsandcondition": {
    title: "IPP Terms & Conditions (23 Sections) | Chai Pe Charcha",
    description:
      "Official 23-section Chai Pe Charcha Influencer Partnership Program agreement covering commissions, 90-day target, Option A/B, payouts, and compliance.",
    robots: DEFAULT_SEO.robots
  },
  "/ipp/apply": {
    title: "Apply for Influencer Partnership | Chai Pe Charcha",
    description: "Submit your creator application to join the Chai Pe Charcha Influencer Partnership Program.",
    robots: DEFAULT_SEO.robots
  },
  "/ipp/login": {
    title: "Partner Dashboard Login | Chai Pe Charcha",
    description: "Sign in to your Chai Pe Charcha Influencer Partnership Dashboard.",
    robots: "noindex, nofollow"
  },
  "/ipp/dashboard": {
    title: "Influencer Partner Dashboard | Chai Pe Charcha",
    description: "Track referral clicks, orders, commissions, payouts, QR codes, and marketing kit assets.",
    robots: "noindex, nofollow"
  },
  "/delivery-partner": {
    title: "Delivery Partner Portal | Chai Pe Charcha",
    description: "Manage live late-night chai deliveries, pickup statuses, and rider payouts.",
    robots: "noindex, nofollow"
  },
  "/admin": {
    title: "Admin Dashboard | Chai Pe Charcha",
    description: "Internal operations console for Chai Pe Charcha — Powered by ITN.",
    robots: "noindex, nofollow"
  },
  "/admin/login": {
    title: "Admin Sign In | Chai Pe Charcha",
    description: "Internal admin sign in for Chai Pe Charcha.",
    robots: "noindex, nofollow"
  }
};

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

function SeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/";
    const meta = ROUTE_SEO[cleanPath] || DEFAULT_SEO;
    const canonicalUrl = `${window.location.origin}${cleanPath}`;

    document.title = meta.title;
    upsertMeta("name", "description", meta.description);
    upsertMeta("name", "robots", meta.robots);
    upsertMeta("property", "og:title", meta.title);
    upsertMeta("property", "og:description", meta.description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("name", "twitter:title", meta.title);
    upsertMeta("name", "twitter:description", meta.description);
    upsertCanonical(canonicalUrl);
  }, [pathname]);

  return null;
}

export { SeoHead };

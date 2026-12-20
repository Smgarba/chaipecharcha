import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FileText,
  Link2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet
} from "lucide-react";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../services/api.js";

const BENEFITS = [
  { icon: Wallet, title: "Referral-Based Commission", desc: "Har eligible delivered order par seedha percentage commission — subtotal basis par, full transparency ke sath." },
  { icon: CalendarClock, title: "Weekly or Monthly Payout", desc: "Apni pasand ka payout cycle choose karo — Weekly ya Monthly, verified bank/UPI transfer + reference ID." },
  { icon: Link2, title: "Personal Link, Code & QR", desc: "Approved hote hi unique `?ref=CODE` link, checkout code aur downloadable QR code milega." },
  { icon: BarChart3, title: "Live Partner Dashboard", desc: "Clicks, conversions, orders, pending/paid earnings, aur 90-day progress real-time track karo." },
  { icon: ShieldCheck, title: "24-Month Tenure", desc: "Joining date se 24 mahine tak active long-term partnership (pehle 90 din performance period included)." },
  { icon: Award, title: "Brand-Wide Earning Option", desc: "90 din me 300 orders complete karke Option B unlock karo — 1% own + 1% alag eligible business orders." }
];

const HOW_IT_WORKS = [
  { step: "1", title: "Apply Online", desc: "Apni Instagram / YouTube / Facebook details aur payout preference submit karo." },
  { step: "2", title: "Admin Verification", desc: "Hamari team aapki profile, audience quality aur location verify karti hai." },
  { step: "3", title: "Approval & Code", desc: "Approve hote hi unique referral link, code aur QR code unlock hota hai." },
  { step: "4", title: "Promote with Kit", desc: "Ready posters, couple mascot, reel covers aur scripts download karke share karo." },
  { step: "5", title: "Orders Track Honge", desc: "Customer aapke link/code se order karega toh dashboard me live dikhega." },
  { step: "6", title: "Commission Credits", desc: "Order Delivered hote hi eligible subtotal (delivery fee excluded) par commission add hoti hai." },
  { step: "7", title: "Payout Release", desc: "Weekly ya Monthly cycle par verified payout bank/UPI me transfer hota hai." }
];

const FAQS = [
  { q: "Kya delivery charges par commission milti hai?", a: "Nahi. Commission strictly verified order subtotal (coupon discount ke baad) par calculate hoti hai. Delivery charges, cancelled aur refunded orders excluded hote hain." },
  { q: "Option B me 1% + 1% ka matlab 2% per order hai?", a: "Bilkul nahi. Option B me 1% aapke khud ke referral orders par aur alag se 1% eligible other-source business orders par lagta hai — ek hi order par double counting nahi hoti." },
  { q: "Agar 90 din me 300 orders nahi huye toh?", a: "Option B unlock nahi hoga, lekin aapke paas 2 options rahenge: 5% own-referral commission ke sath continue karein, ya partnership politely close kar dein." },
  { q: "Kya main khud ke order par referral code use kar sakta hoon?", a: "Nahi. Self-referrals (same phone, email ya account) system dwara automatically block kiye jate hain." },
  { q: "Payout kab aur kaise milta hai?", a: "Aap application ke waqt Weekly ya Monthly payout choose kar sakte hain. Verified commissions payout cycle par bank/UPI se reference ID ke sath pay ki jati hain." }
];

function IppLandingPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [publicData, setPublicData] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    apiRequest("/api/ipp/public")
      .then((res) => setPublicData(res))
      .catch(() => {});
  }, []);

  const s = publicData?.settings || {
    stage1RatePct: 2,
    stage2RatePct: 3,
    optionARatePct: 5,
    optionBOwnRatePct: 1,
    optionBOtherRatePct: 1,
    stage1MaxOrders: 150,
    targetOrders: 300,
    partnershipMonths: 24,
    performanceDays: 90
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {/* Top utility bar */}
      <div className="border-b border-stone-200 bg-white/90 dark:border-stone-800 dark:bg-stone-950/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            <span>{t("partnerBadge")}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageSelector />
            <Link
              to="/ipptermsandcondition"
              className="hidden rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 sm:inline-flex dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-900"
            >
              T&amp;C (23)
            </Link>
            <Link
              to={user ? "/ipp/dashboard" : "/ipp/login"}
              className="rounded-lg border border-amber-700/40 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-500/40 dark:text-amber-300 dark:hover:bg-amber-950/40"
            >
              {user ? t("openDashboard") : t("partnerLogin")}
            </Link>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="font-display text-3xl font-bold tracking-tight text-stone-950 sm:text-5xl sm:leading-[1.08] dark:text-white">
              {t("heroTitle")}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg dark:text-stone-300">
              {t("heroSubtitle")}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/ipp/apply"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
              >
                <span>{t("applyNow")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#commission-structure"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
              >
                {t("viewCommission")}
              </a>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-stone-200 pt-6 dark:border-stone-800">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">{s.partnershipMonths}m</p>
                <p className="text-xs text-stone-600 dark:text-stone-400">Partnership Tenure</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-amber-800 dark:text-amber-400">{s.targetOrders}</p>
                <p className="text-xs text-stone-600 dark:text-stone-400">90-Day Order Goal</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">
                  {publicData?.stats?.activePartners ?? 0}+
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">Active Creators</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <img
                src="/assets/ipp/ipp_mascot_couple.jpg"
                alt="Chai Pe Charcha Brand Mascot Couple promoting late-night kulhad chai in Indore"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-5 py-3.5 text-xs dark:border-stone-800">
                <span className="font-semibold text-stone-900 dark:text-white">Indore Creator Network · 10 PM – 4 AM</span>
                <span className="font-mono font-semibold text-amber-800 dark:text-amber-400">Up to 5% Commission</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Program Benefits */}
      <section className="border-y border-stone-200 bg-white py-14 dark:border-stone-800 dark:bg-stone-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-stone-950 sm:text-3xl dark:text-white">
            {t("benefitsTitle")}
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-5 dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-stone-950 dark:text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Commission Structure */}
      <section id="commission-structure" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-950 sm:text-3xl dark:text-white">
              {t("commissionTitle")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
              {t("commissionNote")}
            </p>
          </div>
          <Link
            to="/ipptermsandcondition"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline dark:text-amber-400"
          >
            <FileText className="h-4 w-4" />
            <span>{t("viewTerms")}</span>
          </Link>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-600 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400">
                <th className="px-5 py-3.5 font-semibold">Partnership Stage</th>
                <th className="px-5 py-3.5 font-semibold">Commission Rate</th>
                <th className="px-5 py-3.5 font-semibold">Eligibility Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              <tr>
                <td className="px-5 py-4 font-semibold text-stone-950 dark:text-white">First {s.stage1MaxOrders} Successful Orders</td>
                <td className="px-5 py-4 font-mono text-base font-bold tabular-nums text-amber-800 dark:text-amber-400">{s.stage1RatePct}%</td>
                <td className="px-5 py-4 text-stone-600 dark:text-stone-300">Own referral delivered orders (subtotal only)</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-stone-950 dark:text-white">Orders {s.stage1MaxOrders + 1} – {s.targetOrders}</td>
                <td className="px-5 py-4 font-mono text-base font-bold tabular-nums text-amber-800 dark:text-amber-400">{s.stage2RatePct}%</td>
                <td className="px-5 py-4 text-stone-600 dark:text-stone-300">Inside initial {s.performanceDays}-day performance period</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-stone-950 dark:text-white">Option A (After {s.targetOrders} Orders)</td>
                <td className="px-5 py-4 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{s.optionARatePct}% own referrals</td>
                <td className="px-5 py-4 text-stone-600 dark:text-stone-300">Strictly on orders placed with your referral link/code</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-stone-950 dark:text-white">Option B (After {s.targetOrders} Orders)</td>
                <td className="px-5 py-4 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {s.optionBOwnRatePct}% own + {s.optionBOtherRatePct}% other sources
                </td>
                <td className="px-5 py-4 text-stone-600 dark:text-stone-300">Separate order categories — never 2% on the same order</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <strong>Important (If 300 orders not reached in 90 days):</strong> Option B unlock nahi hoga. Partner ya toh <strong>5% own-referral-only</strong> par continue karega, ya partnership politely terminate karega.
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-stone-200 bg-white py-14 dark:border-stone-800 dark:bg-stone-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-stone-950 sm:text-3xl dark:text-white">
            {t("howItWorksTitle")}
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-4 dark:border-stone-800 dark:bg-stone-900">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-stone-900 font-mono text-xs font-bold text-amber-400 dark:bg-amber-500 dark:text-stone-950">
                  {item.step}
                </span>
                <h3 className="mt-3 text-sm font-bold text-stone-950 dark:text-white">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">{item.desc}</p>
              </div>
            ))}
            <div className="flex flex-col justify-between rounded-xl border border-amber-700/30 bg-amber-900 p-4 text-white">
              <div>
                <Users className="h-6 w-6 text-amber-300" />
                <h3 className="mt-2.5 text-sm font-bold">Ready to Join?</h3>
                <p className="mt-1 text-xs text-amber-100">Submit your creator application in 2 minutes.</p>
              </div>
              <Link
                to="/ipp/apply"
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-amber-300"
              >
                <span>{t("applyNow")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl font-bold text-stone-950 sm:text-3xl dark:text-white">{t("faqTitle")}</h2>
        <div className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-stone-950 hover:bg-stone-50 dark:text-white dark:hover:bg-stone-800/50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-stone-500 transition ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-stone-950 dark:text-white">Full Legal Transparency</p>
              <p className="text-xs text-stone-600 dark:text-stone-300">Apply karne se pehle saare 23 Official Terms &amp; Conditions Hinglish / English / Indian languages me padhein.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              to="/ipptermsandcondition"
              className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              Read Terms &amp; Conditions
            </Link>
            <Link
              to="/ipp/apply"
              className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950"
            >
              {t("applyNow")}
            </Link>
          </div>
        </div>
      </section>

      <StoreFooter />
    </div>
  );
}

export { IppLandingPage };

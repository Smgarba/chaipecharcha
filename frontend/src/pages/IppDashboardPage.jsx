import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import QRCode from "qrcode";
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  MessageSquare,
  ShoppingBag,
  UserCircle2,
  Wallet
} from "lucide-react";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "referral", label: "Referral Link & QR", icon: Link2 },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "earnings", label: "Earnings", icon: Wallet },
  { id: "payouts", label: "Payouts", icon: Award },
  { id: "performance", label: "Performance", icon: BarChart3 },
  { id: "marketing-kit", label: "Marketing Kit", icon: ImageIcon },
  { id: "partnership", label: "My Partnership", icon: CheckCircle2 },
  { id: "profile", label: "Profile & Bank", icon: UserCircle2 },
  { id: "support", label: "Support", icon: HelpCircle }
];

function IppDashboardPage({ initialTab = "overview" }) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const [profileForm, setProfileForm] = useState({
    city: "",
    instagramUrl: "",
    youtubeUrl: "",
    facebookUrl: "",
    payoutFrequency: "Monthly",
    bankHolderName: "",
    bankAccountNumber: "",
    bankIfsc: "",
    upiId: ""
  });
  const [ticketForm, setTicketForm] = useState({ subject: "", message: "" });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/ipp/dashboard");
      setData(res);
      if (res.partner) {
        setProfileForm({
          city: res.partner.city || "",
          instagramUrl: res.partner.instagramUrl || "",
          youtubeUrl: res.partner.youtubeUrl || "",
          facebookUrl: res.partner.facebookUrl || "",
          payoutFrequency: res.partner.payoutFrequency || "Monthly",
          bankHolderName: res.partner.bankHolderName || "",
          bankAccountNumber: "",
          bankIfsc: res.partner.bankIfsc || "",
          upiId: res.partner.upiId || ""
        });
      }
    } catch (err) {
      setError(err?.message || "Dashboard load nahi ho paya.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/ipp/login", { replace: true });
      return;
    }
    if (user) loadDashboard();
  }, [authLoading, user, navigate, loadDashboard]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const partner = data?.partner || null;
  const stats = data?.stats || {};
  const referralUrl = useMemo(() => {
    if (!partner?.referralCode) return "";
    return `${window.location.origin}/?ref=${encodeURIComponent(partner.referralCode)}`;
  }, [partner?.referralCode]);

  useEffect(() => {
    if (!referralUrl) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(referralUrl, {
      width: 280,
      margin: 2,
      color: { dark: "#1C1917", light: "#FFFFFF" }
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [referralUrl]);

  const copyText = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(""), 1800);
    });
  };

  const replaceVars = (str = "") =>
    str
      .replace(/\{\{REF_CODE\}\}/g, partner?.referralCode || "YOURCODE")
      .replace(/\{\{REF_LINK\}\}/g, referralUrl || window.location.origin);

  const handleSelectOption = async (option) => {
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await apiRequest("/api/ipp/select-option", {
        method: "POST",
        body: JSON.stringify({ option })
      });
      setNotice("Commission model saved successfully!");
      await loadDashboard();
    } catch (err) {
      setError(err?.message || "Could not update option.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await apiRequest("/api/ipp/profile", {
        method: "PUT",
        body: JSON.stringify(profileForm)
      });
      setNotice("Profile & bank details securely updated!");
      await loadDashboard();
    } catch (err) {
      setError(err?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await apiRequest("/api/ipp/support", {
        method: "POST",
        body: JSON.stringify(ticketForm)
      });
      setTicketForm({ subject: "", message: "" });
      setNotice("Support ticket submitted! Hamari team jald reply karegi.");
      await loadDashboard();
    } catch (err) {
      setError(err?.message || "Could not submit ticket.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF7F2] px-4 dark:bg-stone-950">
        <p className="text-sm font-medium text-stone-600 dark:text-stone-300">Loading Partner Dashboard...</p>
      </div>
    );
  }

  if (!data?.hasApplication) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-stone-950 dark:text-white">Aapki IPP Application Abhi Nahi Mili</h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
          Chai Pe Charcha Influencer Partnership Program join karne ke liye apni application submit karein.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/ipp/apply" className="rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950">
            Apply Now
          </Link>
          <Link to="/influencer-partnership" className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-800 dark:border-stone-700 dark:text-stone-200">
            Learn More
          </Link>
        </div>
      </div>
    );
  }

  const orders = data.orders || [];
  const commissions = data.commissions || [];
  const payouts = data.payouts || [];
  const assets = data.marketingAssets || [];
  const tickets = data.tickets || [];

  const funnelClicks = stats.clicks || 0;
  const funnelOrders = stats.totalReferralOrders || 0;
  const funnelDelivered = stats.deliveredReferralOrders || 0;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4 dark:border-stone-800">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              Chai Pe Charcha · Influencer Partner Dashboard
            </p>
            <h1 className="font-display text-2xl font-bold text-stone-950 dark:text-white">
              Namaste, {partner.fullName}
            </h1>
            <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
              Status: <strong className="text-stone-900 dark:text-white">{partner.status}</strong>
              {partner.referralCode ? <> · Code: <span className="font-mono font-bold text-amber-800 dark:text-amber-400">{partner.referralCode}</span></> : null}
              {stats.stageLabel ? <> · {stats.stageLabel}</> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSelector />
            <Link to="/ipptermsandcondition" className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
              T&amp;C
            </Link>
          </div>
        </div>

        {partner.status !== "Approved" && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            Aapki application abhi <strong>{partner.status}</strong> stage me hai. Admin approve karte hi aapka referral link, code aur QR code activate ho jayega!
            {partner.adminNote ? <span className="block mt-1 text-xs">Admin note: {partner.adminNote}</span> : null}
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 xl:col-span-2">
            <nav className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-stone-900 text-amber-400 dark:bg-amber-500 dark:text-stone-950"
                        : "text-stone-700 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Tab Content */}
          <section className="space-y-6 lg:col-span-9 xl:col-span-10">
            {activeTab === "overview" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-stone-200 bg-emerald-700 p-5 text-white">
                    <p className="text-xs font-medium text-emerald-100">Total Commission Earned</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums">₹{(stats.totalCommission || 0).toFixed(2)}</p>
                    <p className="mt-1 text-[11px] text-emerald-100">Delivery fees excluded</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Pending Commission</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">₹{(stats.pendingCommission || 0).toFixed(2)}</p>
                    <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">Awaiting admin payout</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Link Clicks / Delivered</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">
                      {funnelClicks} / {funnelDelivered}
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">Conv: {stats.conversionRate || 0}%</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">90-Day Countdown</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-800 dark:text-amber-400">
                      {stats.daysRemaining90 ?? 90}d left
                    </p>
                    <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                      {stats.remainingTo300 ?? 300} orders left for 300
                    </p>
                  </div>
                </div>

                {/* Progress bar toward 300 */}
                <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-stone-950 dark:text-white">90-Day Performance Progress ({funnelDelivered} / {stats.targetOrders || 300} Delivered)</span>
                    <span className="font-mono font-bold text-amber-800 dark:text-amber-400">{stats.progressPct || 0}%</span>
                  </div>
                  <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                    <div
                      className="h-full rounded-full bg-amber-600 transition-all dark:bg-amber-400"
                      style={{ width: `${Math.min(100, stats.progressPct || 0)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap justify-between text-[11px] text-stone-500 dark:text-stone-400">
                    <span>Stage 1: 1–150 (2%)</span>
                    <span>Stage 2: 151–300 (3%)</span>
                    <span>After 300: Option A (5%) / Option B (1% + 1%)</span>
                  </div>
                </div>

                {/* Funnel & Quick Status */}
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <h2 className="text-sm font-bold text-stone-950 dark:text-white">Traffic &amp; Conversion Funnel</h2>
                    <div className="mt-4 space-y-3 text-xs">
                      {[
                        { label: "Total Link Clicks", val: funnelClicks, pct: 100, cls: "bg-sky-600" },
                        { label: "Referred Orders Placed", val: funnelOrders, pct: funnelClicks > 0 ? Math.min(100, Math.round((funnelOrders / funnelClicks) * 100)) : 0, cls: "bg-amber-600" },
                        { label: "Delivered & Eligible", val: funnelDelivered, pct: funnelClicks > 0 ? Math.min(100, Math.round((funnelDelivered / funnelClicks) * 100)) : 0, cls: "bg-emerald-600" }
                      ].map((row) => (
                        <div key={row.label}>
                          <div className="flex justify-between font-medium">
                            <span>{row.label}</span>
                            <span className="font-mono font-bold tabular-nums">{row.val}</span>
                          </div>
                          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                            <div className={`h-full rounded-full ${row.cls}`} style={{ width: `${row.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <h2 className="text-sm font-bold text-stone-950 dark:text-white">Commission Payout Status</h2>
                    <dl className="mt-4 space-y-2.5 text-sm">
                      <div className="flex justify-between border-b border-stone-100 pb-2 dark:border-stone-800">
                        <dt className="text-stone-600 dark:text-stone-400">Approved (Ready)</dt>
                        <dd className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">₹{(stats.approvedCommission || 0).toFixed(2)}</dd>
                      </div>
                      <div className="flex justify-between border-b border-stone-100 pb-2 dark:border-stone-800">
                        <dt className="text-stone-600 dark:text-stone-400">Pending Verification</dt>
                        <dd className="font-mono font-bold tabular-nums text-amber-800 dark:text-amber-400">₹{(stats.pendingCommission || 0).toFixed(2)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-stone-600 dark:text-stone-400">Total Paid Out</dt>
                        <dd className="font-mono font-bold tabular-nums text-stone-950 dark:text-white">₹{(stats.paidCommission || 0).toFixed(2)}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </>
            )}

            {activeTab === "referral" && (
              <div className="grid gap-6 md:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 md:col-span-7 dark:border-stone-800 dark:bg-stone-900">
                  <h2 className="text-base font-bold text-stone-950 dark:text-white">My Referral Link &amp; Code</h2>
                  {partner.referralCode ? (
                    <>
                      <div>
                        <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">Referral Code</label>
                        <div className="mt-1 flex items-center gap-2">
                          <code className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-base font-bold text-amber-800 dark:border-stone-700 dark:bg-stone-950 dark:text-amber-400">
                            {partner.referralCode}
                          </code>
                          <button type="button" onClick={() => copyText(partner.referralCode, "code")} className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950">
                            {copiedKey === "code" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            <span>{copiedKey === "code" ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">Personal Tracking Link</label>
                        <div className="mt-1 flex items-center gap-2">
                          <input readOnly value={referralUrl} className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-xs text-stone-800 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200" />
                          <button type="button" onClick={() => copyText(referralUrl, "link")} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950">
                            {copiedKey === "link" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            <span>{copiedKey === "link" ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                      </div>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`Indore ki best late-night kulhad chai! Order from Chai Pe Charcha using my code ${partner.referralCode}: ${referralUrl}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Share on WhatsApp</span>
                      </a>
                    </>
                  ) : (
                    <p className="text-sm text-stone-600 dark:text-stone-400">Application approve hone ke baad aapka referral link aur QR code yahan dikhega.</p>
                  )}
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-white p-6 text-center md:col-span-5 dark:border-stone-800 dark:bg-stone-900">
                  <h3 className="text-sm font-bold text-stone-950 dark:text-white">Scan &amp; Order QR Code</h3>
                  {qrDataUrl ? (
                    <>
                      <img src={qrDataUrl} alt="Partner Referral QR Code" className="mt-4 h-48 w-48 rounded-lg border border-stone-200 p-2 bg-white" />
                      <a
                        href={qrDataUrl}
                        download={`chai-pe-charcha-${partner.referralCode}.png`}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download QR PNG</span>
                      </a>
                    </>
                  ) : (
                    <p className="mt-4 text-xs text-stone-500">Approval ke baad QR generate hoga.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "orders" && (
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Area</th>
                      <th className="px-4 py-3">Eligible Subtotal</th>
                      <th className="px-4 py-3">Delivery Fee (Excl.)</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Commission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {orders.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-10 text-center text-stone-500">Abhi koi referred order nahi aaya hai. Apna link share karke shuru karein!</td></tr>
                    ) : orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono font-bold">{o.orderNumber}</td>
                        <td className="px-4 py-3">{o.area}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">₹{o.subtotal}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-stone-500">₹{o.deliveryFee}</td>
                        <td className="px-4 py-3 font-semibold">{o.status}</td>
                        <td className="px-4 py-3 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {o.commissionAmount > 0 ? `₹${o.commissionAmount} (${o.commissionRatePct}%)` : o.commissionStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "earnings" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
                  <strong>Rule Reminder:</strong> Commission strictly net order subtotal (coupon discount ke baad) par calculate hota hai. Delivery charges excluded hain.
                </div>
                <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Stage</th>
                        <th className="px-4 py-3">Subtotal</th>
                        <th className="px-4 py-3">Rate</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                      {commissions.length === 0 ? (
                        <tr><td colSpan={7} className="px-4 py-10 text-center text-stone-500">Delivered eligible orders par commissions yahan dikhengi.</td></tr>
                      ) : commissions.map((c) => (
                        <tr key={c.id}>
                          <td className="px-4 py-3 font-mono font-bold">{c.orderNumber}</td>
                          <td className="px-4 py-3">{c.category === "other_source" ? "Other Eligible Source" : "Own Referral"}</td>
                          <td className="px-4 py-3">{c.stage}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">₹{c.eligibleSubtotal}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{c.ratePct}%</td>
                          <td className="px-4 py-3 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">₹{c.commissionAmount}</td>
                          <td className="px-4 py-3 capitalize">{c.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "payouts" && (
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      <th className="px-4 py-3">Payment Date</th>
                      <th className="px-4 py-3">Cycle</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Transaction Ref</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {payouts.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-10 text-center text-stone-500">Abhi koi payout process nahi hua hai. Cycle: {partner.payoutFrequency}</td></tr>
                    ) : payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono">{p.paymentDate}</td>
                        <td className="px-4 py-3">{p.frequency}</td>
                        <td className="px-4 py-3 font-mono font-bold tabular-nums">₹{p.amount}</td>
                        <td className="px-4 py-3 font-mono">{p.transactionRef || "—"}</td>
                        <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "performance" && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: "Total Clicks", value: stats.clicks || 0 },
                  { label: "Delivered Own Orders", value: stats.deliveredReferralOrders || 0 },
                  { label: "Other-Source Orders (Opt B)", value: stats.otherSourceOrdersCount || 0 },
                  { label: "Reversed / Cancelled", value: stats.reversedCount || 0 },
                  { label: "Conversion Rate", value: `${stats.conversionRate || 0}%` },
                  { label: "Days Elapsed (of 90)", value: `${stats.daysElapsed || 0} / 90` }
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <p className="text-xs text-stone-500 dark:text-stone-400">{m.label}</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">{m.value}</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "marketing-kit" && (
              <div className="grid gap-5 md:grid-cols-2">
                {assets.map((asset) => (
                  <article key={asset.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                    {asset.imageUrl && (
                      <img src={asset.imageUrl} alt={asset.title} className="h-56 w-full object-cover bg-stone-100 dark:bg-stone-800" />
                    )}
                    <div className="space-y-2.5 p-4">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">{asset.type}</span>
                      <h3 className="text-sm font-bold text-stone-950 dark:text-white">{asset.title}</h3>
                      <p className="text-xs text-stone-600 dark:text-stone-300">{asset.description}</p>
                      {asset.script && (
                        <div className="rounded-lg bg-stone-50 p-2.5 text-xs text-stone-700 dark:bg-stone-950 dark:text-stone-300">{replaceVars(asset.script)}</div>
                      )}
                      {asset.caption && (
                        <div className="rounded-lg border border-stone-200 p-2.5 text-xs text-stone-700 dark:border-stone-700 dark:text-stone-300">{replaceVars(asset.caption)}</div>
                      )}
                      {asset.hashtags && <p className="font-mono text-[11px] text-amber-800 dark:text-amber-400">{asset.hashtags}</p>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {asset.imageUrl && (
                          <a href={asset.imageUrl} download className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950">
                            <Download className="h-3.5 w-3.5" /> Download
                          </a>
                        )}
                        {asset.caption && (
                          <button type="button" onClick={() => copyText(replaceVars(`${asset.caption}\n${asset.hashtags || ""}`), asset.id)} className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:border-stone-700 dark:text-stone-200">
                            {copiedKey === asset.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedKey === asset.id ? "Copied" : "Copy Caption"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {activeTab === "partnership" && (
              <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="text-base font-bold text-stone-950 dark:text-white">My 24-Month Partnership Summary</h2>
                <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg border border-stone-200 p-3 dark:border-stone-800">
                    <dt className="text-xs text-stone-500">Joining Date</dt>
                    <dd className="mt-1 font-mono font-bold">{stats.joiningDate ? stats.joiningDate.slice(0, 10) : "Pending"}</dd>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-3 dark:border-stone-800">
                    <dt className="text-xs text-stone-500">Ends At (24 Months)</dt>
                    <dd className="mt-1 font-mono font-bold">{stats.partnershipEndsAt ? stats.partnershipEndsAt.slice(0, 10) : "—"}</dd>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-3 dark:border-stone-800">
                    <dt className="text-xs text-stone-500">Current Model</dt>
                    <dd className="mt-1 font-bold text-amber-800 dark:text-amber-400">{partner.selectedOption || "90-Day Tier"}</dd>
                  </div>
                  <div className="rounded-lg border border-stone-200 p-3 dark:border-stone-800">
                    <dt className="text-xs text-stone-500">Payout Cycle</dt>
                    <dd className="mt-1 font-bold">{partner.payoutFrequency}</dd>
                  </div>
                </dl>

                {stats.eligibleForChoice && !partner.selectedOption && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-800 dark:bg-emerald-950/30">
                    <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">300 Orders Target Achieved! Select Your Ongoing Model:</h3>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button type="button" disabled={saving} onClick={() => handleSelectOption("optionA")} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800">
                        Select Option A (5% Own Referrals)
                      </button>
                      <button type="button" disabled={saving} onClick={() => handleSelectOption("optionB")} className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-bold text-amber-400 hover:bg-stone-800">
                        Select Option B (1% Own + 1% Other Sources)
                      </button>
                    </div>
                  </div>
                )}

                {stats.needsPost90Decision && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/30">
                    <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">90-Day Period Ended (&lt;300 Orders)</h3>
                    <p className="mt-1 text-xs text-amber-900 dark:text-amber-200">Option B locked hai. Apna agla step select karein:</p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button type="button" disabled={saving} onClick={() => handleSelectOption("post90_5pct")} className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-bold text-white">
                        Continue at 5% Own Referrals
                      </button>
                      <button type="button" disabled={saving} onClick={() => handleSelectOption("terminated")} className="rounded-lg border border-red-400 px-4 py-2 text-xs font-bold text-red-700 dark:text-red-300">
                        Close Partnership
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "profile" && (
              <form onSubmit={handleSaveProfile} className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="text-base font-bold text-stone-950 dark:text-white">Profile &amp; Bank / UPI Payout Details</h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Security note: Bank account number hamesha masked form me show hota hai ({partner.bankAccountMasked || "Not added yet"}).
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold">City
                    <input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  </label>
                  <label className="text-xs font-semibold">Payout Frequency
                    <select value={profileForm.payoutFrequency} onChange={(e) => setProfileForm({ ...profileForm, payoutFrequency: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950">
                      <option value="Weekly">Weekly</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold">Account Holder Name
                    <input value={profileForm.bankHolderName} onChange={(e) => setProfileForm({ ...profileForm, bankHolderName: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  </label>
                  <label className="text-xs font-semibold">New Bank Account Number (leave blank to keep existing)
                    <input value={profileForm.bankAccountNumber} onChange={(e) => setProfileForm({ ...profileForm, bankAccountNumber: e.target.value })} placeholder={partner.bankAccountMasked || "Enter account number"} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  </label>
                  <label className="text-xs font-semibold">IFSC Code
                    <input value={profileForm.bankIfsc} onChange={(e) => setProfileForm({ ...profileForm, bankIfsc: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm uppercase dark:border-stone-700 dark:bg-stone-950" />
                  </label>
                  <label className="text-xs font-semibold">UPI ID
                    <input value={profileForm.upiId} onChange={(e) => setProfileForm({ ...profileForm, upiId: e.target.value })} placeholder="name@okicici" className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  </label>
                </div>
                <button type="submit" disabled={saving} className="rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950">
                  {saving ? "Saving..." : "Save Profile & Payout Details"}
                </button>
              </form>
            )}

            {activeTab === "support" && (
              <div className="space-y-5">
                <form onSubmit={handleSubmitTicket} className="space-y-3 rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                  <h2 className="flex items-center gap-2 text-base font-bold text-stone-950 dark:text-white">
                    <MessageSquare className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                    Raise Partner Support Ticket
                  </h2>
                  <input required placeholder="Subject (e.g., Payout query, code issue)" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  <textarea required rows={3} placeholder="Apni query detail me likhein..." value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950" />
                  <button type="submit" disabled={saving} className="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-amber-400 dark:bg-amber-500 dark:text-stone-950">
                    Submit Ticket
                  </button>
                </form>
                <div className="space-y-2.5">
                  {tickets.map((tkt) => (
                    <div key={tkt.id} className="rounded-xl border border-stone-200 bg-white p-4 text-xs dark:border-stone-800 dark:bg-stone-900">
                      <div className="flex justify-between font-bold">
                        <span>{tkt.subject}</span>
                        <span className="font-mono text-amber-800 dark:text-amber-400">{tkt.status}</span>
                      </div>
                      <p className="mt-1 text-stone-600 dark:text-stone-400">{tkt.messages?.[0]?.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export { IppDashboardPage };

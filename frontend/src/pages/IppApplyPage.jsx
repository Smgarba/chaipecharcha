import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, MailCheck, Search, Send, ShieldCheck } from "lucide-react";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../services/api.js";

const CATEGORIES = ["Food", "Lifestyle", "Student", "Comedy", "Local Indore", "Tech", "Other"];

function IppApplyPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    city: "Indore",
    instagramHandle: "",
    instagramUrl: "",
    youtubeUrl: "",
    facebookUrl: "",
    followersCount: "",
    category: "Food",
    audienceLocation: "Indore",
    whyJoin: "",
    payoutFrequency: "Monthly",
    termsAccepted: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedApp, setSubmittedApp] = useState(null);

  const [statusEmail, setStatusEmail] = useState(user?.email || "");
  const [statusResult, setStatusResult] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);

  // Brevo Email OTP verification state
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMsg, setOtpMsg] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [verifiedEmail, setVerifiedEmail] = useState(
    user?.email && user?.emailVerified ? String(user.email).trim().toLowerCase() : ""
  );
  const [emailVerificationToken, setEmailVerificationToken] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const tmr = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(tmr);
  }, [cooldown]);

  const currentEmailLower = String(form.email || "").trim().toLowerCase();
  const isEmailVerified =
    Boolean(currentEmailLower) &&
    (verifiedEmail === currentEmailLower ||
      (user?.emailVerified && String(user.email || "").trim().toLowerCase() === currentEmailLower));

  const handleSendEmailOtp = async () => {
    setOtpError("");
    setOtpMsg("");
    if (!currentEmailLower || !currentEmailLower.includes("@")) {
      setOtpError("Pehle valid Email Address enter karein.");
      return;
    }
    setOtpBusy(true);
    try {
      const res = await apiRequest("/api/ipp/send-otp", {
        method: "POST",
        body: JSON.stringify({ email: currentEmailLower, name: form.fullName || "Creator" })
      });
      setOtpSent(true);
      setCooldown(res.cooldownSeconds || 60);
      setOtpMsg(`6-digit OTP ${res.maskedEmail || currentEmailLower} par bhej diya gaya hai (${res.expiryMinutes || 5} min valid).`);
    } catch (err) {
      setOtpError(err?.message || "OTP bhejne mein error aayi.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    setOtpError("");
    setOtpMsg("");
    const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setOtpError("Please enter the 6-digit OTP code from your email.");
      return;
    }
    setOtpBusy(true);
    try {
      const res = await apiRequest("/api/ipp/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email: currentEmailLower, otp: cleanOtp })
      });
      setVerifiedEmail(currentEmailLower);
      setEmailVerificationToken(res.verificationToken || "");
      setOtpSent(false);
      setOtpCode("");
      setOtpMsg("Email successfully verified!");
    } catch (err) {
      setOtpError(err?.message || "Incorrect or expired OTP.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isEmailVerified) {
      setError("Please verify your registered email address with the 6-digit OTP before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest("/api/ipp/apply", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          followersCount: Number(form.followersCount) || 0,
          preferredLanguage: language,
          emailVerificationToken
        })
      });
      setSubmittedApp(res.application);
    } catch (err) {
      setError(err?.message || "Application submit nahi ho payi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckStatus = async (e) => {
    e.preventDefault();
    if (!statusEmail.trim()) return;
    setStatusBusy(true);
    try {
      const res = await apiRequest(`/api/ipp/status?email=${encodeURIComponent(statusEmail.trim())}`);
      setStatusResult(res);
    } catch {
      setStatusResult({ found: false });
    } finally {
      setStatusBusy(false);
    }
  };

  const inputCls =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-stone-800">
          <Link to="/influencer-partnership" className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Partnership Page</span>
          </Link>
          <LanguageSelector />
        </div>

        <header className="mt-6">
          <h1 className="font-display text-2xl font-bold text-stone-950 sm:text-3xl dark:text-white">{t("applyTitle")}</h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">{t("applySubtitle")}</p>
        </header>

        {submittedApp ? (
          <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 dark:border-emerald-800 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <div>
                <h2 className="text-lg font-bold text-emerald-950 dark:text-emerald-100">Application Submitted Successfully!</h2>
                <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-200">
                  Thank you <strong>{submittedApp.fullName}</strong>! Aapki application status abhi <strong>{submittedApp.status}</strong> hai.
                  Flow: Submitted → Under Review → Approved / Rejected.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Link
                    to="/ipp/login"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Partner Login
                  </Link>
                  <Link
                    to="/influencer-partnership"
                    className="rounded-lg border border-emerald-700/40 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
                  >
                    Back to Program
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 dark:border-stone-800 dark:bg-stone-900">
            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Full Name *
                <input required type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} placeholder="Rahul Verma" />
              </label>
              <div className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                <label className="block">
                  Email Address *
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setOtpSent(false);
                      setOtpError("");
                      setOtpMsg("");
                    }}
                    className={inputCls}
                    placeholder="you@example.com"
                  />
                </label>
                <div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5 dark:border-stone-700 dark:bg-stone-950/70">
                  {isEmailVerified ? (
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      Email verified via OTP
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-stone-400">
                          <MailCheck className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                          Verify email with 6-digit OTP (Brevo)
                        </span>
                        <button
                          type="button"
                          disabled={otpBusy || cooldown > 0}
                          onClick={handleSendEmailOtp}
                          className="rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-amber-800 disabled:opacity-50"
                        >
                          {cooldown > 0 ? `Resend in ${cooldown}s` : otpSent ? "Resend OTP" : "Send OTP"}
                        </button>
                      </div>
                      {otpSent && (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="6-digit OTP"
                            className="w-36 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold tracking-[0.25em] text-stone-900 outline-none focus:border-emerald-600 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                          />
                          <button
                            type="button"
                            disabled={otpBusy || otpCode.length !== 6}
                            onClick={handleVerifyEmailOtp}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            Verify OTP
                          </button>
                        </div>
                      )}
                      {otpMsg && <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{otpMsg}</p>}
                      {otpError && <p className="text-[11px] font-medium text-red-700 dark:text-red-400">{otpError}</p>}
                    </div>
                  )}
                </div>
              </div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Mobile / WhatsApp Number *
                <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="98260XXXXX" />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                City *
                <input required type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Instagram Username *
                <input required type="text" value={form.instagramHandle} onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })} className={inputCls} placeholder="@indorefoodie" />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Followers / Subscribers Count *
                <input required type="number" min="0" value={form.followersCount} onChange={(e) => setForm({ ...form, followersCount: e.target.value })} className={inputCls} placeholder="12500" />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Instagram Profile URL
                <input type="text" value={form.instagramUrl} onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })} className={inputCls} placeholder="https://instagram.com/..." />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                YouTube Channel URL (optional)
                <input type="text" value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} className={inputCls} placeholder="https://youtube.com/..." />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Facebook Page URL (optional)
                <input type="text" value={form.facebookUrl} onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })} className={inputCls} placeholder="https://facebook.com/..." />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Content Category *
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Audience Location
                <input type="text" value={form.audienceLocation} onChange={(e) => setForm({ ...form, audienceLocation: e.target.value })} className={inputCls} placeholder="Indore, MP" />
              </label>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Preferred Payout Frequency *
                <select value={form.payoutFrequency} onChange={(e) => setForm({ ...form, payoutFrequency: e.target.value })} className={inputCls}>
                  <option value="Weekly">Weekly Payout</option>
                  <option value="Monthly">Monthly Payout</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Aap Chuskify ko kaise promote karoge?
              <textarea rows={3} value={form.whyJoin} onChange={(e) => setForm({ ...form, whyJoin: e.target.value })} className={inputCls} placeholder="Reels, Hostel stories, YouTube shorts, Indore food reviews..." />
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-stone-700 dark:text-stone-300">
              <input
                type="checkbox"
                checked={form.termsAccepted}
                onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-amber-700"
              />
              <span>
                Maine Official{" "}
                <Link to="/ipptermsandcondition" target="_blank" className="font-bold text-amber-800 underline dark:text-amber-400">
                  Influencer Partnership Program Terms &amp; Conditions (23 Sections)
                </Link>{" "}
                padh liye hain aur main unse sahmat hoon.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !isEmailVerified}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-amber-800 disabled:opacity-50 sm:w-auto dark:bg-amber-500 dark:text-stone-950"
            >
              <Send className="h-4 w-4" />
              <span>
                {submitting
                  ? "Submitting..."
                  : isEmailVerified
                    ? "Submit Partner Application"
                    : "Verify Email OTP to Submit"}
              </span>
            </button>
          </form>
        )}

        {/* Application Status Tracker */}
        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-base font-bold text-stone-950 dark:text-white">{t("checkStatusTitle")}</h2>
          <form onSubmit={handleCheckStatus} className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={statusEmail}
              onChange={(e) => setStatusEmail(e.target.value)}
              placeholder="Enter registered email address"
              className="min-w-[220px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={statusBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{statusBusy ? "Checking..." : "Check Status"}</span>
            </button>
          </form>
          {statusResult && (
            <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3.5 text-xs dark:border-stone-700 dark:bg-stone-950">
              {statusResult.found ? (
                <div className="space-y-1">
                  <p>
                    <strong>{statusResult.fullName}</strong> · Status:{" "}
                    <span className="font-mono font-bold text-amber-800 dark:text-amber-400">{statusResult.status}</span>
                  </p>
                  {statusResult.referralCode && (
                    <p>Your Referral Code: <span className="font-mono font-bold">{statusResult.referralCode}</span></p>
                  )}
                  {statusResult.adminNote && <p className="text-red-700 dark:text-red-300">Note: {statusResult.adminNote}</p>}
                </div>
              ) : (
                <p className="text-stone-600 dark:text-stone-400">Is email par koi application record nahi mila.</p>
              )}
            </div>
          )}
        </section>
      </div>
      <StoreFooter />
    </div>
  );
}

export { IppApplyPage };

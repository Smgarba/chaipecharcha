import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LogIn, MailCheck, ShieldCheck } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo.jsx";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";

function IppLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMsg, setOtpMsg] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const tmr = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(tmr);
  }, [cooldown]);

  useEffect(() => {
    if (user) {
      navigate("/ipp/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigate("/ipp/dashboard", { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid login credentials.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-12 dark:bg-stone-950">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <Link to="/influencer-partnership" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <LanguageSelector />
        </div>

        <div className="mt-6 flex flex-col items-start gap-2">
          <BrandLogo className="h-10 w-10" />
          <div>
            <h1 className="font-display text-xl font-bold text-slate-950 dark:text-white">IPP Partner Login</h1>
            <p className="text-xs text-slate-500 dark:text-stone-400">Chuskify Influencer Dashboard</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Email or Username
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="creator@example.com"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-600 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-600 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950"
          >
            <LogIn className="h-4 w-4" />
            <span>{busy ? "Signing in..." : "Open Partner Dashboard"}</span>
          </button>
        </form>

        <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
          {!verifyOpen ? (
            <button
              type="button"
              onClick={() => {
                setVerifyOpen(true);
                if (identifier.includes("@")) setOtpEmail(identifier.trim());
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <MailCheck className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>Verify Partner Email with OTP</span>
            </button>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/25">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Influencer Email OTP Verification
                </span>
                <button type="button" onClick={() => setVerifyOpen(false)} className="text-[11px] underline">
                  Close
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  placeholder="Registered email"
                  className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                />
                <button
                  type="button"
                  disabled={otpBusy || cooldown > 0}
                  onClick={async () => {
                    setOtpError("");
                    setOtpMsg("");
                    setOtpBusy(true);
                    try {
                      const res = await apiRequest("/api/ipp/send-otp", {
                        method: "POST",
                        body: JSON.stringify({ email: otpEmail.trim().toLowerCase() })
                      });
                      setOtpSent(true);
                      setCooldown(res.cooldownSeconds || 60);
                      setOtpMsg(`OTP sent to ${res.maskedEmail || otpEmail}.`);
                    } catch (err) {
                      setOtpError(err?.message || "Could not send OTP.");
                    } finally {
                      setOtpBusy(false);
                    }
                  }}
                  className="shrink-0 rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                >
                  {cooldown > 0 ? `${cooldown}s` : "Send OTP"}
                </button>
              </div>
              {otpSent && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit OTP"
                    className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold tracking-[0.2em] outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={otpBusy || otpCode.length !== 6}
                    onClick={async () => {
                      setOtpError("");
                      setOtpMsg("");
                      setOtpBusy(true);
                      try {
                        await apiRequest("/api/ipp/verify-otp", {
                          method: "POST",
                          body: JSON.stringify({ email: otpEmail.trim().toLowerCase(), otp: otpCode })
                        });
                        setOtpSent(false);
                        setOtpCode("");
                        setOtpMsg("Partner email verified successfully! You can sign in now.");
                      } catch (err) {
                        setOtpError(err?.message || "Invalid or expired OTP.");
                      } finally {
                        setOtpBusy(false);
                      }
                    }}
                    className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                  >
                    Verify
                  </button>
                </div>
              )}
              {otpMsg && <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{otpMsg}</p>}
              {otpError && <p className="text-[11px] font-semibold text-red-700 dark:text-red-400">{otpError}</p>}
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-stone-600 dark:text-stone-400">
          Abhi partner nahi ho?{" "}
          <Link to="/ipp/apply" className="font-bold text-amber-800 underline dark:text-amber-400">
            Apply Now
          </Link>
        </p>
      </div>
    </div>
  );
}

export { IppLoginPage };

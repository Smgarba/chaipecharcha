import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  Clock3,
  Coins,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
import { ChuskifyWordmark } from "./BrandLogo.jsx";

function OtpDigitInput({ value, onChange, disabled }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const updateAt = (index, nextChar) => {
    const clean = nextChar.replace(/\D/g, "");
    if (!clean) {
      const arr = [...digits];
      arr[index] = "";
      onChange(arr.join(""));
      return;
    }
    const arr = [...digits];
    let cursor = index;
    for (const ch of clean) {
      if (cursor > 5) break;
      arr[cursor] = ch;
      cursor++;
    }
    onChange(arr.join(""));
    const nextFocus = Math.min(5, cursor);
    inputsRef.current[nextFocus]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    inputsRef.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          onChange={(e) => updateAt(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          aria-label={`OTP digit ${index + 1}`}
          className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 text-center font-mono text-lg font-bold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60 sm:h-13 sm:text-xl dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-emerald-400"
        />
      ))}
    </div>
  );
}

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-400";

function AuthModal({ open, onClose, initialReferralCode }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [referredByCode, setReferredByCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [emailStep, setEmailStep] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (initialReferralCode) {
      setReferredByCode(initialReferralCode.toUpperCase());
      setMode("register");
    }
  }, [initialReferralCode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!open) return null;

  const cleanUsernamePreview = username
    .trim()
    .toLowerCase()
    .replace(/@chuskify\.in$/, "")
    .replace(/@chaipecharcha\.in$/, "")
    .replace(/@idealy\.in$/, "")
    .replace(/[^a-z0-9._-]/g, "");

  const handleCloseModal = () => {
    setEmailStep(null);
    setOtpCode("");
    setCooldown(0);
    setShowPassword(false);
    setError("");
    setSuccessMsg("");
    onClose();
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(identifier, password);
        handleCloseModal();
      } else if (mode === "register") {
        const cleanEmail = contactEmail.trim().toLowerCase();
        const res = await register({
          fullName,
          username: cleanUsernamePreview,
          password,
          phone,
          contactEmail: cleanEmail,
          country: "India",
          preferredLanguage: "Hindi / English",
          referredByCode: referredByCode.trim() || void 0
        });
        if (res.emailVerify?.required) {
          setEmailStep({
            email: res.emailVerify.email || cleanEmail,
            maskedEmail: res.emailVerify.maskedEmail || cleanEmail,
            bonusCoins: res.emailVerify.bonusCoins || 10,
            emailSent: res.emailVerify.emailSent,
            expiryMinutes: Math.max(1, Math.round((res.emailVerify.expirySeconds || 300) / 60))
          });
          setOtpCode("");
          setCooldown(res.emailVerify.emailSent ? res.emailVerify.cooldownSeconds || 60 : 0);
          if (res.emailVerify.emailSent) {
            setSuccessMsg(res.emailVerify.message);
          } else {
            setError(res.emailVerify.emailError || "OTP email could not be sent right now.");
          }
        } else {
          handleCloseModal();
        }
      } else {
        const res = await apiRequest("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ identifier, phone, newPassword })
        });
        setSuccessMsg(res.message);
        setMode("login");
      }
    } catch (err) {
      if (err?.data?.requiresEmailVerification) {
        const targetEmail =
          err.data.email || err.data.rawEmail || contactEmail.trim().toLowerCase() || identifier.trim().toLowerCase();
        setEmailStep({
          email: targetEmail,
          maskedEmail: err.data.maskedEmail || targetEmail,
          bonusCoins: 10,
          emailSent: false,
          expiryMinutes: 5
        });
        setOtpCode("");
        setCooldown(0);
        setError(err.message || "Please verify your email OTP before signing in.");
      } else {
        setError(err instanceof Error ? err.message : "Authentication failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (!emailStep || cooldown > 0) return;
    setError("");
    setSuccessMsg("");
    setBusy(true);
    try {
      const res = await apiRequest("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email: emailStep.email })
      });
      setEmailStep((prev) =>
        prev
          ? {
              ...prev,
              maskedEmail: res.maskedEmail || prev.maskedEmail,
              emailSent: true
            }
          : prev
      );
      setCooldown(res.cooldownSeconds || 60);
      setSuccessMsg(res.message || "Fresh 6-digit OTP sent to your email.");
    } catch (err) {
      if (err?.data?.retryAfterSeconds) {
        setCooldown(Number(err.data.retryAfterSeconds));
      }
      setError(err instanceof Error ? err.message : "Unable to resend OTP right now.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault();
    if (!emailStep) return;
    const cleanOtp = otpCode.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setError("Please enter all 6 digits of your OTP.");
      return;
    }
    setError("");
    setSuccessMsg("");
    setBusy(true);
    try {
      const res = await apiRequest("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email: emailStep.email, otp: cleanOtp })
      });
      const loginTarget = emailStep.email;
      setEmailStep(null);
      setOtpCode("");
      setCooldown(0);
      setIdentifier(loginTarget);
      setMode("login");
      setSuccessMsg(res.message || "Email verified! Ab aap sign in kar sakte hain.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Chuskify Account"
    >
      <div className="relative grid max-h-[94dvh] w-full max-w-[900px] overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-[360px_1fr] dark:bg-stone-900">
        {/* Close button */}
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left Brand Showcase (Desktop) */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-8 text-white md:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-teal-500/15 blur-3xl"
          />

          <div className="relative z-10">
            <ChuskifyWordmark variant="dark" className="h-9 w-auto" />
            <h3 className="mt-8 font-display text-2xl leading-snug font-bold tracking-tight text-white">
              Fresh chai, midnight snacks &amp; ideas in one place.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Order steaming kulhad chai across Indore, earn Wallet Coins on every cup, and collaborate inside Charcha Hub.
            </p>
          </div>

          <div className="relative z-10 space-y-4 border-t border-white/10 pt-6 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-slate-200">Verified accounts via 6-digit Email OTP</span>
            </div>
            <div className="flex items-start gap-3">
              <Coins className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-slate-200">+10 Wallet Coins credited right after verification</span>
            </div>
            <div className="flex items-start gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-slate-200">Indore delivery · 10:00 PM – 4:00 AM daily</span>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="overflow-y-auto px-5 py-6 sm:px-9 sm:py-8">
          {/* Mobile Brand Header */}
          <div className="mb-5 flex items-center md:hidden">
            <ChuskifyWordmark className="h-8 w-auto" />
          </div>

          {emailStep ? (
            <div className="mx-auto max-w-sm space-y-5 py-2">
              <button
                type="button"
                onClick={() => {
                  setEmailStep(null);
                  setOtpCode("");
                  setError("");
                  setSuccessMsg("");
                  setMode("login");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900 dark:text-stone-400 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </button>

              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <Mail className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Verify your email
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-stone-400">
                    Code sent to <strong className="text-slate-800 dark:text-stone-200">{emailStep.maskedEmail}</strong>
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-600 dark:text-stone-300">
                Enter the 6-digit OTP (valid for {emailStep.expiryMinutes} minutes) to activate your account and claim{" "}
                <strong className="text-emerald-700 dark:text-emerald-400">+{emailStep.bonusCoins} Wallet Coins</strong>.
              </p>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {successMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                    6-Digit Verification Code
                  </label>
                  <OtpDigitInput value={otpCode} onChange={setOtpCode} disabled={busy} />
                </div>

                <button
                  type="submit"
                  disabled={busy || otpCode.replace(/\D/g, "").length !== 6}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {busy ? "Verifying OTP..." : `Verify & Claim +${emailStep.bonusCoins} Coins`}
                </button>
              </form>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400">Didn&apos;t receive the code?</span>
                <button
                  type="button"
                  disabled={busy || cooldown > 0}
                  onClick={handleResendEmailOtp}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 transition hover:text-emerald-800 disabled:text-slate-400 dark:text-emerald-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {mode === "login"
                    ? "Welcome back"
                    : mode === "register"
                      ? "Create your account"
                      : "Reset your password"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-stone-400">
                  {mode === "login"
                    ? "Sign in with your email, username, or @chuskify.in ID."
                    : mode === "register"
                      ? "Verify your email with a 6-digit OTP and get +10 Wallet Coins."
                      : "Enter your account ID and registered mobile number to set a new password."}
                </p>
              </div>

              {/* Clean Segmented Switcher */}
              {mode !== "reset" ? (
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-stone-800">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold transition ${
                      mode === "login"
                        ? "bg-white text-slate-900 shadow-sm dark:bg-stone-950 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-stone-300 dark:hover:text-white"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold transition ${
                      mode === "register"
                        ? "bg-white text-slate-900 shadow-sm dark:bg-stone-950 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-stone-300 dark:hover:text-white"
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-stone-400 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {successMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "login" && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                        Email or Username
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          autoComplete="username"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="you@gmail.com or rahul"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700 dark:text-stone-300">Password</label>
                        <button
                          type="button"
                          onClick={() => switchMode("reset")}
                          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className={`${INPUT_CLASS} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 dark:hover:text-stone-200"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {mode === "register" && (
                  <>
                    {referredByCode && (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <Gift className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>
                          Referral code applied: <strong className="font-mono">{referredByCode}</strong>
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            required
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Priya Deshmukh"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                          Mobile Number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="tel"
                            required
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="9826012345"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@gmail.com"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-700 dark:text-stone-300">Username</label>
                        {cleanUsernamePreview && (
                          <span className="truncate font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            {cleanUsernamePreview}@chuskify.in
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="priyabuilds"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min. 6 characters"
                            className={`${INPUT_CLASS} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 dark:hover:text-stone-200"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                          Referral Code (Optional)
                        </label>
                        <div className="relative">
                          <Gift className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={referredByCode}
                            onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                            placeholder="RAHUL40"
                            className={`${INPUT_CLASS} font-mono uppercase`}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {mode === "reset" && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                        Email or @chuskify.in ID
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="you@gmail.com or rahul@chuskify.in"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                        Registered Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="9826011223"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                        New Password
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                          className={`${INPUT_CLASS} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 dark:hover:text-stone-200"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                >
                  {busy
                    ? "Please wait..."
                    : mode === "login"
                      ? "Sign In"
                      : mode === "register"
                        ? "Send Email OTP & Register (+10 Coins)"
                        : "Update Password"}
                </button>
              </form>

              <p className="text-center text-xs text-slate-500 dark:text-stone-400">
                {mode === "login" ? (
                  <>
                    New to Chuskify?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Create account &amp; earn +10 Coins
                    </button>
                  </>
                ) : mode === "register" ? (
                  <>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Sign in
                    </button>
                  </>
                ) : null}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { AuthModal };

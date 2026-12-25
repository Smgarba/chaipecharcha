import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
  Snowflake,
  User,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import { ChuskifyWordmark } from "./BrandLogo.jsx";

const AUTH_FLOW_STORAGE_KEY = "cpc_auth_flow_v1";
const AUTH_FLOW_TTL_MS = 30 * 60 * 1000;

function readSavedAuthFlow() {
  try {
    const rawSession = typeof window !== "undefined" ? window.sessionStorage.getItem(AUTH_FLOW_STORAGE_KEY) : null;
    const rawLocal = typeof window !== "undefined" ? window.localStorage.getItem(AUTH_FLOW_STORAGE_KEY) : null;
    const raw = rawSession || rawLocal;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > AUTH_FLOW_TTL_MS) {
      clearAuthFlow();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveAuthFlow(state) {
  try {
    // SECURITY: Never persist password, newPassword, or otpCode
    const safe = {
      open: Boolean(state.open),
      mode: state.mode === "register" || state.mode === "reset" ? state.mode : "login",
      identifier: String(state.identifier || "").slice(0, 120),
      fullName: String(state.fullName || "").slice(0, 100),
      username: String(state.username || "").slice(0, 60),
      phone: String(state.phone || "").slice(0, 20),
      contactEmail: String(state.contactEmail || "").slice(0, 120),
      referredByCode: String(state.referredByCode || "").slice(0, 32),
      emailStep: state.emailStep && typeof state.emailStep === "object"
        ? {
            email: String(state.emailStep.email || "").slice(0, 120),
            maskedEmail: String(state.emailStep.maskedEmail || "").slice(0, 120),
            bonusCoins: Number(state.emailStep.bonusCoins ?? 0),
            welcomeOfferType: state.emailStep.welcomeOfferType || "COINS_10",
            assignedCouponCode: state.emailStep.assignedCouponCode || null,
            first20SlotNumber: state.emailStep.first20SlotNumber || null,
            first20MinOrder: state.emailStep.first20MinOrder || null,
            emailSent: Boolean(state.emailStep.emailSent),
            expiryMinutes: Number(state.emailStep.expiryMinutes || 5)
          }
        : null,
      cooldownUntil: Number(state.cooldownUntil || 0),
      savedAt: Date.now()
    };
    const serialized = JSON.stringify(safe);
    window.sessionStorage.setItem(AUTH_FLOW_STORAGE_KEY, serialized);
    window.localStorage.setItem(AUTH_FLOW_STORAGE_KEY, serialized);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function clearAuthFlow() {
  try {
    window.sessionStorage.removeItem(AUTH_FLOW_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(AUTH_FLOW_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const SNOWFLAKES = [
  { left: "6%", size: 5, duration: "11s", delay: "0s" },
  { left: "16%", size: 7, duration: "14s", delay: "-4s" },
  { left: "28%", size: 4, duration: "10s", delay: "-2s" },
  { left: "41%", size: 6, duration: "13s", delay: "-7s" },
  { left: "54%", size: 8, duration: "15s", delay: "-1s" },
  { left: "68%", size: 5, duration: "12s", delay: "-5s" },
  { left: "79%", size: 7, duration: "16s", delay: "-3s" },
  { left: "91%", size: 4, duration: "11s", delay: "-6s" },
  { left: "34%", size: 5, duration: "14s", delay: "-9s" },
  { left: "61%", size: 4, duration: "10.5s", delay: "-8s" }
];

function SnowfallLayer() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {SNOWFLAKES.map((f, i) => (
        <span
          key={i}
          className="chuskify-snowflake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: f.duration,
            animationDelay: f.delay
          }}
        />
      ))}
    </div>
  );
}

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
          className="chuskify-auth-input h-12 w-full rounded-xl border border-[#D4AF37]/35 text-center font-mono text-lg font-bold shadow-[0_3px_0_0_rgba(184,142,34,0.35)] transition focus:-translate-y-0.5 focus:border-[#F0CA65] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 disabled:opacity-60 sm:h-13 sm:text-xl"
        />
      ))}
    </div>
  );
}

const INPUT_CLASS =
  "chuskify-auth-input w-full rounded-xl border border-[#D4AF37]/25 py-2.5 pr-3.5 pl-10 text-sm font-medium shadow-xs transition focus:border-[#F0CA65] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25";

function AuthModal({ open, onClose, initialReferralCode }) {
  const { login, register } = useAuth();
  const { storeSettings, reloadBootstrap } = useStoreBootstrap();
  const first20Promo = storeSettings?.first20Promo;
  const initialDraft = useMemo(() => readSavedAuthFlow(), []);
  const [mode, setMode] = useState(() => initialDraft?.mode || "login");
  const [identifier, setIdentifier] = useState(() => initialDraft?.identifier || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState(() => initialDraft?.fullName || "");
  const [username, setUsername] = useState(() => initialDraft?.username || "");
  const [phone, setPhone] = useState(() => initialDraft?.phone || "");
  const [contactEmail, setContactEmail] = useState(() => initialDraft?.contactEmail || "");
  const [referredByCode, setReferredByCode] = useState(() => initialDraft?.referredByCode || "");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [emailStep, setEmailStep] = useState(() => initialDraft?.emailStep || null);
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(() => {
    const until = Number(initialDraft?.cooldownUntil || 0);
    return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0;
  });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const cooldownUntilRef = useRef(Number(initialDraft?.cooldownUntil || 0));

  const reduceMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // Sync non-secret draft continuously so tab switches / mobile OS kills never lose progress
  useEffect(() => {
    if (!open) return;
    const persist = () => {
      saveAuthFlow({
        open: true,
        mode,
        identifier,
        fullName,
        username,
        phone,
        contactEmail,
        referredByCode,
        emailStep,
        cooldownUntil: cooldownUntilRef.current
      });
    };
    persist();
    const onHidden = () => {
      if (document.visibilityState === "hidden") persist();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", persist);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", persist);
    };
  }, [open, mode, identifier, fullName, username, phone, contactEmail, referredByCode, emailStep]);

  useEffect(() => {
    if (initialReferralCode) {
      setReferredByCode(initialReferralCode.toUpperCase());
      if (!emailStep) {
        setMode("register");
      }
    }
  }, [initialReferralCode, emailStep]);

  useEffect(() => {
    if (cooldown <= 0) {
      cooldownUntilRef.current = 0;
      return;
    }
    if (cooldownUntilRef.current <= Date.now()) {
      cooldownUntilRef.current = Date.now() + cooldown * 1000;
    }
    const timer = setInterval(() => {
      const remaining = Math.ceil((cooldownUntilRef.current - Date.now()) / 1000);
      setCooldown(remaining > 0 ? remaining : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  if (!open) return null;

  const cleanUsernamePreview = username
    .trim()
    .toLowerCase()
    .replace(/@chuskify\.live$/, "")
    .replace(/@chuskify\.in$/, "")
    .replace(/@chaipecharcha\.in$/, "")
    .replace(/@idealy\.in$/, "")
    .replace(/[^a-z0-9._-]/g, "");

  const handleCloseModal = () => {
    clearAuthFlow();
    cooldownUntilRef.current = 0;
    setEmailStep(null);
    setOtpCode("");
    setCooldown(0);
    setShowPassword(false);
    setTilt({ rx: 0, ry: 0 });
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

  const handleCardMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-py * 6).toFixed(2)), ry: Number((px * 7).toFixed(2)) });
  };

  const handleCardLeave = () => {
    setTilt({ rx: 0, ry: 0 });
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
            bonusCoins: Number(res.emailVerify.bonusCoins ?? 0),
            welcomeOfferType: res.emailVerify.welcomeOfferType || "COINS_10",
            assignedCouponCode: res.emailVerify.assignedCouponCode || null,
            first20SlotNumber: res.emailVerify.first20SlotNumber || null,
            first20MinOrder: res.emailVerify.first20MinOrder || null,
            emailSent: res.emailVerify.emailSent,
            expiryMinutes: Math.max(1, Math.round((res.emailVerify.expirySeconds || 300) / 60))
          });
          reloadBootstrap?.(true)?.catch?.(() => void 0);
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
      cooldownUntilRef.current = 0;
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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/82 p-3 backdrop-blur-md sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Chuskify Account"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
    >
      <SnowfallLayer />

      <div className="relative z-10 my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[940px] flex-col overflow-hidden rounded-[28px] border border-[#D4AF37]/30 bg-[#0D0D10] text-[#F5F0E6] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85),0_0_0_1px_rgba(212,175,55,0.18)] sm:max-h-[92dvh] md:grid md:grid-cols-[400px_1fr] md:grid-rows-[minmax(0,1fr)]">
        {/* Metallic champagne gold hairline along top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#F0CA65] to-transparent"
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-3.5 right-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#15151A]/90 text-[#C2B89F] shadow-sm backdrop-blur-xs transition hover:bg-[#1F1B12] hover:text-[#F0CA65] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] md:bg-transparent md:shadow-none"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left 3D Obsidian & Gold Showcase Panel (Desktop) */}
        <aside
          onMouseMove={handleCardMove}
          onMouseLeave={handleCardLeave}
          className="relative hidden overflow-hidden bg-[#09090B] p-6 text-white md:flex md:flex-col md:justify-between"
          style={{ perspective: "1100px" }}
        >
          <div
            className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D4AF37]/25 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.85)] transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
              transformStyle: "preserve-3d"
            }}
          >
            {/* 3D Rendered Art */}
            <img
              src="/assets/chuskify/christmas-auth-3d.jpg"
              alt="Chuskify steaming cup"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
              draggable="false"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#09090B]/92 via-[#09090B]/35 to-[#09090B]/96"
            />
            <div
              aria-hidden="true"
              className="chuskify-holiday-glow pointer-events-none absolute top-16 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-[#D4AF37]/18 blur-3xl"
            />

            {/* Floating Top Logo Layer */}
            <div className="relative z-10 p-6" style={{ transform: "translateZ(26px)" }}>
              <ChuskifyWordmark variant="dark" className="h-8 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]" />
              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[#F0CA65]">
                <Snowflake className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Black &amp; Gold Signature Edition</span>
              </div>
              <h3 className="mt-2 font-display text-[26px] leading-tight font-bold tracking-tight text-[#F5F0E6] drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
                Warm kulhad sips &amp; refined midnight nights.
              </h3>
            </div>

            {/* Floating Bottom Benefits Layer */}
            <div
              className="relative z-10 space-y-2.5 border-t border-[#D4AF37]/20 bg-[#09090B]/70 p-5 backdrop-blur-md"
              style={{ transform: "translateZ(20px)" }}
            >
              <div className="flex items-center gap-2.5 text-xs text-[#F5F0E6]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span>Secure 6-digit Email OTP verification</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#F5F0E6]">
                <Coins className="h-4 w-4 shrink-0 text-[#F0CA65]" />
                <span>+10 Wallet Coins credited after verifying</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#F5F0E6]">
                <Clock3 className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span>Indore delivery · 10:00 PM – 4:00 AM</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#0D0D10] [-webkit-overflow-scrolling:touch]">
          {/* Mobile Banner */}
          <div className="relative flex h-32 shrink-0 items-end overflow-hidden bg-[#09090B] p-5 sm:h-36 md:hidden">
            <img
              src="/assets/chuskify/christmas-auth-3d.jpg"
              alt="Chuskify"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
              draggable="false"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0D0D10] via-[#09090B]/55 to-[#09090B]/65"
            />
            <div className="relative z-10 flex w-full items-center justify-between">
              <ChuskifyWordmark variant="dark" className="h-7 w-auto" />
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F0CA65]">
                <Snowflake className="h-3 w-3 text-[#D4AF37]" />
                Signature Edition
              </span>
            </div>
          </div>

          <div className="px-5 py-6 sm:px-9 sm:py-8">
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2B89F] transition hover:text-[#F0CA65]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>

                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F0CA65] via-[#D4AF37] to-[#B88E22] text-[#09090B] shadow-[0_6px_16px_-4px_rgba(212,175,55,0.45)]">
                    <Mail className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F5F0E6]">
                      Verify your email
                    </h2>
                    <p className="text-xs text-[#C2B89F]">
                      OTP sent to{" "}
                      <strong className="text-[#F0CA65]">{emailStep.maskedEmail}</strong>
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#C2B89F]">
                  {emailStep.welcomeOfferType === "FIRST20_COUPON" ? (
                    <>
                      Enter the 6-digit code (valid for {emailStep.expiryMinutes} minutes) to activate your account and
                      unlock{" "}
                      <strong className="text-[#F0CA65]">
                        {emailStep.assignedCouponCode || "FIRST20"} Coupon (Free Delivery on ₹{emailStep.first20MinOrder || 99}+)
                      </strong>
                      {emailStep.first20SlotNumber ? ` · Slot #${emailStep.first20SlotNumber}/20` : ""}.
                    </>
                  ) : (
                    <>
                      Enter the 6-digit code (valid for {emailStep.expiryMinutes} minutes) to activate your account and
                      unlock{" "}
                      <strong className="text-[#F0CA65]">
                        +{emailStep.bonusCoins || 10} Wallet Coins
                      </strong>
                      .
                    </>
                  )}
                </p>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-900/70 bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-red-200">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {successMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B170D] px-3.5 py-2.5 text-xs font-medium text-[#F0CA65]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[#F5F0E6]">
                      6-Digit Verification Code
                    </label>
                    <OtpDigitInput value={otpCode} onChange={setOtpCode} disabled={busy} />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || otpCode.replace(/\D/g, "").length !== 6}
                    className="chuskify-btn-3d flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] px-5 py-2.5 text-sm font-bold text-[#09090B] hover:from-[#F6D782] hover:to-[#C99B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D10] disabled:opacity-50"
                  >
                    {busy
                      ? "Verifying OTP..."
                      : emailStep.welcomeOfferType === "FIRST20_COUPON"
                        ? `Verify & Activate ${emailStep.assignedCouponCode || "FIRST20"}`
                        : `Verify & Claim +${emailStep.bonusCoins || 10} Coins`}
                  </button>
                </form>

                <div className="flex items-center justify-between border-t border-[#D4AF37]/20 pt-4 text-xs">
                  <span className="text-[#C2B89F]">Didn&apos;t get the email?</span>
                  <button
                    type="button"
                    disabled={busy || cooldown > 0}
                    onClick={handleResendEmailOtp}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#F0CA65] transition hover:text-white disabled:text-stone-500"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="pr-8">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F0E6] sm:text-[28px]">
                    {mode === "login"
                      ? "Welcome to Chuskify"
                      : mode === "register"
                        ? "Join Chuskify"
                        : "Reset your password"}
                  </h2>
                  <p className="mt-1 text-sm text-[#C2B89F]">
                    {mode === "login"
                      ? "Sign in with your email, username, or @chuskify.live ID."
                      : mode === "register"
                        ? first20Promo?.isOpen
                          ? `First 20 Offer: ${first20Promo.couponCode || "FIRST20"} — Free Delivery on ₹${first20Promo.minOrderSubtotal || 99}+ (${first20Promo.remainingSlots}/${first20Promo.maxUsers} slots left)`
                          : "Verify your email via OTP to unlock +10 Wallet Coins."
                        : "Enter your account ID and registered mobile to update your password."}
                  </p>
                </div>

                {/* 3D Segmented Mode Switcher */}
                {mode !== "reset" ? (
                  <div className="grid grid-cols-2 rounded-2xl border border-[#D4AF37]/20 bg-[#141418] p-1.5 shadow-inner">
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className={`min-h-[40px] rounded-xl px-4 text-sm font-semibold transition ${
                        mode === "login"
                          ? "bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] font-bold text-[#09090B] shadow-sm"
                          : "text-[#C2B89F] hover:text-white"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className={`min-h-[40px] rounded-xl px-4 text-sm font-semibold transition ${
                        mode === "register"
                          ? "bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] font-bold text-[#09090B] shadow-sm"
                          : "text-[#C2B89F] hover:text-white"
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2B89F] hover:text-[#F0CA65]"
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
                  <div className="flex items-start gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B170D] px-3.5 py-2.5 text-xs font-medium text-[#F0CA65]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {mode === "login" && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                          Email or Username
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
                          <input
                            type="text"
                            required
                            autoComplete="username"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            placeholder="you@gmail.com or rahul@chuskify.live"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#F5F0E6]">Password</label>
                          <button
                            type="button"
                            onClick={() => switchMode("reset")}
                            className="text-xs font-semibold text-[#F0CA65] hover:underline"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-[#C2B89F]/70 transition hover:text-[#F0CA65]"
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
                        <div className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B170D] px-3.5 py-2 text-xs font-semibold text-[#F0CA65]">
                          <Gift className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                          <span>
                            Referral code applied: <strong className="font-mono">{referredByCode}</strong>
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                            Full Name
                          </label>
                          <div className="relative">
                            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                          <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                            Mobile Number
                          </label>
                          <div className="relative">
                            <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                        <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                          <label className="text-xs font-semibold text-[#F5F0E6]">Username</label>
                          {cleanUsernamePreview && (
                            <span className="truncate font-mono text-[11px] font-medium text-[#F0CA65]">
                              {cleanUsernamePreview}@chuskify.live
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                          <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                            Password
                          </label>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                              className="absolute top-1/2 right-3 -translate-y-1/2 text-[#C2B89F]/70 transition hover:text-[#F0CA65]"
                            >
                              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                            Referral Code (Optional)
                          </label>
                          <div className="relative">
                            <Gift className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                        <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                          Email or @chuskify.live ID
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
                          <input
                            type="text"
                            required
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            placeholder="you@gmail.com or rahul@chuskify.live"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                          Registered Mobile Number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                        <label className="mb-1.5 block text-xs font-semibold text-[#F5F0E6]">
                          New Password
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C2B89F]/70" />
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
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-[#C2B89F]/70 transition hover:text-[#F0CA65]"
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
                    className="chuskify-btn-3d mt-2 flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] px-5 py-2.5 text-sm font-bold text-[#09090B] hover:from-[#F6D782] hover:to-[#C99B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D10] disabled:opacity-60"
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

                <p className="text-center text-xs text-[#C2B89F]">
                  {mode === "login" ? (
                    <>
                      New to Chuskify?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("register")}
                        className="font-semibold text-[#F0CA65] hover:underline"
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
                        className="font-semibold text-[#F0CA65] hover:underline"
                      >
                        Sign in
                      </button>
                    </>
                  ) : null}
                </p>

                <p className="text-center text-[11px] leading-relaxed text-[#C2B89F]/70">
                  By continuing, you agree to Chuskify&apos;s{" "}
                  <Link
                    to="/terms"
                    onClick={handleCloseModal}
                    className="font-semibold text-[#F0CA65] underline underline-offset-2 hover:text-white"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/refund-policy"
                    onClick={handleCloseModal}
                    className="font-semibold text-[#F0CA65] underline underline-offset-2 hover:text-white"
                  >
                    Refund Policy
                  </Link>
                  .
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { AuthModal, readSavedAuthFlow };

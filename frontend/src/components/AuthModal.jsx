import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Gift, MessageCircle, ShieldAlert, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
function AuthModal({ open, onClose, initialReferralCode }) {
  const { login, register, refreshMe, setUser } = useAuth();
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [country, setCountry] = useState("India");
  const [preferredLanguage, setPreferredLanguage] = useState("Hindi / English");
  const [referredByCode, setReferredByCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [whatsappStep, setWhatsappStep] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  useEffect(() => {
    if (initialReferralCode) {
      setReferredByCode(initialReferralCode.toUpperCase());
      setMode("register");
    }
  }, [initialReferralCode]);
  if (!open) return null;
  const cleanUsernamePreview = username.trim().toLowerCase().replace(/@chaipecharcha\.in$/, "").replace(/@idealy\.in$/, "").replace(/[^a-z0-9._-]/g, "");
  const handleCloseModal = () => {
    setWhatsappStep(null);
    setOtpCode("");
    setError("");
    setSuccessMsg("");
    onClose();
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
        const res = await register({
          fullName,
          username: cleanUsernamePreview,
          password,
          phone,
          contactEmail: contactEmail || void 0,
          country,
          preferredLanguage,
          referredByCode: referredByCode.trim() || void 0
        });
        if (res.whatsappVerify?.required) {
          setWhatsappStep({
            phone: res.whatsappVerify.phone,
            waLink: res.whatsappVerify.waLink,
            message: res.whatsappVerify.message,
            bonusCoins: res.whatsappVerify.bonusCoins,
            devCodePreview: res.whatsappVerify.devCodePreview
          });
          setOtpCode(res.whatsappVerify.devCodePreview || "");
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
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };
  const handleRequestNewWhatsappCode = async () => {
    if (!whatsappStep) return;
    setError("");
    setBusy(true);
    try {
      const res = await apiRequest("/api/auth/whatsapp/request", {
        method: "POST",
        body: JSON.stringify({ phone: whatsappStep.phone })
      });
      setWhatsappStep({
        phone: res.phone,
        waLink: res.waLink,
        message: res.message,
        bonusCoins: res.bonusCoins,
        devCodePreview: res.devCodePreview
      });
      if (res.devCodePreview) setOtpCode(res.devCodePreview);
      setSuccessMsg("Fresh WhatsApp verification code prepared.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send WhatsApp verification");
      await refreshMe();
    } finally {
      setBusy(false);
    }
  };
  const handleVerifyWhatsappOtp = async (e) => {
    e.preventDefault();
    if (!whatsappStep) return;
    setError("");
    setSuccessMsg("");
    setBusy(true);
    try {
      const res = await apiRequest("/api/auth/whatsapp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: whatsappStep.phone, code: otpCode.trim() })
      });
      setUser(res.user);
      setSuccessMsg(res.message);
      setTimeout(() => {
        handleCloseModal();
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
      await refreshMe();
    } finally {
      setBusy(false);
    }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-[#FAF7F2] p-6 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
        <button
    type="button"
    onClick={handleCloseModal}
    className="absolute top-4 right-4 rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
    aria-label="Close"
  >
          <X className="h-5 w-5" />
        </button>

        {whatsappStep ? <div className="space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <MessageCircle className="h-5 w-5" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                WhatsApp Mobile Verification
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
              Verify +91 {whatsappStep.phone} &amp; Earn +{whatsappStep.bonusCoins} Coins
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              Tap below to send your verification ping on WhatsApp, then enter the 6-digit code to unlock{" "}
              <strong>+{whatsappStep.bonusCoins} Tapri Wallet Coins</strong>. Fake or repeated invalid numbers incur a{" "}
              <strong>-1 Coin penalty</strong>.
            </p>

            {error && <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>}
            {successMsg && <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <a
    href={whatsappStep.waLink}
    target="_blank"
    rel="noopener noreferrer"
    className="btn-3d-bevel inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
  >
                <MessageCircle className="h-4 w-4" />
                Open WhatsApp Verification
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {whatsappStep.devCodePreview && <p className="mt-2 text-center font-mono text-[11px] text-emerald-900 dark:text-emerald-200">
                  Verification Code Preview: <strong>{whatsappStep.devCodePreview}</strong>
                </p>}
            </div>

            <form onSubmit={handleVerifyWhatsappOtp} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Enter 6-Digit WhatsApp Code
                </label>
                <input
    type="text"
    required
    maxLength={6}
    value={otpCode}
    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
    placeholder="6-digit code"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm tracking-widest dark:border-stone-700 dark:bg-stone-950"
  />
              </div>

              <button
    type="submit"
    disabled={busy}
    className="btn-3d-bevel w-full rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
  >
                {busy ? "Verifying..." : `Verify & Claim +${whatsappStep.bonusCoins} Coins`}
              </button>
            </form>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
    type="button"
    disabled={busy}
    onClick={handleRequestNewWhatsappCode}
    className="font-semibold text-amber-700 hover:underline dark:text-amber-400"
  >
                Regenerate WhatsApp Link
              </button>
              <button
    type="button"
    onClick={handleCloseModal}
    className="font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
  >
                Verify later in Wallet
              </button>
            </div>
          </div> : <>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
              {mode === "login" ? "Sign In to Chai Pe Charcha" : mode === "register" ? "Claim Your @chaipecharcha.in ID" : "Reset Password"}
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {mode === "register" ? "Verify your WhatsApp mobile after signup to unlock +10 Wallet Coins." : "Access late-night orders, Wallet coins, Idea Arena, and agreements."}
            </p>

            <div className="mt-4 flex gap-2 border-b border-stone-200 pb-3 dark:border-stone-800">
              {["login", "register", "reset"].map((tab) => <button
    key={tab}
    type="button"
    onClick={() => {
      setMode(tab);
      setError("");
      setSuccessMsg("");
    }}
    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${mode === tab ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "text-stone-600 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"}`}
  >
                  {tab === "login" ? "Sign In" : tab === "register" ? "Create Account" : "Forgot Password"}
                </button>)}
            </div>

            {error && <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                {error}
              </div>}
            {successMsg && <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {successMsg}
              </div>}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === "login" && <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Username or @chaipecharcha.in ID
                    </label>
                    <input
    type="text"
    required
    value={identifier}
    onChange={(e) => setIdentifier(e.target.value)}
    placeholder="rahul or rahul@chaipecharcha.in"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Password</label>
                    <input
    type="password"
    required
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    placeholder="Enter password"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  />
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5 text-xs text-stone-600 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400">
                    <span className="font-semibold text-stone-800 dark:text-stone-200">Demo Member:</span>{" "}
                    <button
    type="button"
    onClick={() => {
      setIdentifier("rahul@chaipecharcha.in");
      setPassword("Chai@2026");
    }}
    className="font-mono underline hover:text-amber-700"
  >
                      rahul@chaipecharcha.in / Chai@2026
                    </button>
                  </div>
                </>}

              {mode === "register" && <>
                  {referredByCode && <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <Gift className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Referral Code Applied: <strong className="font-mono">{referredByCode}</strong></span>
                    </div>}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Full Name</label>
                      <input
    type="text"
    required
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
    placeholder="Priya Deshmukh"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">10-Digit Phone</label>
                      <input
    type="tel"
    required
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    placeholder="9826012345"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Choose Username
                    </label>
                    <input
    type="text"
    required
    value={username}
    onChange={(e) => setUsername(e.target.value)}
    placeholder="priyabuilds"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    {cleanUsernamePreview && <p className="mt-1 font-mono text-[11px] text-amber-800 dark:text-amber-400">
                        Your ID: {cleanUsernamePreview}@chaipecharcha.in
                      </p>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Password</label>
                      <input
    type="password"
    required
    minLength={6}
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                        Referral Code
                      </label>
                      <input
    type="text"
    value={referredByCode}
    onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
    placeholder="RAHUL40"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm uppercase dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Country</label>
                      <input
    type="text"
    value={country}
    onChange={(e) => setCountry(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Language</label>
                      <input
    type="text"
    value={preferredLanguage}
    onChange={(e) => setPreferredLanguage(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Backup Email (Optional)
                    </label>
                    <input
    type="email"
    value={contactEmail}
    onChange={(e) => setContactEmail(e.target.value)}
    placeholder="Optional recovery contact"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                  </div>
                </>}

              {mode === "reset" && <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Your @chaipecharcha.in ID
                    </label>
                    <input
    type="text"
    required
    value={identifier}
    onChange={(e) => setIdentifier(e.target.value)}
    placeholder="rahul@chaipecharcha.in"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Registered Phone
                    </label>
                    <input
    type="tel"
    required
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    placeholder="9826011223"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                      New Password
                    </label>
                    <input
    type="password"
    required
    minLength={6}
    value={newPassword}
    onChange={(e) => setNewPassword(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
                  </div>
                </>}

              <button
    type="submit"
    disabled={busy}
    className="btn-3d-bevel w-full rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
  >
                {busy ? "Please wait..." : mode === "login" ? "Sign In" : mode === "register" ? "Create @chaipecharcha.in Account (+10 Coins)" : "Reset Password"}
              </button>
            </form>
          </>}
      </div>
    </div>;
}
export {
  AuthModal
};

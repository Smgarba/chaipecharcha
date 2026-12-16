import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  QrCode,
  Sparkles,
  Wallet,
  X
} from "lucide-react";
import heroKulhadChaiImg from "../assets/images/hero_kulhad_chai_1796997193832.jpg";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
function WalletModal({ open, onClose, onOpenAuth }) {
  const { user, setUser, refreshMe } = useAuth();
  const [qrUrl, setQrUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [maskCardNumber, setMaskCardNumber] = useState(false);
  const [waPhone, setWaPhone] = useState("");
  const [waLink, setWaLink] = useState("");
  const [waCode, setWaCode] = useState("");
  const [devCodePreview, setDevCodePreview] = useState("");
  const [waBusy, setWaBusy] = useState(false);
  const [waMsg, setWaMsg] = useState("");
  const [waError, setWaError] = useState("");
  useEffect(() => {
    if (user?.phone) setWaPhone(user.phone);
  }, [user?.phone]);
  useEffect(() => {
    if (!open || !user?.walletUpiId) return;
    const uri = `upi://pay?pa=${encodeURIComponent(user.walletUpiId)}&pn=${encodeURIComponent(
      user.fullName
    )}&cu=INR&tn=${encodeURIComponent("Chai Pe Charcha Wallet")}`;
    QRCode.toDataURL(uri, { width: 180, margin: 2 }).then(setQrUrl).catch(() => setQrUrl(""));
  }, [open, user?.walletUpiId, user?.fullName]);
  if (!open) return null;
  const copyWalletUpi = () => {
    if (!user?.walletUpiId) return;
    navigator.clipboard?.writeText(user.walletUpiId).catch(() => void 0);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2e3);
  };
  const rawCardNumber = String(user?.loyaltyCardNumber || "").trim();
  const formattedCardNumber = rawCardNumber
    ? rawCardNumber.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim()
    : "5241 8900 0000 0000";
  const maskedCardDisplay = formattedCardNumber.replace(
    /^(\d{4})\s+(\d{4})\s+(\d{4})\s+(\d{4})$/,
    "$1 •••• •••• $4"
  );
  const copyCardNumber = () => {
    if (!formattedCardNumber) return;
    navigator.clipboard?.writeText(formattedCardNumber).catch(() => void 0);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2e3);
  };
  const cardHolderName = (user?.fullName || user?.username || "TAPRI MEMBER").toUpperCase();
  const cardValidThru = user?.loyaltyCardExpiry || "11/31";
  const memberTierLabel = (user?.walletCoins ?? 0) >= 100 || user?.phoneVerified ? "ROYAL MEMBER" : (user?.walletCoins ?? 0) >= 40 ? "GOLD MEMBER" : "TAPRI MEMBER";
  const handleRequestWhatsapp = async () => {
    setWaError("");
    setWaMsg("");
    setWaBusy(true);
    try {
      const res = await apiRequest("/api/auth/whatsapp/request", {
        method: "POST",
        body: JSON.stringify({ phone: waPhone })
      });
      setWaLink(res.waLink);
      setDevCodePreview(res.devCodePreview || "");
      if (res.devCodePreview) setWaCode(res.devCodePreview);
      setWaMsg("WhatsApp verification link generated. Send ping & verify code below.");
    } catch (err) {
      setWaError(err instanceof Error ? err.message : "Unable to prepare verification");
      await refreshMe();
    } finally {
      setWaBusy(false);
    }
  };
  const handleVerifyWhatsapp = async () => {
    if (!waCode.trim()) return;
    setWaError("");
    setWaMsg("");
    setWaBusy(true);
    try {
      const res = await apiRequest("/api/auth/whatsapp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: waPhone, code: waCode.trim() })
      });
      setUser(res.user);
      setWaMsg(res.message);
      setWaLink("");
      setWaCode("");
    } catch (err) {
      setWaError(err instanceof Error ? err.message : "Verification failed");
      await refreshMe();
    } finally {
      setWaBusy(false);
    }
  };
  const isNegative = (user?.walletCoins ?? 0) < 0;
  const remainingUpiToUnlock = Math.max(0, 2 - (user?.prepaidOrdersSinceCodBlock || 0));
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-stone-200 bg-[#FAF7F2] shadow-2xl dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-200 bg-gradient-to-r from-amber-800 via-amber-700 to-stone-900 px-5 py-4 text-white dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <Wallet className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Tapri Real-Time Wallet</h2>
              <p className="text-[11px] text-amber-100">1 Coin = ₹1 · Max 50 Coins redeemable per order</p>
            </div>
          </div>
          <button
    type="button"
    onClick={onClose}
    className="rounded-lg p-1.5 text-white/80 hover:bg-white/15"
    aria-label="Close Wallet"
  >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? <div className="space-y-3 p-6 text-center">
            <Coins className="mx-auto h-10 w-10 text-amber-700" />
            <h3 className="font-display text-xl font-bold">Sign in to Unlock Your Tapri Wallet</h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Earn +10 Coins on WhatsApp mobile verification, 40 Coins when 2 friends join via your referral link, plus cashback coupon credits!
            </p>
            <button
    type="button"
    onClick={() => {
      onClose();
      onOpenAuth();
    }}
    className="btn-3d-bevel rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-800"
  >
              Sign In / Create @chaipecharcha.in ID
            </button>
          </div> : <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {
    /* Website Loyalty Debit Card */
  }
            <div className="space-y-2">
              <div className="relative aspect-[1.586/1] w-full overflow-hidden rounded-[20px] border border-[#D4AF37]/65 bg-gradient-to-br from-[#161B25] via-[#10151E] to-[#080B11] text-white shadow-[0_20px_45px_-15px_rgba(12,10,9,0.75)] select-none">
                {/* Right-side warm Indori Rajwada + Kulhad Chai backdrop */}
                <img
    src={heroKulhadChaiImg}
    alt="Chai Pe Charcha Kulhad Chai"
    className="pointer-events-none absolute top-0 right-0 h-full w-[58%] object-cover object-center opacity-75 mix-blend-lighten"
  />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#10151E] via-[#10151E]/85 via-50% to-transparent" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090C12]/90 via-transparent to-[#141A24]/60" />

                {/* Sweeping gold wave curves & ornate corner filigree SVG */}
                <svg
    viewBox="0 0 640 404"
    className="pointer-events-none absolute inset-0 h-full w-full"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
                  <defs>
                    <linearGradient id="cpcGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F5E199" />
                      <stop offset="45%" stopColor="#D4AF37" />
                      <stop offset="100%" stopColor="#9D7621" />
                    </linearGradient>
                    <linearGradient id="cpcGoldWave" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.06" />
                      <stop offset="50%" stopColor="#E9C86B" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#9B7220" stopOpacity="0.08" />
                    </linearGradient>
                  </defs>
                  {/* Golden sweeping ribbons */}
                  <path d="M275,-6 C355,95 362,255 315,410 L338,410 C385,255 376,92 298,-6 Z" fill="url(#cpcGoldWave)" />
                  <path d="M312,-6 C380,105 385,255 335,410" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.8" strokeOpacity="0.7" />
                  <path d="M0,192 C110,165 215,172 340,210 C220,185 110,188 0,214 Z" fill="url(#cpcGoldWave)" />
                  <path d="M0,204 C112,178 218,184 342,216" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.3" strokeOpacity="0.55" />

                  {/* Inner ornate filigree border */}
                  <rect x="14" y="14" width="612" height="376" rx="14" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.2" strokeOpacity="0.65" />
                  <rect x="19" y="19" width="602" height="366" rx="11" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="0.65" strokeOpacity="0.4" />

                  {/* Corner floral filigree accents */}
                  <path d="M14,52 C28,52 38,42 38,28 C38,20 30,18 26,24 C22,30 30,36 35,32 M52,14 C52,28 42,38 28,38" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.4" strokeOpacity="0.78" />
                  <path d="M626,52 C612,52 602,42 602,28 C602,20 610,18 614,24 C618,30 610,36 605,32 M588,14 C588,28 598,38 612,38" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.4" strokeOpacity="0.78" />
                  <path d="M14,352 C28,352 38,362 38,376 C38,384 30,386 26,380 C22,374 30,368 35,372 M52,390 C52,376 42,366 28,366" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.4" strokeOpacity="0.78" />
                  <path d="M626,352 C612,352 602,362 602,376 C602,384 610,386 614,380 C618,374 610,368 605,372 M588,390 C588,376 598,366 612,366" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.4" strokeOpacity="0.78" />

                  {/* Rajwada golden architectural glow silhouette behind kulhad */}
                  <g opacity="0.28" fill="url(#cpcGoldStroke)">
                    <path d="M398,215 L398,132 L416,132 L416,112 L430,112 L430,96 L444,96 L444,72 L456,56 L468,72 L468,96 L496,96 L496,76 L510,58 L524,76 L524,104 L554,104 L554,126 L584,126 L584,215 Z" />
                  </g>
                </svg>

                {/* Card content */}
                <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
                  {/* Top Row: Website Loyalty Debit + Brand + NFC waves */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#E5C158] sm:text-[10px]">
                        WEBSITE LOYALTY DEBIT
                      </p>
                      <h3 className="mt-0.5 font-display text-2xl leading-[0.95] font-bold italic tracking-tight text-transparent bg-gradient-to-b from-[#FCE9A2] via-[#E5C158] to-[#B5892E] bg-clip-text drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] sm:text-[28px]">
                        Chai Pe
                        <br />
                        Charcha
                      </h3>
                    </div>

                    {/* Contactless NFC Icon */}
                    <svg viewBox="0 0 32 32" className="mt-1 mr-1 h-7 w-7 text-[#E5C158]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M9 11.5a7.5 7.5 0 0 1 0 9" />
                      <path d="M14 8.5a11.5 11.5 0 0 1 0 15" />
                      <path d="M19 5.5a15.5 15.5 0 0 1 0 21" />
                    </svg>
                  </div>

                  {/* Middle Row: EMV Gold Chip + Embossed Card Number */}
                  <div className="my-auto space-y-2.5">
                    <div className="flex items-center justify-between">
                      {/* Metallic Gold EMV Chip */}
                      <div className="relative h-8 w-11 overflow-hidden rounded-md border border-[#F5E199]/80 bg-gradient-to-br from-[#F3D87F] via-[#CFA43A] to-[#98711D] shadow-inner sm:h-9 sm:w-12">
                        <svg viewBox="0 0 48 36" className="h-full w-full" fill="none" stroke="#5A400D" strokeWidth="1.25" aria-hidden="true">
                          <rect x="2" y="2" width="44" height="32" rx="4" strokeOpacity="0.45" />
                          <path d="M2,13 H16 M2,23 H16 M32,13 H46 M32,23 H46 M16,6 V30 M32,6 V30 M16,18 H32" strokeOpacity="0.72" />
                        </svg>
                      </div>
                    </div>

                    {/* Embossed 16-digit Unique Card Number */}
                    <div className="flex items-center gap-2">
                      <p
    data-testid="loyalty-card-number"
    className="font-mono text-base font-bold tracking-[0.16em] text-stone-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] sm:text-xl"
  >
                        {maskCardNumber ? maskedCardDisplay : formattedCardNumber}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Row: Valid Thru + User Name & Tier + Dual Gold Debit Badge */}
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex items-center gap-2">
                        <span className="text-[7px] leading-[1.1] font-semibold uppercase tracking-wider text-[#E5C158]/85 sm:text-[8px]">
                          VALID
                          <br />
                          THRU
                        </span>
                        <span className="font-mono text-xs font-bold tracking-wider text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] sm:text-sm">
                          {cardValidThru}
                        </span>
                      </div>
                      <p
    data-testid="loyalty-card-holder"
    className="truncate text-xs font-bold uppercase tracking-[0.14em] text-stone-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] sm:text-sm"
  >
                        {cardHolderName}
                      </p>
                      <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#E5C158] sm:text-[10px]">
                        {memberTierLabel}
                      </p>
                    </div>

                    {/* Bottom-right Dual Gold Circle Debit Card Mark */}
                    <div className="flex shrink-0 flex-col items-center">
                      <div className="relative flex items-center">
                        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#FCE9A2] via-[#D4AF37] to-[#8C6618] shadow-md ring-1 ring-[#F5E199]/50" />
                        <div className="-ml-3 h-7 w-7 rounded-full bg-gradient-to-br from-[#F3D87F]/90 via-[#C89F31]/90 to-[#7A5712]/90 shadow-md ring-1 ring-[#F5E199]/50" />
                        <span className="absolute inset-0 flex items-center justify-center font-display text-[9px] font-black tracking-tight text-stone-950">
                          ITN Pay
                        </span>
                      </div>
                      <span className="mt-0.5 text-[7px] font-bold uppercase tracking-[0.18em] text-[#E5C158]">
                        DEBIT CARD
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card quick actions bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-[11px] dark:border-stone-800 dark:bg-stone-950">
                <span className="inline-flex items-center gap-1.5 font-medium text-stone-600 dark:text-stone-400">
                  <CreditCard className="h-3.5 w-3.5 text-amber-700" />
                  Personal card issued for <strong className="text-stone-900 dark:text-stone-100">{user.fullName}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
    type="button"
    onClick={() => setMaskCardNumber((v) => !v)}
    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
  >
                    {maskCardNumber ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {maskCardNumber ? "Show" : "Hide"}
                  </button>
                  <button
    type="button"
    onClick={copyCardNumber}
    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
  >
                    {copiedCard ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copiedCard ? "Copied" : "Copy Card #"}
                  </button>
                </div>
              </div>
            </div>

            {
    /* Balance Card */
  }
            <div
    className={`rounded-2xl border-2 p-4 shadow-sm ${isNegative ? "border-red-300 bg-gradient-to-br from-red-50 to-white dark:border-red-900 dark:from-red-950/40 dark:to-stone-950" : "border-amber-300 bg-gradient-to-br from-amber-50 to-white dark:border-amber-800 dark:from-amber-950/40 dark:to-stone-950"}`}
  >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Available Wallet Balance
                  </p>
                  <p
    className={`mt-1 flex items-center gap-2 font-mono text-3xl font-bold tabular-nums ${isNegative ? "text-red-700 dark:text-red-400" : "text-stone-900 dark:text-white"}`}
  >
                    <Coins className={`h-6 w-6 ${isNegative ? "text-red-600" : "text-amber-600"}`} />
                    {user.walletCoins}{" "}
                    <span className="text-sm font-semibold text-stone-500">
                      Coins ({isNegative ? `-\u20B9${Math.abs(user.walletCoins)}` : `\u20B9${user.walletCoins}`})
                    </span>
                  </p>
                </div>
                <div className="text-right text-[11px]">
                  <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {Math.max(0, Math.floor(user.walletCoins / 20))} Free Chais
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-600 dark:text-stone-400">
                <span>Max 50 Coins usable per order</span>
                <span aria-hidden="true">·</span>
                <span>
                  {user.phoneVerified ? "WhatsApp Verified" : "Mobile Unverified"}
                </span>
                {(user.penaltyPoints ?? 0) > 0 && <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-red-700 dark:text-red-400">
                      Penalty Pts: {user.penaltyPoints}
                    </span>
                  </>}
              </div>

              {isNegative && <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-100/70 p-2.5 text-[11px] font-medium text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>
                    Negative wallet balance of ₹{Math.abs(user.walletCoins)} will be carried forward and settled automatically on your next order checkout.
                  </span>
                </div>}

              {user.codBlocked && <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-100/70 p-2.5 text-[11px] font-medium text-amber-950 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                  <span>
                    COD Disabled after {user.codCancelCount || 2} COD cancellations. Complete {remainingUpiToUnlock} more prepaid UPI order(s) to re-enable COD.
                  </span>
                </div>}
            </div>

            {
    /* WhatsApp Verification Card if not verified */
  }
            {!user.phoneVerified && <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <MessageCircle className="h-4 w-4 text-emerald-700" />
                  Verify Mobile on WhatsApp &amp; Claim +10 Coins
                </div>
                <p className="mt-1 text-[11px] text-emerald-800/90 dark:text-emerald-300">
                  Fake or invalid phone numbers incur a -1 Coin wallet penalty.
                </p>

                {waError && <p className="mt-2 text-[11px] font-semibold text-red-700">{waError}</p>}
                {waMsg && <p className="mt-2 text-[11px] font-semibold text-emerald-800">{waMsg}</p>}

                <div className="mt-2.5 flex gap-2">
                  <input
    type="tel"
    value={waPhone}
    onChange={(e) => setWaPhone(e.target.value)}
    placeholder="10-digit WhatsApp mobile"
    className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs dark:border-emerald-800 dark:bg-stone-950"
  />
                  <button
    type="button"
    disabled={waBusy}
    onClick={handleRequestWhatsapp}
    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
  >
                    {waLink ? "Refresh" : "Send Code"}
                  </button>
                </div>

                {waLink && <div className="mt-2.5 space-y-2">
                    <a
    href={waLink}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:bg-stone-900 dark:text-emerald-300"
  >
                      Open WhatsApp Ping
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {devCodePreview && <p className="font-mono text-[11px] text-emerald-900 dark:text-emerald-200">
                        Code: <strong>{devCodePreview}</strong>
                      </p>}
                    <div className="flex gap-2">
                      <input
    type="text"
    maxLength={6}
    value={waCode}
    onChange={(e) => setWaCode(e.target.value.replace(/\D/g, ""))}
    placeholder="6-digit OTP"
    className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                      <button
    type="button"
    disabled={waBusy}
    onClick={handleVerifyWhatsapp}
    className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
  >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verify
                      </button>
                    </div>
                  </div>}
              </div>}

            {
    /* Unique Wallet UPI & QR */
  }
            <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-950">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-stone-200">
                  <QrCode className="h-4 w-4 text-amber-700" />
                  Your Unique Wallet UPI ID
                </span>
                <button
    type="button"
    onClick={copyWalletUpi}
    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
  >
                  {copiedUpi ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedUpi ? "Copied" : "Copy UPI"}
                </button>
              </div>
              <p className="mt-1.5 rounded-lg bg-stone-100 px-3 py-2 font-mono text-xs font-bold text-amber-900 dark:bg-stone-900 dark:text-amber-300">
                {user.walletUpiId}
              </p>
              {qrUrl && <div className="mt-3 flex items-center gap-3">
                  <img src={qrUrl} alt="Wallet UPI QR" className="h-24 w-24 rounded-xl border border-stone-200 p-1" />
                  <p className="text-[11px] leading-relaxed text-stone-500">
                    Share this personal Tapri Wallet UPI QR or ID for instant wallet top-ups, team settlements, and cashback credits.
                  </p>
                </div>}
            </div>

            {
    /* Wallet Ledger */
  }
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Recent Wallet Activity
              </h3>
              <div className="mt-2 space-y-2">
                {!user.walletHistory || user.walletHistory.length === 0 ? <p className="rounded-xl border border-stone-200 bg-white p-4 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    No transactions yet. Verify WhatsApp (+10), refer 2 friends (+40), or apply a CASHBACK coupon!
                  </p> : user.walletHistory.slice(0, 12).map((tx) => <div
    key={tx.id}
    className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs dark:border-stone-800 dark:bg-stone-950"
  >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-semibold text-stone-800 dark:text-stone-200">{tx.reason}</p>
                        <p className="text-[10px] text-stone-400">
                          {new Date(tx.at).toLocaleString()}
                        </p>
                      </div>
                      <span
    className={`shrink-0 font-mono font-bold tabular-nums ${tx.amount >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}
  >
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} Coins
                      </span>
                    </div>)}
              </div>
            </div>
          </div>}
      </div>
    </div>;
}
export {
  WalletModal
};

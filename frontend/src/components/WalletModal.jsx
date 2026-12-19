import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Lock,
  MessageCircle,
  QrCode,
  Sparkles,
  Wallet,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
import { RewardsTabPanel } from "./RewardsTabPanel.jsx";
function WalletModal({ open, initialTab = "wallet", onClose, onOpenAuth }) {
  const { user, setUser, refreshMe } = useAuth();
  const [qrUrl, setQrUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [maskCardNumber, setMaskCardNumber] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [activeTab, setActiveTab] = useState("wallet");
  const [rewardsBadge, setRewardsBadge] = useState(0);
  const [waPhone, setWaPhone] = useState("");
  const [waLink, setWaLink] = useState("");
  const [waCode, setWaCode] = useState("");
  const [devCodePreview, setDevCodePreview] = useState("");
  const [waBusy, setWaBusy] = useState(false);
  const [waMsg, setWaMsg] = useState("");
  const [waError, setWaError] = useState("");
  useEffect(() => {
    if (!open) {
      setShowDetails(false);
      setActiveTab("wallet");
    } else if (initialTab === "rewards") {
      setShowDetails(true);
      setActiveTab("rewards");
    } else {
      setActiveTab("wallet");
    }
  }, [open, initialTab]);
  useEffect(() => {
    if (!open || !user) return;
    apiRequest("/api/campaign/me")
      .then((res) => setRewardsBadge(res?.badgeCount || 0))
      .catch(() => void 0);
  }, [open, user]);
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
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-3 backdrop-blur-sm sm:p-4">
      <div
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF7F2] shadow-2xl transition-all duration-200 sm:rounded-3xl dark:border-stone-800 dark:bg-stone-900 ${showDetails || !user ? "max-w-lg" : "max-w-[440px] sm:max-w-[480px]"}`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 bg-gradient-to-r from-amber-800 via-amber-700 to-stone-900 px-3.5 py-2.5 text-white sm:px-5 sm:py-3.5 dark:border-stone-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
              <Wallet className="h-4 w-4 text-amber-200 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold sm:text-lg">Tapri Real-Time Wallet</h2>
              <p className="truncate text-[10px] text-amber-100 sm:text-[11px]">
                {showDetails ? "1 Coin = ₹1 · Max 50 Coins redeemable per order" : "Tap card to view balance & wallet details"}
              </p>
            </div>
          </div>
          <button
    type="button"
    onClick={onClose}
    className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-white/85 hover:bg-white/15 sm:min-h-[44px] sm:min-w-[44px]"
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
          </div> : <div className="flex-1 space-y-3.5 overflow-x-hidden overflow-y-auto p-3 sm:space-y-4 sm:p-5">
            {
    /* Website Loyalty Debit Card — Clickable Card-First View */
  }
            <div className="space-y-2.5">
              <div
                role="button"
                tabIndex={0}
                aria-expanded={showDetails}
                aria-label={showDetails ? "Hide wallet details" : "Show wallet details"}
                onClick={() => setShowDetails((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setShowDetails((v) => !v);
                  }
                }}
                className="group relative aspect-[1.586/1] min-h-[196px] w-full cursor-pointer overflow-hidden rounded-2xl border border-[#D4AF37]/70 bg-gradient-to-br from-[#141820] via-[#0D1118] to-[#07090E] text-white shadow-[0_22px_48px_-14px_rgba(12,10,9,0.8)] transition-transform duration-200 select-none hover:border-[#F2CE6B] active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:min-h-[252px] sm:rounded-[20px]"
              >
                {/* Ambient warm golden glow localized on the right behind Rajwada & cup */}
                <div
    className="pointer-events-none absolute inset-0"
    style={{
      background:
        "radial-gradient(circle at 76% 52%, rgba(212, 175, 55, 0.24) 0%, rgba(160, 96, 26, 0.1) 34%, transparent 64%)"
    }}
  />

                {/* Bespoke Translucent Gold Filigree, Rajwada Palace & Sculpted Steaming Kulhad SVG */}
                <svg
    viewBox="0 0 640 404"
    className="pointer-events-none absolute inset-0 h-full w-full"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
                  <defs>
                    <linearGradient id="cpcGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFF0B8" />
                      <stop offset="45%" stopColor="#DFB64A" />
                      <stop offset="100%" stopColor="#9A711D" />
                    </linearGradient>
                    <linearGradient id="cpcGoldWave" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#DFB64A" stopOpacity="0.05" />
                      <stop offset="50%" stopColor="#F4D47A" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#9A711D" stopOpacity="0.07" />
                    </linearGradient>
                    <linearGradient id="cpcPalaceGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFE69A" stopOpacity="0.62" />
                      <stop offset="65%" stopColor="#D79E33" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#6D4310" stopOpacity="0.06" />
                    </linearGradient>
                    <linearGradient id="cpcKulhadBody" x1="0%" y1="0%" x2="100%" y2="15%">
                      <stop offset="0%" stopColor="#D97E4B" stopOpacity="0.86" />
                      <stop offset="35%" stopColor="#B8562A" stopOpacity="0.88" />
                      <stop offset="78%" stopColor="#7C3216" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#521D0B" stopOpacity="0.92" />
                    </linearGradient>
                    <linearGradient id="cpcKulhadRim" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ECA071" stopOpacity="0.9" />
                      <stop offset="50%" stopColor="#C86A3B" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#7D3317" stopOpacity="0.92" />
                    </linearGradient>
                    <radialGradient id="cpcChaiLiquid" cx="46%" cy="48%" r="55%">
                      <stop offset="0%" stopColor="#FFF0C9" stopOpacity="0.95" />
                      <stop offset="45%" stopColor="#E6B26B" stopOpacity="0.92" />
                      <stop offset="85%" stopColor="#B4672A" stopOpacity="0.92" />
                      <stop offset="100%" stopColor="#7D3E16" stopOpacity="0.94" />
                    </radialGradient>
                    <linearGradient id="cpcSteam" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#FFF6DF" stopOpacity="0.58" />
                      <stop offset="55%" stopColor="#F8DE9B" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id="cpcCupTableGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#F2B857" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#0A0E16" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Golden Rajwada architectural dome skyline on right */}
                  <g fill="url(#cpcPalaceGlow)">
                    <path d="M358,236 L358,154 L374,154 L374,132 L388,132 L388,112 L404,112 L404,88 L414,72 L424,88 L424,112 L448,112 L448,80 L466,54 L484,80 L484,112 L512,112 L512,86 L524,68 L536,86 L536,118 L560,118 L560,142 L592,142 L592,236 Z" />
                  </g>
                  {/* Lit palace window highlights */}
                  <g fill="#FFF2BA" fillOpacity="0.46">
                    <rect x="408" y="130" width="8" height="14" rx="4" />
                    <rect x="424" y="130" width="8" height="14" rx="4" />
                    <rect x="454" y="106" width="9" height="18" rx="4.5" />
                    <rect x="469" y="106" width="9" height="18" rx="4.5" />
                    <rect x="518" y="122" width="8" height="15" rx="4" />
                    <rect x="404" y="164" width="10" height="18" rx="5" />
                    <rect x="424" y="164" width="10" height="18" rx="5" />
                    <rect x="444" y="164" width="10" height="18" rx="5" />
                    <rect x="504" y="164" width="10" height="18" rx="5" />
                    <rect x="524" y="164" width="10" height="18" rx="5" />
                  </g>

                  {/* Soft golden shimmer water reflection & table glow */}
                  <ellipse cx="484" cy="306" rx="115" ry="22" fill="url(#cpcCupTableGlow)" />
                  <path d="M350,256 H598 M372,265 H582 M392,274 H568" stroke="#F4D078" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="16 10" />

                  {/* Golden sweeping translucent ribbons */}
                  <path d="M278,-8 C356,96 364,256 316,412 L342,412 C390,256 380,94 302,-8 Z" fill="url(#cpcGoldWave)" />
                  <path d="M314,-8 C382,106 388,256 336,412" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.6" strokeOpacity="0.65" />
                  <path d="M0,186 C112,160 220,168 348,208 C224,182 112,184 0,208 Z" fill="url(#cpcGoldWave)" />
                  <path d="M0,198 C114,172 222,180 350,214" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.2" strokeOpacity="0.52" />

                  {/* Rising translucent chai steam wisps */}
                  <g fill="none" stroke="url(#cpcSteam)" strokeLinecap="round">
                    <path d="M472,180 C454,148 486,120 468,86 C455,62 478,42 470,18" strokeWidth="7" strokeOpacity="0.72" />
                    <path d="M494,176 C512,144 484,116 502,82 C514,60 492,40 498,16" strokeWidth="5.5" strokeOpacity="0.62" />
                    <path d="M482,184 C478,142 504,116 486,74 C474,48 494,30 484,8" strokeWidth="4" strokeOpacity="0.5" />
                  </g>

                  {/* Sculpted Terracotta Fluted Kulhad Chai Cup (neatly positioned above ITN Pay badge) */}
                  <g transform="translate(422, 166)" opacity="0.93">
                    {/* Soft translucent shadow underneath kulhad */}
                    <ellipse cx="62" cy="134" rx="46" ry="10" fill="#07090F" fillOpacity="0.55" />
                    {/* Tapered clay kulhad body */}
                    <path
    d="M12,24 C10,20 114,20 112,24 L94,126 C92,135 32,135 30,126 Z"
    fill="url(#cpcKulhadBody)"
    stroke="#F1AC7D"
    strokeOpacity="0.45"
    strokeWidth="1.2"
  />
                    {/* Hand-thrown terracotta ribs / flutes */}
                    <g stroke="#5D210B" strokeOpacity="0.48" strokeWidth="2.1" fill="none">
                      <path d="M26,38 L37,125" />
                      <path d="M39,40 L46,128" />
                      <path d="M53,41 L55,129" />
                      <path d="M68,41 L66,129" />
                      <path d="M82,40 L76,128" />
                      <path d="M96,38 L86,125" />
                    </g>
                    {/* Subtle warm clay highlight stripes */}
                    <g stroke="#F7BE93" strokeOpacity="0.22" strokeWidth="1.4" fill="none">
                      <path d="M22,36 L34,122" />
                      <path d="M46,41 L51,128" />
                      <path d="M75,41 L71,128" />
                    </g>
                    {/* Kulhad horizontal hand-ring grooves near rim & base */}
                    <path d="M14,34 C38,42 86,42 110,34" fill="none" stroke="#6B2810" strokeOpacity="0.5" strokeWidth="1.6" />
                    <path d="M28,118 C46,123 78,123 96,118" fill="none" stroke="#531C0A" strokeOpacity="0.5" strokeWidth="1.5" />

                    {/* Top Clay Rim */}
                    <ellipse cx="62" cy="22" rx="51" ry="15" fill="url(#cpcKulhadRim)" stroke="#F8C89E" strokeOpacity="0.58" strokeWidth="1.2" />
                    {/* Chai liquid inside kulhad */}
                    <ellipse cx="62" cy="23" rx="44" ry="11.5" fill="url(#cpcChaiLiquid)" />
                    {/* Frothy chai foam crescent & bubbles */}
                    <ellipse cx="55" cy="22.5" rx="28" ry="6.5" fill="#FFF2D6" fillOpacity="0.48" />
                    <circle cx="42" cy="21" r="2.2" fill="#FFF8E8" fillOpacity="0.72" />
                    <circle cx="49" cy="24" r="1.5" fill="#FFF8E8" fillOpacity="0.65" />
                    <circle cx="72" cy="20" r="1.8" fill="#FFF8E8" fillOpacity="0.6" />
                    <circle cx="80" cy="24" r="1.2" fill="#FFF8E8" fillOpacity="0.55" />
                  </g>

                  {/* Inner ornate filigree border */}
                  <rect x="13" y="13" width="614" height="378" rx="14" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.2" strokeOpacity="0.62" />
                  <rect x="18" y="18" width="604" height="368" rx="11" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="0.65" strokeOpacity="0.38" />

                  {/* Corner floral filigree accents */}
                  <path d="M13,50 C27,50 37,40 37,26 C37,18 29,16 25,22 C21,28 29,34 34,30 M50,13 C50,27 40,37 26,37" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.35" strokeOpacity="0.76" />
                  <path d="M627,50 C613,50 603,40 603,26 C603,18 611,16 615,22 C619,28 611,34 606,30 M590,13 C590,27 600,37 614,37" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.35" strokeOpacity="0.76" />
                  <path d="M13,354 C27,354 37,364 37,378 C37,386 29,388 25,382 C21,376 29,370 34,374 M50,391 C50,377 40,367 26,367" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.35" strokeOpacity="0.76" />
                  <path d="M627,354 C613,354 603,364 603,378 C603,386 611,388 615,382 C619,376 611,370 606,374 M590,391 C590,377 600,367 614,367" fill="none" stroke="url(#cpcGoldStroke)" strokeWidth="1.35" strokeOpacity="0.76" />
                </svg>

                {/* Card content — mobile-first spacing & responsive typography */}
                <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-6">
                  {/* Top Row: Website Loyalty Debit + Brand + NFC waves */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-[#E8C868] sm:text-[10px] sm:tracking-[0.22em]">
                        WEBSITE LOYALTY DEBIT
                      </p>
                      <h3 className="mt-0.5 font-display text-lg leading-[0.95] font-bold italic tracking-tight text-transparent bg-gradient-to-b from-[#FFF0B3] via-[#E5C158] to-[#B5892E] bg-clip-text drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] sm:text-[28px]">
                        Chai Pe
                        <br />
                        Charcha
                      </h3>
                    </div>

                    {/* Contactless NFC Icon */}
                    <svg viewBox="0 0 32 32" className="mt-0.5 mr-0.5 h-5 w-5 shrink-0 text-[#E5C158] sm:mt-1 sm:mr-1 sm:h-7 sm:w-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M9 11.5a7.5 7.5 0 0 1 0 9" />
                      <path d="M14 8.5a11.5 11.5 0 0 1 0 15" />
                      <path d="M19 5.5a15.5 15.5 0 0 1 0 21" />
                    </svg>
                  </div>

                  {/* Middle Row: EMV Gold Chip + Embossed Single-Line Card Number */}
                  <div className="my-auto space-y-1.5 sm:space-y-2.5">
                    <div className="flex items-center">
                      {/* Metallic Gold EMV Chip */}
                      <div className="relative h-6 w-9 overflow-hidden rounded border border-[#F5E199]/80 bg-gradient-to-br from-[#F3D87F] via-[#CFA43A] to-[#98711D] shadow-inner sm:h-9 sm:w-12 sm:rounded-md">
                        <svg viewBox="0 0 48 36" className="h-full w-full" fill="none" stroke="#5A400D" strokeWidth="1.25" aria-hidden="true">
                          <rect x="2" y="2" width="44" height="32" rx="4" strokeOpacity="0.45" />
                          <path d="M2,13 H16 M2,23 H16 M32,13 H46 M32,23 H46 M16,6 V30 M32,6 V30 M16,18 H32" strokeOpacity="0.72" />
                        </svg>
                      </div>
                    </div>

                    {/* Embossed 16-digit Unique Card Number — always single-line even on 320px phones */}
                    <div className="flex items-center">
                      <p
    data-testid="loyalty-card-number"
    className="font-mono text-[12px] font-bold tracking-[0.08em] whitespace-nowrap text-stone-100 tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] min-[375px]:text-[13.5px] min-[375px]:tracking-[0.11em] sm:text-xl sm:tracking-[0.16em]"
  >
                        {maskCardNumber ? maskedCardDisplay : formattedCardNumber}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Row: Valid Thru + User Name & Tier + Dual Gold Debit Badge */}
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-1.5 sm:mb-1.5 sm:gap-2">
                        <span className="text-[6.5px] leading-[1.05] font-semibold uppercase tracking-wider text-[#E5C158]/90 sm:text-[8px]">
                          VALID
                          <br />
                          THRU
                        </span>
                        <span className="font-mono text-[11px] font-bold tracking-wider text-stone-100 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] sm:text-sm">
                          {cardValidThru}
                        </span>
                      </div>
                      <p
    data-testid="loyalty-card-holder"
    className="truncate text-[11px] font-bold uppercase tracking-[0.11em] text-stone-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] sm:text-sm sm:tracking-[0.14em]"
  >
                        {cardHolderName}
                      </p>
                      <p className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#E5C158] sm:text-[10px] sm:tracking-[0.2em]">
                        {memberTierLabel}
                      </p>
                    </div>

                    {/* Bottom-right Dual Gold Circle Debit Card Mark */}
                    <div className="flex shrink-0 flex-col items-center">
                      <div className="relative flex items-center">
                        <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#FCE9A2] via-[#D4AF37] to-[#8C6618] shadow-md ring-1 ring-[#F5E199]/50 sm:h-7 sm:w-7" />
                        <div className="-ml-2 h-5 w-5 rounded-full bg-gradient-to-br from-[#F3D87F]/90 via-[#C89F31]/90 to-[#7A5712]/90 shadow-md ring-1 ring-[#F5E199]/50 sm:-ml-3 sm:h-7 sm:w-7" />
                        <span className="absolute inset-0 flex items-center justify-center font-display text-[7px] font-black tracking-tight text-stone-950 sm:text-[9px]">
                          ITN Pay
                        </span>
                      </div>
                      <span className="mt-0.5 text-[6px] font-bold uppercase tracking-[0.15em] text-[#E5C158] sm:text-[7px] sm:tracking-[0.18em]">
                        DEBIT CARD
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtle tap cue right below card */}
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="flex w-full items-center justify-center gap-1.5 py-0.5 text-[11px] font-semibold text-stone-500 transition-colors hover:text-amber-800 dark:text-stone-400 dark:hover:text-amber-300"
              >
                {showDetails ? (
                  <>
                    <span>Tap card to hide wallet details</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <span>Tap card to view balance, UPI QR &amp; history</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>

            {showDetails && (
              <div className="space-y-3.5 sm:space-y-4">
                {/* Wallet / Rewards Tab Switcher */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-amber-200 bg-white p-1 dark:border-stone-800 dark:bg-stone-950">
                  <button
                    type="button"
                    onClick={() => setActiveTab("wallet")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                      activeTab === "wallet"
                        ? "bg-amber-700 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-900"
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("rewards")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                      activeTab === "rewards"
                        ? "bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-900"
                    }`}
                  >
                    <Gift className="h-3.5 w-3.5" />
                    Rewards
                    {rewardsBadge > 0 && (
                      <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {rewardsBadge}
                      </span>
                    )}
                  </button>
                </div>

                {activeTab === "rewards" ? (
                  <RewardsTabPanel onBadgeChange={setRewardsBadge} />
                ) : (
                  <>
                {/* Card quick actions bar — mobile-friendly touch buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-[11px] dark:border-stone-800 dark:bg-stone-950">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-stone-600 dark:text-stone-400">
                    <CreditCard className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span className="truncate">
                      Issued to <strong className="text-stone-900 dark:text-stone-100">{user.fullName}</strong>
                    </span>
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
      type="button"
      onClick={() => setMaskCardNumber((v) => !v)}
      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
    >
                      {maskCardNumber ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {maskCardNumber ? "Show" : "Hide"}
                    </button>
                    <button
      type="button"
      onClick={copyCardNumber}
      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
    >
                      {copiedCard ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCard ? "Copied" : "Copy Card #"}
                    </button>
                  </div>
                </div>

                {/* Balance Card */}
                <div
      className={`rounded-2xl border-2 p-3.5 shadow-sm sm:p-4 ${isNegative ? "border-red-300 bg-gradient-to-br from-red-50 to-white dark:border-red-900 dark:from-red-950/40 dark:to-stone-950" : "border-amber-300 bg-gradient-to-br from-amber-50 to-white dark:border-amber-800 dark:from-amber-950/40 dark:to-stone-950"}`}
    >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Available Wallet Balance
                  </p>
                  <p
    className={`mt-1 flex flex-wrap items-center gap-1.5 font-mono text-2xl font-bold tabular-nums sm:gap-2 sm:text-3xl ${isNegative ? "text-red-700 dark:text-red-400" : "text-stone-900 dark:text-white"}`}
  >
                    <Coins className={`h-5 w-5 shrink-0 sm:h-6 sm:w-6 ${isNegative ? "text-red-600" : "text-amber-600"}`} />
                    <span>{user.walletCoins}</span>
                    <span className="text-xs font-semibold text-stone-500 sm:text-sm">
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
            {!user.phoneVerified && <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3.5 sm:p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>Verify Mobile on WhatsApp &amp; Claim +10 Coins</span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-800/90 dark:text-emerald-300">
                  Fake or invalid phone numbers incur a -1 Coin wallet penalty.
                </p>

                {waError && <p className="mt-2 text-[11px] font-semibold text-red-700">{waError}</p>}
                {waMsg && <p className="mt-2 text-[11px] font-semibold text-emerald-800">{waMsg}</p>}

                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
    type="tel"
    value={waPhone}
    onChange={(e) => setWaPhone(e.target.value)}
    placeholder="10-digit WhatsApp mobile"
    className="min-h-[40px] flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs dark:border-emerald-800 dark:bg-stone-950"
  />
                  <button
    type="button"
    disabled={waBusy}
    onClick={handleRequestWhatsapp}
    className="min-h-[40px] shrink-0 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
  >
                    {waLink ? "Refresh" : "Send Code"}
                  </button>
                </div>

                {waLink && <div className="mt-2.5 space-y-2">
                    <a
    href={waLink}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:bg-stone-900 dark:text-emerald-300"
  >
                      Open WhatsApp Ping
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {devCodePreview && <p className="font-mono text-[11px] text-emerald-900 dark:text-emerald-200">
                        Code: <strong>{devCodePreview}</strong>
                      </p>}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
    type="text"
    maxLength={6}
    value={waCode}
    onChange={(e) => setWaCode(e.target.value.replace(/\D/g, ""))}
    placeholder="6-digit OTP"
    className="min-h-[40px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                      <button
    type="button"
    disabled={waBusy}
    onClick={handleVerifyWhatsapp}
    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1 rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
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
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4 dark:border-stone-800 dark:bg-stone-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-stone-200">
                  <QrCode className="h-4 w-4 shrink-0 text-amber-700" />
                  Your Unique Wallet UPI ID
                </span>
                <button
    type="button"
    onClick={copyWalletUpi}
    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
  >
                  {copiedUpi ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedUpi ? "Copied" : "Copy UPI"}
                </button>
              </div>
              <p className="mt-1.5 truncate rounded-lg bg-stone-100 px-3 py-2 font-mono text-xs font-bold text-amber-900 dark:bg-stone-900 dark:text-amber-300">
                {user.walletUpiId}
              </p>
              {qrUrl && <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  <img src={qrUrl} alt="Wallet UPI QR" className="h-24 w-24 shrink-0 rounded-xl border border-stone-200 bg-white p-1" />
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
    className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs dark:border-stone-800 dark:bg-stone-950"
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
                  </>
                )}
              </div>
            )}
          </div>}
      </div>
    </div>;
}
export {
  WalletModal
};

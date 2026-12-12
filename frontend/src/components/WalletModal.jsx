import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  Lock,
  MessageCircle,
  QrCode,
  Sparkles,
  Wallet,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
function WalletModal({ open, onClose, onOpenAuth }) {
  const { user, setUser, refreshMe } = useAuth();
  const [qrUrl, setQrUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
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
      <div className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-stone-200 bg-[#FAF7F2] shadow-2xl dark:border-stone-800 dark:bg-stone-900">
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

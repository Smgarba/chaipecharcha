import { useEffect, useState } from "react";
import { Check, Coins, Copy, Link2, Sparkles, Users, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
function ReferralModal({ open, onClose, onOpenAuth }) {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  useEffect(() => {
    if (!open || !user) return;
    apiRequest("/api/referrals/me").then(setStats).catch(() => void 0);
  }, [open, user]);
  if (!open) return null;
  const referralCode = stats?.referralCode || user?.referralCode || "";
  const shareUrl = typeof window !== "undefined" && referralCode ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}` : "";
  const copyShareLink = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl).catch(() => void 0);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2e3);
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-3xl border border-stone-200 bg-[#FAF7F2] p-6 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
        <button
    type="button"
    onClick={onClose}
    className="absolute top-4 right-4 rounded-lg p-1 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
    aria-label="Close Referral Modal"
  >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
          <Sparkles className="h-5 w-5" />
          <span className="font-mono text-xs font-bold uppercase">Refer 2 Friends · Get 40 Wallet Coins</span>
        </div>
        <h3 className="mt-1 font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
          Free Chai Referral Program
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
          Share your referral link. When <strong>2 friends join</strong> via your link or code, <strong>40 Wallet Coins (2 Free Chais)</strong> are instantly added to your Wallet!
        </p>

        {user ? <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-amber-300 bg-white p-4 dark:border-amber-800 dark:bg-stone-950">
              <p className="text-[11px] font-semibold uppercase text-stone-500">Your Referral Code</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-amber-800 dark:text-amber-400">
                {referralCode}
              </p>

              <div className="mt-3 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2 dark:border-stone-800 dark:bg-stone-900">
                <Link2 className="h-4 w-4 shrink-0 text-amber-700" />
                <input
    type="text"
    readOnly
    value={shareUrl}
    className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-stone-700 focus:outline-none dark:text-stone-300"
  />
                <button
    type="button"
    onClick={copyShareLink}
    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-800"
  >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? "Copied!" : "Copy Link"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center text-xs">
              <div className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
                <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  <Coins className="h-4 w-4" />
                  {user.walletCoins}
                </p>
                <p className="text-stone-500">Wallet Coins</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
                <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold tabular-nums">
                  <Users className="h-4 w-4 text-amber-600" />
                  {stats?.referrals.length ?? 0}
                </p>
                <p className="text-stone-500">Friends Joined</p>
              </div>
            </div>

            {stats && stats.referrals.length > 0 && <div className="rounded-xl border border-stone-200 bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-950">
                <p className="font-semibold text-stone-700 dark:text-stone-300">Joined via your link:</p>
                <ul className="mt-1.5 space-y-1 text-stone-600 dark:text-stone-400">
                  {stats.referrals.map((r) => <li key={r.id} className="flex justify-between">
                      <span>{r.friendName}</span>
                      <span className="font-mono text-emerald-700">{r.status}</span>
                    </li>)}
                </ul>
              </div>}
          </div> : <div className="mt-4 rounded-xl border border-stone-200 bg-white p-5 text-center dark:border-stone-800 dark:bg-stone-950">
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Sign in or create your @chaipecharcha.in account to unlock your instant shareable referral link &amp; Wallet.
            </p>
            <button
    type="button"
    onClick={() => {
      onClose();
      onOpenAuth();
    }}
    className="mt-3 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
              Sign In / Create Account
            </button>
          </div>}
      </div>
    </div>;
}
export {
  ReferralModal
};

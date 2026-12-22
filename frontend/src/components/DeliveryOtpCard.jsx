import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

export function DeliveryOtpCard({ order, compact = false }) {
  const [copied, setCopied] = useState(false);
  if (!order) return null;
  if (order.status === "Delivered" || order.status === "Cancelled") return null;
  const otp = String(order.deliveryOtp || "").trim();
  if (!/^\d{4}$/.test(otp)) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored safely
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300/80 bg-emerald-50/90 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-50 ${
        compact ? "px-3 py-2" : "px-4 py-3"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <KeyRound className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11px] font-bold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
            Delivery OTP (Share with Rider)
          </p>
          <p className="text-[11px] text-emerald-900/80 dark:text-emerald-100/75">
            Unique for order #{order.orderNumber}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="rounded-lg border border-emerald-400/70 bg-white px-3 py-1 font-mono text-lg font-extrabold tracking-[0.28em] text-emerald-900 shadow-xs select-all dark:border-emerald-600/70 dark:bg-stone-950 dark:text-emerald-300">
          {otp}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy Delivery OTP"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/60 bg-white text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-stone-900 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Check,
  KeyRound,
  Lock,
  QrCode
} from "lucide-react";
import { apiRequest } from "../services/api.js";

function RejectedPaymentActionBox({ order, user, onOpenPayAgain, onOrderUpdated }) {
  const [showInlineUtr, setShowInlineUtr] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!order) return null;

  const isDeclined = order.paymentStatus === "Rejected" || Boolean(order.paymentDeclinedMessage);
  if (!isDeclined) return null;

  const canModifyPayment =
    order.paymentStatus === "Rejected" &&
    !["Cancelled", "Delivered"].includes(order.status) &&
    !order.kitchenDispatched;

  const codBlocked = Boolean(user?.codBlocked);

  const handleSubmitInlineUtr = async (e) => {
    e.preventDefault();
    setError("");
    const cleaned = utrInput.trim();
    if (!/^[A-Za-z0-9\-]{6,40}$/.test(cleaned)) {
      setError("Valid 6–40 char UPI UTR / Ref ID dalein.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest(`/api/orders/${order.id}/retry-payment`, {
        method: "POST",
        body: JSON.stringify({ mode: "UPI", utrNumber: cleaned })
      });
      setShowInlineUtr(false);
      setUtrInput("");
      onOrderUpdated?.(res.order, `UTR ${cleaned} submitted for ${order.orderNumber}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit UTR.");
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchCod = async () => {
    if (codBlocked) return;
    setError("");
    setBusy(true);
    try {
      const res = await apiRequest(`/api/orders/${order.id}/retry-payment`, {
        method: "POST",
        body: JSON.stringify({ mode: "COD" })
      });
      onOrderUpdated?.(res.order, `${order.orderNumber} switched to Cash on Delivery (COD).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to switch to COD.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-950 dark:border-red-900 dark:bg-red-950/50 dark:text-red-100">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Aapka payment decline ho gaya hai</p>
          <p className="mt-0.5 text-[11px] opacity-90">
            {order.paymentDeclinedMessage || "UTR verify nahi ho paya."}
            {order.utrNumber ? ` (UTR: ${order.utrNumber})` : ""}
          </p>
          {order.coinsRefunded && (order.refundedWalletCoins || 0) > 0 && (
            <p className="mt-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              {order.refundedWalletCoins} Wallet Coins aapke account me return kar diye gaye hain.
            </p>
          )}
        </div>
      </div>

      {canModifyPayment && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onOpenPayAgain?.(order)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-800 disabled:opacity-60"
            >
              <QrCode className="h-3.5 w-3.5" />
              Pay Again (UPI)
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                setShowInlineUtr((v) => !v);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-900 transition hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              Sahi UTR Dalo
            </button>

            {codBlocked ? (
              <span
                title="COD disabled after 2 COD cancellations"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-300 bg-red-100/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-900/40 dark:text-red-200"
              >
                <Lock className="h-3.5 w-3.5" />
                COD Blocked
              </span>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleSwitchCod}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
              >
                <Banknote className="h-3.5 w-3.5" />
                Switch to COD
              </button>
            )}
          </div>

          {showInlineUtr && (
            <form onSubmit={handleSubmitInlineUtr} className="flex flex-col gap-2 pt-1 sm:flex-row">
              <input
                type="text"
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="Sahi 12-digit UTR number dalein..."
                className="min-h-[38px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950"
              >
                <Check className="h-3.5 w-3.5" />
                {busy ? "Saving..." : "Submit UTR"}
              </button>
            </form>
          )}

          {error && (
            <p className="text-[11px] font-semibold text-red-700 dark:text-red-300">{error}</p>
          )}
        </>
      )}
    </div>
  );
}

export { RejectedPaymentActionBox };

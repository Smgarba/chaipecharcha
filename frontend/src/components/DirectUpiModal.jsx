import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lock,
  QrCode,
  ShieldAlert,
  Smartphone,
  X
} from "lucide-react";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
function DirectUpiModal({
  open,
  amount,
  customerName,
  codBlocked = false,
  prepaidOrdersSinceCodBlock = 0,
  pendingPenalty = 0,
  onClose,
  onOrderSuccessDone,
  onSubmitUtr,
  onSwitchCod
}) {
  const { storeSettings } = useStoreBootstrap();
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [utr, setUtr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showQrOnMobile, setShowQrOnMobile] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const safeVpa = useMemo(() => {
    const raw = (storeSettings.upiVpa || "").trim();
    return /^[\w.\-]+@[\w.\-]+$/.test(raw) ? raw : "indori.teanight@upi";
  }, [storeSettings.upiVpa]);
  const upiParams = useMemo(() => {
    const cleanName = (customerName || "Guest").replace(/[^\w\s-]/g, "").slice(0, 24);
    const params = new URLSearchParams({
      pa: safeVpa,
      pn: storeSettings.upiPayeeName || "Chai Pe Charcha ITN",
      am: Math.max(1, amount).toFixed(2),
      cu: "INR",
      tn: `ChaiPeCharcha-${cleanName}`
    });
    return params.toString();
  }, [safeVpa, storeSettings.upiPayeeName, amount, customerName]);
  const upiUri = `upi://pay?${upiParams}`;
  const directAppLinks = useMemo(
    () => [
      {
        id: "phonepe",
        label: "PhonePe",
        href: `phonepe://pay?${upiParams}`,
        badge: "PP",
        style: "border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-200"
      },
      {
        id: "gpay",
        label: "Google Pay",
        href: `tez://upi/pay?${upiParams}`,
        badge: "GPay",
        style: "border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
      },
      {
        id: "paytm",
        label: "Paytm",
        href: `paytmmp://pay?${upiParams}`,
        badge: "Paytm",
        style: "border-cyan-300 bg-cyan-50 text-cyan-900 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-200"
      },
      {
        id: "any-upi",
        label: "Any UPI App",
        href: upiUri,
        badge: "BHIM",
        style: "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      }
    ],
    [upiParams, upiUri]
  );
  useEffect(() => {
    if (!open) {
      setPlacedOrder(null);
      setError("");
      setUtr("");
      return;
    }
    QRCode.toDataURL(upiUri, { width: 220, margin: 2 }).then(setQrDataUrl).catch(() => setQrDataUrl(""));
  }, [open, upiUri]);
  if (!open) return null;
  const finishSuccess = (order, method, submittedUtr) => {
    setPlacedOrder({
      orderNumber: order?.orderNumber || "",
      utrNumber: order?.utrNumber || submittedUtr || "",
      totalAmount: order?.totalAmount ?? amount,
      cashbackEarned: order?.cashbackEarned || 0,
      paymentMethod: order?.paymentMethod || method
    });
  };
  const handleConfirmUpi = async () => {
    setError("");
    if (utr.trim().length < 6) {
      setError("Enter your 12-digit UPI UTR / Transaction Reference ID.");
      return;
    }
    setBusy(true);
    try {
      const order = await onSubmitUtr(utr.trim());
      finishSuccess(order, "UPI", utr.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to place UPI order");
    } finally {
      setBusy(false);
    }
  };
  const handleCod = async () => {
    if (codBlocked) return;
    setError("");
    setBusy(true);
    try {
      const order = await onSwitchCod();
      finishSuccess(order, "COD", "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to place COD order");
    } finally {
      setBusy(false);
    }
  };
  const remainingPrepaidToUnlock = Math.max(0, 2 - prepaidOrdersSinceCodBlock);
  if (placedOrder) {
    const isUpi = placedOrder.paymentMethod === "UPI";
    const refLabel = isUpi && placedOrder.utrNumber
      ? `Your Transaction ID ${placedOrder.utrNumber}`
      : `Your Order ID ${placedOrder.orderNumber || "Confirmed"}`;
    const handleTrackLive = () => {
      setPlacedOrder(null);
      onOrderSuccessDone?.();
    };
    const handleBackToMenu = () => {
      setPlacedOrder(null);
      onClose?.();
    };
    return (
      <div className="fixed inset-0 z-[70] flex flex-col bg-white text-stone-900 dark:bg-stone-950 dark:text-stone-100">
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3.5 shadow-xs dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToMenu}
              aria-label="Back to menu"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-800 hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-800"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-base font-bold text-[#007537] dark:text-emerald-400">
              {isUpi ? "Payment Successful" : "Order Successful"}
            </h2>
          </div>
          {placedOrder.orderNumber && (
            <span className="font-mono text-xs font-semibold text-stone-500 dark:text-stone-400">
              #{placedOrder.orderNumber}
            </span>
          )}
        </header>

        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex h-40 w-40 items-center justify-center rounded-full bg-[#007537] shadow-lg sm:h-44 sm:w-44">
            <Check className="h-24 w-24 text-white" strokeWidth={3.5} />
          </div>

          <h3 className="mt-8 text-2xl font-extrabold tracking-wide text-[#007537] uppercase sm:text-3xl dark:text-emerald-400">
            ORDERED SUCCESSFULLY
          </h3>

          <p className="mt-2.5 text-sm font-medium text-stone-500 sm:text-base dark:text-stone-400">
            {refLabel}
          </p>

          <p className="mt-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
            {placedOrder.orderNumber ? `Order #${placedOrder.orderNumber} · ` : ""}
            ₹{placedOrder.totalAmount} · {isUpi ? "UPI (Pending Verification)" : "Pay Later (Cash / Rider UPI)"}
          </p>

          {placedOrder.cashbackEarned > 0 && (
            <p className="mt-3 rounded-lg bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-[#007537] dark:bg-emerald-950/60 dark:text-emerald-300">
              +{placedOrder.cashbackEarned} Cashback Coins added!
            </p>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-col gap-2.5 px-6 pb-8">
          <button
            type="button"
            onClick={handleTrackLive}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#007537] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#00612d]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Track Order Live
          </button>
          <button
            type="button"
            onClick={handleBackToMenu}
            className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-3 sm:p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5 shadow-2xl sm:p-6 dark:border-stone-800 dark:bg-stone-900">
        <button
    type="button"
    onClick={onClose}
    className="absolute top-3.5 right-3.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
    aria-label="Close Payment Modal"
  >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
          <QrCode className="h-5 w-5" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">Direct UPI Settlement</span>
        </div>

        <h3 className="mt-1 font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
          Pay ₹<span className="tabular-nums">{amount}</span>
        </h3>
        <p className="text-xs text-stone-600 dark:text-stone-400">
          Payee: <span className="font-semibold">{storeSettings.upiPayeeName}</span> (
          <span className="font-mono break-all">{safeVpa}</span>)
        </p>

        {pendingPenalty > 0 && <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Includes ₹{pendingPenalty} negative wallet penalty settlement from previous COD cancellation.
          </div>}

        {
    /* Direct Mobile UPI App Launchers */
  }
        <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
          <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
            <Smartphone className="h-3.5 w-3.5 text-amber-700" />
            Tap to Pay Directly in UPI App (No QR Scan Needed)
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500">
            Opens your installed app with ₹{amount.toFixed(2)} and {safeVpa} pre-filled.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {directAppLinks.map((app) => <a
    key={app.id}
    href={app.href}
    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${app.style}`}
  >
                <span className="flex items-center gap-1.5">
                  <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-stone-900">
                    {app.badge}
                  </span>
                  {app.label}
                </span>
                <ExternalLink className="h-3.5 w-3.5 opacity-75" />
              </a>)}
          </div>
        </div>

        {
    /* QR Code Section: toggleable on mobile, visible on md+ */
  }
        <div className="mt-3">
          <button
    type="button"
    onClick={() => setShowQrOnMobile((v) => !v)}
    className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 md:hidden dark:border-stone-800 dark:bg-stone-950 dark:text-stone-300"
  >
            <span className="flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-amber-700" />
              {showQrOnMobile ? "Hide UPI QR Code" : "Or Scan QR Code on Another Phone"}
            </span>
            {showQrOnMobile ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          <div
    className={`mt-2 justify-center rounded-xl border border-stone-200 bg-white p-4 ${showQrOnMobile ? "flex" : "hidden md:flex"}`}
  >
            {qrDataUrl ? <img src={qrDataUrl} alt="UPI Payment QR" className="h-40 w-40 sm:h-44 sm:w-44" /> : <div className="flex h-40 w-40 items-center justify-center text-xs text-stone-400">
                Generating QR...
              </div>}
          </div>
        </div>

        {error && <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>}

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              UPI Reference / UTR Number (After Paying)
            </label>
            <input
    type="text"
    value={utr}
    onChange={(e) => setUtr(e.target.value)}
    placeholder="e.g. 434890128734"
    className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm dark:border-stone-700 dark:bg-stone-950"
  />
          </div>

          <button
    type="button"
    disabled={busy}
    onClick={handleConfirmUpi}
    className="btn-3d-bevel inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
  >
            <CheckCircle2 className="h-4 w-4" />
            {busy ? "Submitting Order..." : "Verify UTR & Confirm Order"}
          </button>

          {codBlocked ? <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <p className="flex items-center gap-1.5 font-bold">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Cash on Delivery (COD) Disabled
              </p>
              <p className="mt-0.5 text-[11px] opacity-90">
                COD was disabled after 2 COD cancellations. Complete {remainingPrepaidToUnlock} more prepaid UPI
                order(s) to re-enable COD automatically.
              </p>
            </div> : <button
    type="button"
    disabled={busy}
    onClick={handleCod}
    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
  >
              Pay Later (Cash / Rider UPI on Delivery)
            </button>}
        </div>
      </div>
    </div>;
}
export {
  DirectUpiModal
};

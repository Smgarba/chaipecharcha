import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Banknote,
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
import { apiRequest } from "../services/api.js";
import { OrderPlacedScreen } from "./OrderPlacedScreen.jsx";

function RetryOrderPaymentModal({ order, user, onClose, onSuccess }) {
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

  const amount = Math.max(1, Number(order?.totalAmount) || 1);

  const upiParams = useMemo(() => {
    const cleanNum = (order?.orderNumber || "Retry").replace(/[^\w-]/g, "").slice(0, 24);
    const params = new URLSearchParams({
      pa: safeVpa,
      pn: storeSettings.upiPayeeName || "Chai Pe Charcha ITN",
      am: amount.toFixed(2),
      cu: "INR",
      tn: `Retry-${cleanNum}`
    });
    return params.toString();
  }, [safeVpa, storeSettings.upiPayeeName, amount, order?.orderNumber]);

  const upiUri = `upi://pay?${upiParams}`;

  const directAppLinks = useMemo(
    () => [
      {
        id: "phonepe",
        label: "PhonePe",
        href: `phonepe://pay?${upiParams}`,
        badge: "PP",
        style:
          "border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-200"
      },
      {
        id: "gpay",
        label: "Google Pay",
        href: `tez://upi/pay?${upiParams}`,
        badge: "GPay",
        style:
          "border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
      },
      {
        id: "paytm",
        label: "Paytm",
        href: `paytmmp://pay?${upiParams}`,
        badge: "Paytm",
        style:
          "border-cyan-300 bg-cyan-50 text-cyan-900 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-200"
      },
      {
        id: "any-upi",
        label: "Any UPI App",
        href: upiUri,
        badge: "BHIM",
        style:
          "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      }
    ],
    [upiParams, upiUri]
  );

  useEffect(() => {
    if (!order) return;
    setUtr("");
    setError("");
    QRCode.toDataURL(upiUri, { width: 220, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [order, upiUri]);

  if (!order && !placedOrder) return null;

  if (placedOrder) {
    return (
      <OrderPlacedScreen
        order={placedOrder}
        onTrackLive={() => {
          setPlacedOrder(null);
          onClose();
        }}
        onClose={() => {
          setPlacedOrder(null);
          onClose();
        }}
      />
    );
  }

  const codBlocked = Boolean(user?.codBlocked);
  const remainingPrepaidToUnlock = Math.max(0, 2 - (user?.prepaidOrdersSinceCodBlock || 0));

  const handleSubmitNewUtr = async () => {
    setError("");
    const cleaned = utr.trim();
    if (!/^[A-Za-z0-9\-]{6,40}$/.test(cleaned)) {
      setError("Enter a valid 6–40 character UPI UTR / Transaction Reference ID.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest(`/api/orders/${order.id}/retry-payment`, {
        method: "POST",
        body: JSON.stringify({ mode: "UPI", utrNumber: cleaned })
      });
      onSuccess?.(res.order, `New UTR ${cleaned} submitted for ${order.orderNumber}!`);
      setPlacedOrder({
        orderNumber: res.order?.orderNumber || order.orderNumber,
        utrNumber: res.order?.utrNumber || cleaned,
        totalAmount: res.order?.totalAmount ?? order.totalAmount,
        cashbackEarned: 0,
        paymentMethod: "UPI"
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update UTR");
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
      onSuccess?.(res.order, `${order.orderNumber} switched to Cash on Delivery (COD).`);
      setPlacedOrder({
        orderNumber: res.order?.orderNumber || order.orderNumber,
        utrNumber: "",
        totalAmount: res.order?.totalAmount ?? order.totalAmount,
        cashbackEarned: 0,
        paymentMethod: "COD"
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to switch to COD");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/70 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5 text-stone-900 shadow-2xl sm:p-6 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
          aria-label="Close Retry Payment Modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
          <QrCode className="h-5 w-5" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">
            Pay Again · {order.orderNumber}
          </span>
        </div>

        <h3 className="mt-1 font-display text-2xl font-bold">
          Pay ₹<span className="tabular-nums">{order.totalAmount}</span>
        </h3>
        <p className="text-xs text-stone-600 dark:text-stone-400">
          Payee: <span className="font-semibold">{storeSettings.upiPayeeName}</span> (
          <span className="font-mono break-all">{safeVpa}</span>)
        </p>

        {order.utrNumber && (
          <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            Previous UTR <span className="font-mono font-bold">{order.utrNumber}</span> was declined. Pay via UPI below &amp; submit the new UTR, or switch to COD.
          </div>
        )}

        <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
          <p className="flex items-center gap-1.5 text-xs font-bold">
            <Smartphone className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
            Tap to Pay Directly in UPI App
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {directAppLinks.map((app) => (
              <a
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
              </a>
            ))}
          </div>
        </div>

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
            className={`mt-2 justify-center rounded-xl border border-stone-200 bg-white p-4 ${
              showQrOnMobile ? "flex" : "hidden md:flex"
            }`}
          >
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Retry UPI Payment QR" className="h-40 w-40 sm:h-44 sm:w-44" />
            ) : (
              <div className="flex h-40 w-40 items-center justify-center text-xs text-stone-400">
                Generating QR...
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Enter Correct / New 12-Digit UTR Number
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
            onClick={handleSubmitNewUtr}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {busy ? "Submitting UTR..." : "Submit Sahi UTR & Verify"}
          </button>

          {codBlocked ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <p className="flex items-center gap-1.5 font-bold">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Cash on Delivery (COD) Disabled
              </p>
              <p className="mt-0.5 text-[11px] opacity-90">
                COD was disabled after 2 COD cancellations. Complete {remainingPrepaidToUnlock} more prepaid UPI order(s) to re-enable COD.
              </p>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleSwitchCod}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              <Banknote className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              Switch to Cash on Delivery (COD)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export { RetryOrderPaymentModal };

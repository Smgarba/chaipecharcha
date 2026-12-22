import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, CheckCircle2 } from "lucide-react";
import { DeliveryOtpCard } from "./DeliveryOtpCard.jsx";

function OrderPlacedScreen({ order, onTrackLive, onClose }) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!order) {
      setEntered(false);
      return;
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [order]);

  if (!order || typeof document === "undefined") return null;

  const isUpi = order.paymentMethod === "UPI";
  const txId = String(order.utrNumber || "").trim();
  const orderNumber = String(order.orderNumber || "").trim();
  const subtitleText =
    isUpi && txId
      ? `Your Transaction ID ${txId}`
      : `Your Order ID ${orderNumber || "Confirmed"}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order placed successfully"
      className="fixed inset-0 z-[100] flex flex-col bg-white text-stone-900 dark:bg-stone-950 dark:text-stone-100"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-stone-200/80 bg-white px-4 py-3.5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-stone-800 transition hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="text-base font-bold text-[#007537] dark:text-emerald-400">
            {isUpi ? "Payment Successful" : "Order Successful"}
          </h2>
        </div>
        {orderNumber && (
          <span className="font-mono text-xs font-semibold text-stone-500 dark:text-stone-400">
            #{orderNumber}
          </span>
        )}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div
          className={`flex h-40 w-40 items-center justify-center rounded-full bg-[#007537] shadow-xl transition-all duration-300 ease-out sm:h-44 sm:w-44 ${
            entered ? "scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
        >
          <Check className="h-24 w-24 text-white" strokeWidth={3.5} />
        </div>

        <h1 className="mt-8 text-2xl font-extrabold tracking-wide text-[#007537] uppercase sm:text-3xl dark:text-emerald-400">
          ORDERED SUCCESSFULLY
        </h1>

        <p className="mt-2.5 text-sm font-medium text-stone-600 sm:text-base dark:text-stone-400">
          {subtitleText}
        </p>

        <p className="mt-2 text-xs font-medium text-stone-500 dark:text-stone-400">
          {orderNumber ? `Order #${orderNumber} · ` : ""}
          ₹{order.totalAmount ?? 0} ·{" "}
          {isUpi ? "UPI (Pending Verification)" : "Pay Later (Cash / Rider UPI)"}
        </p>

        {Number(order.cashbackEarned) > 0 && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-[#007537] dark:bg-emerald-950/60 dark:text-emerald-300">
            +{order.cashbackEarned} Cashback Coins added!
          </p>
        )}

        <div className="mt-5 w-full max-w-sm text-left">
          <DeliveryOtpCard order={order} />
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-sm shrink-0 flex-col gap-2.5 px-6 pb-8">
        {onTrackLive && (
          <button
            type="button"
            onClick={onTrackLive}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#007537] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#00612d]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Track Order Live
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          Back to Menu
        </button>
      </footer>
    </div>,
    document.body
  );
}

export { OrderPlacedScreen };

import { Bike, Phone } from "lucide-react";

function formatTelHref(cleanDigits) {
  if (cleanDigits.length === 10) return `tel:+91${cleanDigits}`;
  if (cleanDigits.length === 12 && cleanDigits.startsWith("91")) return `tel:+${cleanDigits}`;
  return `tel:${cleanDigits}`;
}

function DeliveryPartnerCard({ order, compact = false }) {
  if (!order || (!order.deliveryPartnerName && !order.deliveryPartnerId)) {
    return null;
  }

  const name = order.deliveryPartnerName || "Delivery Partner Assigned";
  const vehicle = String(order.deliveryPartnerVehicleNumber || "").trim();
  const cleanPhone = String(order.deliveryPartnerPhone || "").replace(/\D/g, "");
  const hasPhone = cleanPhone.length >= 10;
  const isFinal = ["Delivered", "Cancelled", "Rejected"].includes(order.status);
  const canCall = hasPhone && !isFinal;

  return (
    <div
      className={`rounded-xl border border-emerald-200 bg-emerald-50/85 text-xs dark:border-emerald-900 dark:bg-emerald-950/35 ${
        compact ? "p-2.5" : "p-3"
      }`}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 font-bold text-emerald-950 dark:text-emerald-100">
            <Bike className="h-4 w-4 shrink-0 text-[#007537] dark:text-emerald-400" />
            <span className="truncate">Delivery Partner: {name}</span>
            <span className="rounded bg-emerald-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-950 dark:bg-emerald-900/80 dark:text-emerald-200">
              {order.deliveryStage || "Assigned"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-900 dark:text-emerald-300">
            {vehicle && (
              <span className="rounded border border-emerald-300 bg-white/80 px-2 py-0.5 font-mono font-bold uppercase text-emerald-950 dark:border-emerald-800 dark:bg-stone-900 dark:text-emerald-200">
                Vehicle: {vehicle}
              </span>
            )}
            {hasPhone && (
              <span className="font-mono font-semibold">
                +91 {cleanPhone.slice(-10)}
              </span>
            )}
          </div>
        </div>

        {canCall && (
          <a
            href={formatTelHref(cleanPhone)}
            className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#007537] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#00612d] sm:w-auto"
          >
            <Phone className="h-3.5 w-3.5" />
            Call Delivery Partner
          </a>
        )}
      </div>
    </div>
  );
}

export { DeliveryPartnerCard };

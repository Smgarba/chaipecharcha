import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Printer, RotateCcw, Search, X } from "lucide-react";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
function OrderHistoryPage({ onRepeatOrder }) {
  const { user } = useAuth();
  const { menuItems } = useStoreBootstrap();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [phoneQuery, setPhoneQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const fetchOrders = async (phone) => {
    setLoading(true);
    try {
      const q = !user && phone ? `?phone=${encodeURIComponent(phone)}` : "";
      const res = await apiRequest(`/api/orders/mine${q}`);
      setOrders(res.orders);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);
  const handleRepeat = (order) => {
    const newLines = [];
    for (const item of order.items) {
      const menuItem = menuItems.find((m) => m.id === item.menuItemId);
      if (!menuItem || !menuItem.isAvailable) continue;
      const cartKey = `${menuItem.id}::${item.variantName || ""}::${item.addonNames.sort().join(",")}`;
      newLines.push({
        cartKey,
        menuItem,
        variantName: item.variantName,
        addonNames: item.addonNames,
        unitPrice: item.unitPrice,
        qty: item.qty,
        notes: item.notes
      });
    }
    if (newLines.length > 0) {
      onRepeatOrder(newLines);
      navigate("/");
    }
  };
  const filtered = orders.filter((o) => {
    if (statusFilter === "Active") {
      return ["New", "Accepted", "Preparing", "Ready", "Out for Delivery"].includes(o.status);
    }
    if (statusFilter === "Delivered") return o.status === "Delivered";
    if (statusFilter === "Cancelled") return o.status === "Cancelled" || o.status === "Rejected";
    return true;
  });
  return <div className="min-h-screen bg-[#FAF7F2] dark:bg-stone-950">
      <SeoHead
    title="Track Order & Past Invoices | Chai Pe Charcha — Powered by ITN"
    description="Track your live late-night chai delivery stage in Indore, view itemized GST invoices, or repeat past orders in one tap."
    canonicalPath="/orders"
  />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end dark:border-stone-800">
          <div>
            <h1 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
              My Orders &amp; Invoices
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {user ? `Showing orders for ${user.email}` : "Lookup your order history by 10-digit mobile number."}
            </p>
          </div>
          {!user && <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
                <input
    type="tel"
    value={phoneQuery}
    onChange={(e) => setPhoneQuery(e.target.value)}
    placeholder="Enter 10-digit phone"
    className="rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
              </div>
              <button
    type="button"
    onClick={() => fetchOrders(phoneQuery)}
    className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
                Lookup
              </button>
            </div>}
        </div>

        <div className="mt-4 flex gap-2">
          {["All", "Active", "Delivered", "Cancelled"].map((s) => <button
    key={s}
    type="button"
    onClick={() => setStatusFilter(s)}
    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${statusFilter === s ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "border border-stone-200 bg-white text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"}`}
  >
              {s}
            </button>)}
        </div>

        <div className="mt-6 space-y-4">
          {loading ? <p className="text-sm text-stone-500">Loading order history...</p> : filtered.length === 0 ? <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900">
              No orders found for this filter.
            </div> : filtered.map((ord) => <div
    key={ord.id}
    className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900"
  >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                  <div className="text-xs">
                    <span className="font-mono text-sm font-bold text-stone-900 dark:text-stone-100">
                      {ord.orderNumber}
                    </span>
                    <span className="mx-2 text-stone-400">·</span>
                    <span className="font-semibold text-amber-800 dark:text-amber-400">{ord.status}</span>
                    <span className="mx-2 text-stone-400">·</span>
                    <span className="text-stone-500">{new Date(ord.createdAt).toLocaleString()}</span>
                  </div>
                  <span className="font-mono text-base font-bold tabular-nums">₹{ord.totalAmount}</span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-stone-600 dark:text-stone-300">
                  {ord.items.map((i, idx) => <div key={idx} className="flex justify-between">
                      <span>
                        {i.qty}× {i.name} {i.variantName ? `(${i.variantName})` : ""}
                      </span>
                      <span className="font-mono tabular-nums">₹{i.lineTotal}</span>
                    </div>)}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
                  <span className="text-stone-500">
                    {ord.area} · {ord.paymentMethod} ({ord.paymentStatus})
                  </span>
                  <div className="flex gap-2">
                    <button
    type="button"
    onClick={() => setInvoiceOrder(ord)}
    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 font-semibold hover:bg-stone-50 dark:border-stone-700"
  >
                      <Printer className="h-3.5 w-3.5" />
                      Invoice
                    </button>
                    <button
    type="button"
    onClick={() => handleRepeat(ord)}
    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
  >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Repeat Order
                    </button>
                  </div>
                </div>
              </div>)}
        </div>
      </div>

      {
    /* Printable Invoice Preview Modal (safe iframe alternative to window.open) */
  }
      {invoiceOrder && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl">
            <button
    type="button"
    onClick={() => setInvoiceOrder(null)}
    className="absolute top-4 right-4 rounded-lg p-1 text-stone-500 hover:bg-stone-100 print:hidden"
  >
              <X className="h-5 w-5" />
            </button>
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-800">
              CHAI PE CHARCHA — POWERED BY ITN
            </p>
            <h2 className="mt-1 font-display text-xl font-bold">Tax Invoice #{invoiceOrder.orderNumber}</h2>
            <p className="text-xs text-stone-500">
              {invoiceOrder.customerName} · {invoiceOrder.customerPhone}
            </p>
            <p className="text-xs text-stone-500">
              {invoiceOrder.address}, {invoiceOrder.area}, Indore
            </p>

            <div className="mt-4 border-y border-stone-200 py-3 text-xs">
              {invoiceOrder.items.map((item, idx) => <div key={idx} className="flex justify-between py-1">
                  <span>{item.qty}× {item.name}</span>
                  <span className="font-mono tabular-nums">₹{item.lineTotal}</span>
                </div>)}
            </div>

            <div className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.subtotal}</span>
              </div>
              {(invoiceOrder.couponDiscount ?? 0) > 0 ? <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({invoiceOrder.couponCode || "PROMO"})</span>
                  <span className="font-mono tabular-nums">-₹{invoiceOrder.couponDiscount}</span>
                </div> : invoiceOrder.discountAmount > 0 && (invoiceOrder.walletCoinsUsed ?? 0) === 0 && <div className="flex justify-between text-emerald-700">
                    <span>Discount {invoiceOrder.couponCode ? `(${invoiceOrder.couponCode})` : ""}</span>
                    <span className="font-mono tabular-nums">-₹{invoiceOrder.discountAmount}</span>
                  </div>}
              {(invoiceOrder.walletCoinsUsed ?? 0) > 0 && <div className="flex justify-between text-emerald-700">
                  <span>Wallet Coins Redeemed ({invoiceOrder.walletCoinsUsed} Coins)</span>
                  <span className="font-mono tabular-nums">-₹{invoiceOrder.walletCoinsUsed}</span>
                </div>}
              {(invoiceOrder.walletPenaltyApplied ?? 0) > 0 && <div className="flex justify-between text-amber-800">
                  <span>Pending Wallet Penalty Settled</span>
                  <span className="font-mono tabular-nums">+₹{invoiceOrder.walletPenaltyApplied}</span>
                </div>}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {invoiceOrder.deliveryFee === 0 ? "FREE" : `\u20B9${invoiceOrder.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tip</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.tipAmount}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.totalAmount}</span>
              </div>
              <div className="flex justify-between pt-2 text-[11px] text-stone-500">
                <span>Payment: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})</span>
                {invoiceOrder.utrNumber && <span className="font-mono">UTR: {invoiceOrder.utrNumber}</span>}
              </div>
              {invoiceOrder.refundStatus && invoiceOrder.refundStatus !== "None" && <div className="flex justify-between text-[11px] font-semibold text-amber-700">
                  <span>Refund Status</span>
                  <span>{invoiceOrder.refundStatus}</span>
                </div>}
            </div>

            <button
    type="button"
    onClick={() => window.print()}
    className="mt-5 w-full rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white print:hidden"
  >
              Print / Save PDF Invoice
            </button>
          </div>
        </div>}

      <StoreFooter />
    </div>;
}
export {
  OrderHistoryPage
};

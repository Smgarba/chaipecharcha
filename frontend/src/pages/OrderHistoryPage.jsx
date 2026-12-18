import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bike,
  Lock,
  MessageSquareText,
  Phone,
  Printer,
  RotateCcw,
  Search,
  X
} from "lucide-react";
import { RejectedPaymentActionBox } from "../components/RejectedPaymentActionBox.jsx";
import { RetryOrderPaymentModal } from "../components/RetryOrderPaymentModal.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest, ensureSocketConnected, getAuthToken } from "../services/api.js";

function orderBelongsToUser(order, user) {
  if (!order || !user) return false;
  if (order.userId && order.userId === user.id) return true;
  if (!order.userId) {
    const myPhone = String(user.phone || "").replace(/\D/g, "");
    const ordPhone = String(order.customerPhone || "").replace(/\D/g, "");
    return myPhone.length >= 10 && ordPhone === myPhone;
  }
  return false;
}

function mergeOrderIntoList(prevList, incomingOrder, query) {
  const q = String(query || "").trim().toUpperCase();
  if (q && !String(incomingOrder.orderNumber || "").toUpperCase().includes(q)) {
    return prevList;
  }
  const incomingTs = new Date(incomingOrder.updatedAt || incomingOrder.createdAt || 0).getTime();
  const idx = prevList.findIndex((o) => o.id === incomingOrder.id);
  if (idx === -1) {
    return [incomingOrder, ...prevList].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  const existing = prevList[idx];
  const existingTs = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
  if (Number.isFinite(incomingTs) && Number.isFinite(existingTs) && incomingTs < existingTs) {
    return prevList;
  }
  const next = prevList.slice();
  next[idx] = incomingOrder;
  return next;
}

function OrderHistoryPage({ onRepeatOrder, onOpenAuth }) {
  const { user, refreshMe } = useAuth();
  const { menuItems } = useStoreBootstrap();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("Ordered by mistake / plan changed");
  const [retryOrderTarget, setRetryOrderTarget] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const requestSeqRef = useRef(0);
  const lastDirectUpdateRef = useRef({});
  const userRef = useRef(user);
  const appliedSearchRef = useRef(appliedSearch);
  const ordersRef = useRef(orders);

  userRef.current = user;
  appliedSearchRef.current = appliedSearch;
  ordersRef.current = orders;

  const fetchOrders = useCallback(async (orderNumberOverride, opts = {}) => {
    const activeUser = userRef.current;
    if (!activeUser) {
      setOrders([]);
      return;
    }
    const seq = ++requestSeqRef.current;
    if (!opts.silent) setLoading(true);
    try {
      const qVal = typeof orderNumberOverride === "string" ? orderNumberOverride : appliedSearchRef.current;
      const qs = qVal.trim() ? `?orderNumber=${encodeURIComponent(qVal.trim())}` : "";
      const res = await apiRequest(`/api/orders/mine${qs}`);
      if (seq !== requestSeqRef.current) return;
      setOrders(Array.isArray(res.orders) ? res.orders : []);
    } catch {
      // Preserve existing orders on transient network hiccups
    } finally {
      if (!opts.silent && seq === requestSeqRef.current) setLoading(false);
    }
  }, []);

  const userId = user?.id || null;

  useEffect(() => {
    if (!userId) {
      setOrders([]);
      return;
    }
    fetchOrders(appliedSearch, { silent: ordersRef.current.length > 0 });
    const socket = ensureSocketConnected();
    const joinUserRoom = () => {
      socket.emit("join:user", { token: getAuthToken() || undefined });
    };
    if (socket.connected) joinUserRoom();

    const handleConnect = () => {
      joinUserRoom();
      fetchOrders(appliedSearchRef.current, { silent: true });
    };
    const handleOrderPayload = (payload) => {
      const ord = payload?.order;
      if (ord && orderBelongsToUser(ord, userRef.current)) {
        lastDirectUpdateRef.current[ord.id] = Date.now();
        setOrders((prev) => mergeOrderIntoList(prev, ord, appliedSearchRef.current));
        setInvoiceOrder((prev) => (prev && prev.id === ord.id ? ord : prev));
        return;
      }
      if (!ord) {
        fetchOrders(appliedSearchRef.current, { silent: true });
      }
    };
    const handleOrdersPing = (payload) => {
      const oid = payload?.orderId;
      if (oid && Date.now() - (lastDirectUpdateRef.current[oid] || 0) < 2000) {
        return;
      }
      if (!oid || ordersRef.current.some((o) => o.id === oid)) {
        fetchOrders(appliedSearchRef.current, { silent: true });
      }
    };

    socket.on("connect", handleConnect);
    socket.on("order:created", handleOrderPayload);
    socket.on("order:updated", handleOrderPayload);
    socket.on("delivery:stage_updated", handleOrderPayload);
    socket.on("orders:updated", handleOrdersPing);

    const fallbackTimer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (!socket.connected) {
        fetchOrders(appliedSearchRef.current, { silent: true });
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOrders(appliedSearchRef.current, { silent: true });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(fallbackTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
      socket.off("connect", handleConnect);
      socket.off("order:created", handleOrderPayload);
      socket.off("order:updated", handleOrderPayload);
      socket.off("delivery:stage_updated", handleOrderPayload);
      socket.off("orders:updated", handleOrdersPing);
    };
  }, [userId, appliedSearch, fetchOrders]);

  const handleRepeat = (order) => {
    const newLines = [];
    for (const item of order.items) {
      const menuItem = menuItems.find((m) => m.id === item.menuItemId);
      if (!menuItem || !menuItem.isAvailable) continue;
      const cartKey = `${menuItem.id}::${item.variantName || ""}::${(item.addonNames || []).slice().sort().join(",")}`;
      newLines.push({
        cartKey,
        menuItem,
        variantName: item.variantName,
        addonNames: item.addonNames || [],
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

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      const res = await apiRequest(`/api/orders/${cancelTarget.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({
          reason: cancelReason,
          customerPhone: cancelTarget.customerPhone
        })
      });
      setCancelTarget(null);
      setToastMsg(
        res.codBlockedNow
          ? `Order ${res.order.orderNumber} cancelled. 2 COD cancellations reached — COD is now disabled.`
          : `Order ${res.order.orderNumber} cancelled.`
      );
      setTimeout(() => setToastMsg(""), 4500);
      await fetchOrders(appliedSearch);
      refreshMe();
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : "Unable to cancel order.");
      setTimeout(() => setToastMsg(""), 4000);
    }
  };

  const filtered = orders.filter((o) => {
    if (statusFilter === "Active") {
      return (
        ["New", "Accepted", "Preparing", "Ready", "Out for Delivery"].includes(o.status) ||
        (o.paymentStatus === "Rejected" && o.status !== "Cancelled" && o.status !== "Delivered")
      );
    }
    if (statusFilter === "Delivered") return o.status === "Delivered";
    if (statusFilter === "Cancelled") return o.status === "Cancelled" || o.status === "Rejected";
    return true;
  });

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-stone-950">
      <SeoHead
        title="Track Order & Past Invoices | Chai Pe Charcha — Powered by ITN"
        description="Track your live late-night chai delivery stage in Indore, view itemized GST invoices, or repeat past orders in one tap."
        canonicalPath="/orders"
      />

      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-amber-500 dark:text-stone-950">
          {toastMsg}
        </div>
      )}

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end dark:border-stone-800">
          <div>
            <h1 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
              My Orders &amp; Invoices
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {user
                ? `Showing full order history for ${user.email} (search stays strictly scoped to your account).`
                : "Sign in or sign up to view your orders, track status, and search by order number."}
            </p>
          </div>

          {user && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedSearch(orderSearch.trim());
              }}
              className="flex gap-2"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Your Order # (e.g. ITN-2041)"
                  className="rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 font-mono text-xs uppercase dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
              >
                Find My Order
              </button>
              {appliedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderSearch("");
                    setAppliedSearch("");
                  }}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
                >
                  Show All
                </button>
              )}
            </form>
          )}
        </div>

        {!user ? (
          <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs dark:border-stone-800 dark:bg-stone-900">
            <Lock className="mx-auto h-10 w-10 text-amber-700 dark:text-amber-400" />
            <h2 className="mt-3 font-display text-xl font-bold text-stone-900 dark:text-stone-100">
              Sign In Required to Check Orders
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              Security aur privacy ke liye, bina sign up / sign in kiye koi order check nahi kiya ja sakta. Apne account se sign in karke aap apne orders aur invoices dekh sakte hain.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-5 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-800"
            >
              Sign In / Create Account
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {["All", "Active", "Delivered", "Cancelled"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    statusFilter === s
                      ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950"
                      : "border border-stone-200 bg-white text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-4">
              {loading && orders.length === 0 ? (
                <p className="text-sm text-stone-500">Loading order history...</p>
              ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                  {appliedSearch
                    ? `No order matching "${appliedSearch}" was found in your account.`
                    : "No orders found for this filter."}
                </div>
              ) : (
                filtered.map((ord) => {
                  const canCancel =
                    ["New", "Accepted", "Preparing"].includes(ord.status) && !ord.kitchenDispatched;
                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                        <div className="text-xs">
                          <span className="font-mono text-sm font-bold text-stone-900 dark:text-stone-100">
                            {ord.orderNumber}
                          </span>
                          <span className="mx-2 text-stone-400">·</span>
                          <span
                            className={`font-semibold ${
                              ord.status === "Rejected" || ord.status === "Cancelled"
                                ? "text-red-600 dark:text-red-400"
                                : ord.status === "Delivered"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-amber-800 dark:text-amber-400"
                            }`}
                          >
                            {ord.status}
                          </span>
                          <span className="mx-2 text-stone-400">·</span>
                          <span className="text-stone-500">
                            {new Date(ord.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <span className="font-mono text-base font-bold tabular-nums">
                          ₹{ord.totalAmount}
                        </span>
                      </div>

                      <div className="mt-3">
                        <RejectedPaymentActionBox
                          order={ord}
                          user={user}
                          onOpenPayAgain={(o) => setRetryOrderTarget(o)}
                          onOrderUpdated={async (_updatedOrder, msg) => {
                            if (msg) {
                              setToastMsg(msg);
                              setTimeout(() => setToastMsg(""), 4500);
                            }
                            await fetchOrders(appliedSearch);
                            refreshMe();
                          }}
                        />
                      </div>

                      {(Array.isArray(ord.adminMessages) && ord.adminMessages.length > 0
                        ? ord.adminMessages
                        : ord.adminReply && !ord.adminReply.startsWith("Customer ") && !ord.adminReply.startsWith("Aapka payment decline")
                        ? [{ id: "legacy_reply", text: ord.adminReply, source: "admin", at: ord.updatedAt }]
                        : []
                      ).map((msg) => (
                        <div
                          key={msg.id}
                          className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/30"
                        >
                          <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-amber-900 dark:text-amber-300">
                              {msg.source === "kitchen" ? "Kitchen Message" : "Admin Message"}
                              {msg.senderName ? ` (${msg.senderName})` : ""}:{" "}
                            </span>
                            <span className="text-stone-800 dark:text-stone-200">{msg.text}</span>
                          </div>
                        </div>
                      ))}

                      {ord.deliveryPartnerName && (() => {
                        const cleanPhone = String(ord.deliveryPartnerPhone || "").replace(/\D/g, "");
                        const canCall = cleanPhone.length >= 10 && !["Delivered", "Cancelled", "Rejected"].includes(ord.status);
                        return (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/35">
                            <div className="min-w-0 space-y-0.5">
                              <p className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                                <Bike className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                <span>Delivery Partner: {ord.deliveryPartnerName}</span>
                                <span className="rounded bg-emerald-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200">
                                  {ord.deliveryStage || "Assigned"}
                                </span>
                              </p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                                {ord.deliveryPartnerVehicleNumber && (
                                  <span className="font-mono font-semibold uppercase">
                                    Vehicle: {ord.deliveryPartnerVehicleNumber}
                                  </span>
                                )}
                                {cleanPhone.length >= 10 && (
                                  <span className="font-mono">+91 {cleanPhone.slice(-10)}</span>
                                )}
                              </div>
                            </div>
                            {canCall && (
                              <a
                                href={`tel:${cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone}`}
                                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#007537] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#00612d]"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                Call Delivery Partner
                              </a>
                            )}
                          </div>
                        );
                      })()}

                      {ord.cancelReason && (
                        <div className="mt-2.5 rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-700 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-300">
                          <span className="font-semibold">Status Reason: </span>
                          {ord.cancelReason}
                        </div>
                      )}

                      <div className="mt-3 space-y-1 text-xs text-stone-600 dark:text-stone-300">
                        {ord.items.map((i, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {i.qty}× {i.name} {i.variantName ? `(${i.variantName})` : ""}
                            </span>
                            <span className="font-mono tabular-nums">₹{i.lineTotal}</span>
                          </div>
                        ))}
                      </div>

                      {(ord.couponCode || (ord.walletCoinsUsed || 0) > 0) && (
                        <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                          {ord.couponCode && (
                            <span>
                              Coupon Applied: {ord.couponCode}
                              {(ord.couponDiscount || 0) > 0 ? ` (-₹${ord.couponDiscount})` : ""}
                              {(ord.cashbackEarned || 0) > 0 ? ` (+${ord.cashbackEarned} Coins)` : ""}
                            </span>
                          )}
                          {(ord.walletCoinsUsed || 0) > 0 && (
                            <span>Wallet Coins Redeemed: {ord.walletCoinsUsed} Coins</span>
                          )}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
                        <span className="text-stone-500">
                          {ord.area} · {ord.paymentMethod} ({ord.paymentStatus})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(ord)}
                              className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                            >
                              Cancel Order
                            </button>
                          )}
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
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>

      {/* Cancel Order Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-xl dark:border-stone-800 dark:bg-stone-900">
            <h3 className="font-display text-lg font-bold">Cancel Order {cancelTarget.orderNumber}?</h3>
            <p className="mt-1 text-xs text-stone-500">
              {cancelTarget.paymentMethod === "COD"
                ? `Cancelling a COD order deducts a 10% fee (₹${Math.max(
                    1,
                    Math.round(cancelTarget.totalAmount * 0.1)
                  )}) into your Tapri Wallet. 2 COD cancellations disable COD until 2 prepaid UPI orders.`
                : "Verified UPI orders will be flagged for instant refund processing."}
            </p>
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="mt-3 w-full rounded-lg border border-stone-300 p-2 text-xs dark:border-stone-700 dark:bg-stone-950"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleCancelConfirm}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Preview Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4">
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
            <h2 className="mt-1 font-display text-xl font-bold">
              Tax Invoice #{invoiceOrder.orderNumber}
            </h2>
            <p className="text-xs text-stone-500">
              {invoiceOrder.customerName} · {invoiceOrder.customerPhone}
            </p>
            <p className="text-xs text-stone-500">
              {invoiceOrder.address}, {invoiceOrder.area}, Indore
            </p>

            <div className="mt-4 border-y border-stone-200 py-3 text-xs">
              {invoiceOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-1">
                  <span>
                    {item.qty}× {item.name}
                  </span>
                  <span className="font-mono tabular-nums">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">₹{invoiceOrder.subtotal}</span>
              </div>
              {(invoiceOrder.couponDiscount ?? 0) > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({invoiceOrder.couponCode || "PROMO"})</span>
                  <span className="font-mono tabular-nums">-₹{invoiceOrder.couponDiscount}</span>
                </div>
              ) : (
                invoiceOrder.discountAmount > 0 &&
                (invoiceOrder.walletCoinsUsed ?? 0) === 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount {invoiceOrder.couponCode ? `(${invoiceOrder.couponCode})` : ""}</span>
                    <span className="font-mono tabular-nums">-₹{invoiceOrder.discountAmount}</span>
                  </div>
                )
              )}
              {(invoiceOrder.walletCoinsUsed ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Wallet Coins Redeemed ({invoiceOrder.walletCoinsUsed} Coins)</span>
                  <span className="font-mono tabular-nums">-₹{invoiceOrder.walletCoinsUsed}</span>
                </div>
              )}
              {(invoiceOrder.walletPenaltyApplied ?? 0) > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span>Pending Wallet Penalty Settled</span>
                  <span className="font-mono tabular-nums">+₹{invoiceOrder.walletPenaltyApplied}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {invoiceOrder.deliveryFee === 0 ? "FREE" : `₹${invoiceOrder.deliveryFee}`}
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
                <span>
                  Payment: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})
                </span>
                {invoiceOrder.utrNumber && <span className="font-mono">UTR: {invoiceOrder.utrNumber}</span>}
              </div>
              {invoiceOrder.refundStatus && invoiceOrder.refundStatus !== "None" && (
                <div className="flex justify-between text-[11px] font-semibold text-amber-700">
                  <span>Refund Status</span>
                  <span>{invoiceOrder.refundStatus}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="mt-5 w-full rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white print:hidden"
            >
              Print / Save PDF Invoice
            </button>
          </div>
        </div>
      )}

      <RetryOrderPaymentModal
        order={retryOrderTarget}
        user={user}
        onClose={() => setRetryOrderTarget(null)}
        onSuccess={async (_updatedOrder, msg) => {
          if (msg) {
            setToastMsg(msg);
            setTimeout(() => setToastMsg(""), 4500);
          }
          await fetchOrders(appliedSearch);
          refreshMe();
        }}
      />

      <StoreFooter />
    </div>
  );
}

export { OrderHistoryPage };

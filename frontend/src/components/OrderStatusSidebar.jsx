import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bike,
  ChevronLeft,
  Clock,
  MessageSquareText,
  PackageCheck,
  Phone,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  X
} from "lucide-react";
import { RejectedPaymentActionBox } from "./RejectedPaymentActionBox.jsx";
import { RetryOrderPaymentModal } from "./RetryOrderPaymentModal.jsx";
import { apiRequest, ensureSocketConnected, getAuthToken } from "../services/api.js";

const ORDER_STEPS = ["New", "Accepted", "Preparing", "Ready", "Out for Delivery", "Delivered"];

function getStepIndex(status) {
  const idx = ORDER_STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
}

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

function OrderStatusSidebar({
  open,
  onOpenChange,
  user,
  onOpenAuth,
  onRepeatOrder,
  onOrderUpdated
}) {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchNumber, setSearchNumber] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [cancelOrderTarget, setCancelOrderTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("Ordered by mistake / plan changed");
  const [retryOrderTarget, setRetryOrderTarget] = useState(null);
  const [actionMsg, setActionMsg] = useState("");
  const requestSeqRef = useRef(0);
  const lastDirectUpdateRef = useRef({});
  const userRef = useRef(user);
  const activeQueryRef = useRef(activeQuery);
  const ordersRef = useRef(orders);

  userRef.current = user;
  activeQueryRef.current = activeQuery;
  ordersRef.current = orders;

  const isStaffRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/delivery-partner");

  const fetchMyOrders = useCallback(async (orderNumberOverride, opts = {}) => {
    const activeUser = userRef.current;
    if (!activeUser) {
      setOrders([]);
      return;
    }
    const seq = ++requestSeqRef.current;
    if (!opts.silent) setLoading(true);
    try {
      const qVal = typeof orderNumberOverride === "string" ? orderNumberOverride : activeQueryRef.current;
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
    fetchMyOrders(activeQuery, { silent: ordersRef.current.length > 0 });
    const socket = ensureSocketConnected();
    const joinUserRoom = () => {
      socket.emit("join:user", { token: getAuthToken() || undefined });
    };
    if (socket.connected) joinUserRoom();

    const handleConnect = () => {
      joinUserRoom();
      fetchMyOrders(activeQueryRef.current, { silent: true });
    };
    const handleOrderPayload = (payload) => {
      const ord = payload?.order;
      if (ord && orderBelongsToUser(ord, userRef.current)) {
        lastDirectUpdateRef.current[ord.id] = Date.now();
        setOrders((prev) => mergeOrderIntoList(prev, ord, activeQueryRef.current));
        return;
      }
      if (!ord) {
        fetchMyOrders(activeQueryRef.current, { silent: true });
      }
    };
    const handleOrdersPing = (payload) => {
      const oid = payload?.orderId;
      if (oid && Date.now() - (lastDirectUpdateRef.current[oid] || 0) < 2000) {
        return;
      }
      if (!oid || ordersRef.current.some((o) => o.id === oid)) {
        fetchMyOrders(activeQueryRef.current, { silent: true });
      }
    };

    socket.on("connect", handleConnect);
    socket.on("order:created", handleOrderPayload);
    socket.on("order:updated", handleOrderPayload);
    socket.on("delivery:stage_updated", handleOrderPayload);
    socket.on("orders:updated", handleOrdersPing);

    // Fallback poll ONLY while socket is disconnected and tab is visible
    const fallbackTimer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const hasActive = ordersRef.current.some((o) =>
        ["New", "Accepted", "Preparing", "Ready", "Out for Delivery"].includes(o.status) ||
        (o.paymentStatus === "Rejected" && o.status !== "Cancelled" && o.status !== "Delivered")
      );
      if (!socket.connected && (hasActive || open)) {
        fetchMyOrders(activeQueryRef.current, { silent: true });
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchMyOrders(activeQueryRef.current, { silent: true });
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
  }, [userId, activeQuery, open, fetchMyOrders]);

  useEffect(() => {
    if (open && userId) {
      fetchMyOrders(activeQueryRef.current, { silent: ordersRef.current.length > 0 });
    }
  }, [open, userId, fetchMyOrders]);

  const activeOrders = orders.filter(
    (o) =>
      ["New", "Accepted", "Preparing", "Ready", "Out for Delivery"].includes(o.status) ||
      (o.paymentStatus === "Rejected" && o.status !== "Cancelled" && o.status !== "Delivered")
  );
  const historyOrders = orders.filter((o) => !activeOrders.some((a) => a.id === o.id));
  const declinedOrders = orders.filter(
    (o) => o.paymentStatus === "Rejected" && o.status !== "Cancelled" && o.status !== "Delivered"
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveQuery(searchNumber.trim());
  };

  const handleConfirmCancel = async () => {
    if (!cancelOrderTarget) return;
    try {
      const res = await apiRequest(`/api/orders/${cancelOrderTarget.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({
          reason: cancelReason,
          customerPhone: cancelOrderTarget.customerPhone
        })
      });
      setCancelOrderTarget(null);
      setActionMsg(
        res.codBlockedNow
          ? `Order ${res.order.orderNumber} cancelled. 2 COD cancellations reached — COD is now disabled.`
          : `Order ${res.order.orderNumber} cancelled.`
      );
      setTimeout(() => setActionMsg(""), 4500);
      await fetchMyOrders(activeQuery);
      onOrderUpdated?.();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Unable to cancel order.");
      setTimeout(() => setActionMsg(""), 4000);
    }
  };

  if (isStaffRoute) {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Order Status and History Sidebar"
          className="fixed top-1/2 right-0 z-40 flex -translate-y-1/2 items-center gap-2 rounded-l-2xl border border-r-0 border-stone-300 bg-stone-900 px-3 py-3 text-left text-white shadow-xl transition hover:bg-amber-800 dark:border-stone-700 dark:bg-stone-800"
        >
          <ChevronLeft className="h-4 w-4 text-amber-400" />
          <div className="hidden sm:block">
            <p className="text-[11px] font-bold leading-none">Order Status</p>
            <p className="mt-1 font-mono text-[10px] tabular-nums text-amber-300">
              {user
                ? activeOrders.length > 0
                  ? `${activeOrders.length} Active`
                  : declinedOrders.length > 0
                  ? "Payment Alert"
                  : `${orders.length} History`
                : "Sign In"}
            </p>
          </div>
          <div className="relative sm:hidden">
            <ReceiptText className="h-4 w-4 text-amber-400" />
            {(activeOrders.length > 0 || declinedOrders.length > 0) && (
              <span className="absolute -top-2 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-stone-950">
                {activeOrders.length || declinedOrders.length}
              </span>
            )}
          </div>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-stone-950/60 backdrop-blur-xs"
          onClick={() => onOpenChange(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            aria-label="Order Status and History Drawer"
            className="flex h-full w-full max-w-md flex-col bg-[#FAF7F2] text-stone-900 shadow-2xl dark:bg-stone-900 dark:text-stone-100"
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
              <div>
                <h2 className="font-display text-xl font-bold">Order Status &amp; History</h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {user ? `Signed in as ${user.email}` : "Sign in to view & track your orders"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {user && (
                  <button
                    type="button"
                    onClick={() => fetchMyOrders(activeQuery)}
                    title="Refresh order status"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close sidebar"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {actionMsg && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  {actionMsg}
                </div>
              )}

              {!user ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-xs dark:border-stone-800 dark:bg-stone-950">
                  <ShoppingBag className="mx-auto h-10 w-10 text-amber-700 dark:text-amber-400" />
                  <h3 className="mt-3 font-display text-lg font-bold">Sign In Required for Orders</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                    Order place karne, live kitchen reply dekhne, ya apna order number search karne ke liye ek baar sign in ya sign up karein.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenAuth();
                    }}
                    className="mt-4 min-h-[42px] w-full rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-800"
                  >
                    Sign In / Create Account
                  </button>
                </div>
              ) : (
                <>
                  {/* Scoped Order Number Search (strictly user's own orders) */}
                  <form onSubmit={handleSearchSubmit} className="space-y-1.5">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-stone-400" />
                        <input
                          type="search"
                          value={searchNumber}
                          onChange={(e) => setSearchNumber(e.target.value)}
                          placeholder="Search your Order # (e.g. ITN-2041)"
                          className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 font-mono text-xs uppercase dark:border-stone-700 dark:bg-stone-950"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-stone-900 px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
                      >
                        Find
                      </button>
                      {activeQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchNumber("");
                            setActiveQuery("");
                          }}
                          className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-950"
                        >
                          All
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Privacy lock: Search only shows orders placed from your account.
                    </p>
                  </form>

                  {orders.length === 0 ? (
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      {activeQuery
                        ? `No order matching "${activeQuery}" found in your account.`
                        : "You haven't placed any orders yet. Add kulhad chai to get started!"}
                    </div>
                  ) : (
                    <>
                      {/* Live / Active Orders */}
                      {activeOrders.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold tracking-wider text-stone-500 uppercase dark:text-stone-400">
                            Live Order Tracker ({activeOrders.length})
                          </h3>
                          {activeOrders.map((ord) => {
                            const currentStep = getStepIndex(ord.status);
                            const canCancel =
                              ["New", "Accepted", "Preparing"].includes(ord.status) &&
                              !ord.kitchenDispatched;
                            return (
                              <div
                                key={ord.id}
                                className="space-y-3 rounded-2xl border border-amber-300 bg-white p-4 shadow-xs dark:border-amber-800 dark:bg-stone-950"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-sm font-bold">{ord.orderNumber}</span>
                                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                                        {ord.status}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-stone-500">
                                      {new Date(ord.createdAt).toLocaleString()} · ETA ~{ord.etaMins} mins
                                    </p>
                                  </div>
                                  <span className="font-mono text-sm font-bold tabular-nums">
                                    ₹{ord.totalAmount}
                                  </span>
                                </div>

                                {/* Step Progress Bar */}
                                <div className="space-y-1.5">
                                  <div className="grid grid-cols-6 gap-1">
                                    {ORDER_STEPS.map((step, i) => (
                                      <div
                                        key={step}
                                        className={`h-1.5 rounded-full ${
                                          i <= currentStep
                                            ? "bg-amber-600 dark:bg-amber-400"
                                            : "bg-stone-200 dark:bg-stone-800"
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <div className="flex justify-between text-[10px] font-medium text-stone-500">
                                    <span>New</span>
                                    <span>Kitchen</span>
                                    <span>Ready</span>
                                    <span>Delivered</span>
                                  </div>
                                </div>

                                {/* Payment Decline Warning + Pay Again / UTR / COD Options */}
                                <RejectedPaymentActionBox
                                  order={ord}
                                  user={user}
                                  onOpenPayAgain={(o) => setRetryOrderTarget(o)}
                                  onOrderUpdated={async (_updatedOrder, msg) => {
                                    if (msg) {
                                      setActionMsg(msg);
                                      setTimeout(() => setActionMsg(""), 4500);
                                    }
                                    await fetchMyOrders(activeQuery);
                                    onOrderUpdated?.();
                                  }}
                                />

                                {/* Admin / Kitchen Messages (only real messages sent for this order) */}
                                {(Array.isArray(ord.adminMessages) && ord.adminMessages.length > 0
                                  ? ord.adminMessages
                                  : ord.adminReply && !ord.adminReply.startsWith("Customer ") && !ord.adminReply.startsWith("Aapka payment decline")
                                  ? [{ id: "legacy_reply", text: ord.adminReply, source: "admin", at: ord.updatedAt }]
                                  : []
                                ).map((msg) => (
                                  <div
                                    key={msg.id}
                                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/30"
                                  >
                                    <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[10px] font-bold uppercase text-amber-900 dark:text-amber-300">
                                          {msg.source === "kitchen" ? "Kitchen Message" : "Admin Message"}
                                          {msg.senderName ? ` · ${msg.senderName}` : ""}
                                        </p>
                                        {msg.at && (
                                          <span className="font-mono text-[10px] text-stone-500">
                                            {new Date(msg.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-0.5 text-stone-900 dark:text-stone-100">{msg.text}</p>
                                    </div>
                                  </div>
                                ))}

                                {ord.deliveryPartnerName && (() => {
                                  const cleanPhone = String(ord.deliveryPartnerPhone || "").replace(/\D/g, "");
                                  const canCall = cleanPhone.length >= 10 && !["Delivered", "Cancelled", "Rejected"].includes(ord.status);
                                  return (
                                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/35">
                                      <div className="min-w-0 space-y-0.5">
                                        <p className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                                          <Bike className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                          <span className="truncate">{ord.deliveryPartnerName}</span>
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
                                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[#007537] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#00612d]"
                                        >
                                          <Phone className="h-3.5 w-3.5" />
                                          Call Rider
                                        </a>
                                      )}
                                    </div>
                                  );
                                })()}

                                <p className="text-xs text-stone-600 dark:text-stone-400">
                                  {ord.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                                </p>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                                  <Link
                                    to="/orders"
                                    onClick={() => onOpenChange(false)}
                                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700"
                                  >
                                    Full Invoice
                                  </Link>
                                  {canCancel && (
                                    <button
                                      type="button"
                                      onClick={() => setCancelOrderTarget(ord)}
                                      className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                                    >
                                      Cancel Order
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Complete Order History (Always visible without searching) */}
                      {historyOrders.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold tracking-wider text-stone-500 uppercase dark:text-stone-400">
                              Order History ({historyOrders.length})
                            </h3>
                            <Link
                              to="/orders"
                              onClick={() => onOpenChange(false)}
                              className="text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400"
                            >
                              View All Invoices →
                            </Link>
                          </div>

                          {historyOrders.map((ord) => (
                            <div
                              key={ord.id}
                              className="space-y-2 rounded-2xl border border-stone-200 bg-white p-3.5 text-xs dark:border-stone-800 dark:bg-stone-950"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  {ord.status === "Delivered" ? (
                                    <PackageCheck className="h-4 w-4 text-emerald-600" />
                                  ) : (
                                    <Clock className="h-4 w-4 text-stone-400" />
                                  )}
                                  <span className="font-mono font-bold">{ord.orderNumber}</span>
                                  <span
                                    className={`font-semibold ${
                                      ord.status === "Delivered"
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-red-600 dark:text-red-400"
                                    }`}
                                  >
                                    {ord.status}
                                  </span>
                                </div>
                                <span className="font-mono font-bold tabular-nums">₹{ord.totalAmount}</span>
                              </div>

                              <RejectedPaymentActionBox
                                order={ord}
                                user={user}
                                onOpenPayAgain={(o) => setRetryOrderTarget(o)}
                                onOrderUpdated={async (_updatedOrder, msg) => {
                                  if (msg) {
                                    setActionMsg(msg);
                                    setTimeout(() => setActionMsg(""), 4500);
                                  }
                                  await fetchMyOrders(activeQuery);
                                  onOrderUpdated?.();
                                }}
                              />

                              {Array.isArray(ord.adminMessages) && ord.adminMessages.length > 0 ? (
                                <div className="space-y-1.5">
                                  {ord.adminMessages.map((msg) => (
                                    <div
                                      key={msg.id}
                                      className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-stone-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-stone-200"
                                    >
                                      <span className="font-bold text-amber-900 dark:text-amber-300">
                                        {msg.source === "kitchen" ? "Kitchen" : "Admin"}:
                                      </span>{" "}
                                      {msg.text}
                                    </div>
                                  ))}
                                </div>
                              ) : ord.adminReply && !ord.adminReply.startsWith("Customer ") && !ord.adminReply.startsWith("Aapka payment decline") ? (
                                <p className="rounded-lg bg-stone-50 px-2.5 py-1.5 text-[11px] text-stone-600 dark:bg-stone-900 dark:text-stone-300">
                                  Admin Message: {ord.adminReply}
                                </p>
                              ) : null}
                              {ord.cancelReason && (
                                <p className="rounded-lg bg-stone-50 px-2.5 py-1.5 text-[11px] text-stone-600 dark:bg-stone-900 dark:text-stone-300">
                                  Reason: {ord.cancelReason}
                                </p>
                              )}

                              <p className="text-stone-600 dark:text-stone-400">
                                {ord.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                              </p>

                              <div className="flex items-center justify-between pt-1 text-[11px] text-stone-500">
                                <span>{new Date(ord.createdAt).toLocaleDateString()}</span>
                                {onRepeatOrder && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRepeatOrder(ord);
                                      onOpenChange(false);
                                    }}
                                    className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-amber-400"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    Reorder
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {cancelOrderTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
            <h3 className="font-display text-lg font-bold">
              Cancel Order {cancelOrderTarget.orderNumber}?
            </h3>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              {cancelOrderTarget.paymentMethod === "COD"
                ? `Cancelling a COD order applies a 10% fee (₹${Math.max(
                    1,
                    Math.round(cancelOrderTarget.totalAmount * 0.1)
                  )}) to your wallet. 2 COD cancellations disable COD on your account.`
                : "Verified UPI orders will automatically be marked for refund."}
            </p>
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="mt-3 w-full rounded-xl border border-stone-300 p-2.5 text-xs dark:border-stone-700 dark:bg-stone-950"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold dark:border-stone-700"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      <RetryOrderPaymentModal
        order={retryOrderTarget}
        user={user}
        onClose={() => setRetryOrderTarget(null)}
        onSuccess={async (_updatedOrder, msg) => {
          if (msg) {
            setActionMsg(msg);
            setTimeout(() => setActionMsg(""), 4500);
          }
          await fetchMyOrders(activeQuery);
          onOrderUpdated?.();
        }}
      />
    </>
  );
}

export { OrderStatusSidebar };

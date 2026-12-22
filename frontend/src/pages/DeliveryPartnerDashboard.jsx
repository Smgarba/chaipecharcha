import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Bell,
  Bike,
  CheckCircle2,
  KeyRound,
  MapPin,
  MessageCircle,
  Power,
  QrCode,
  Save,
  Volume2,
  X
} from "lucide-react";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { apiRequest, ensureSocketConnected } from "../services/api.js";
import { playOrderChime } from "../utils/soundAlert.js";
function DeliveryPartnerDashboard() {
  const [phoneInput, setPhoneInput] = useState("9981001122");
  const [registerName, setRegisterName] = useState("");
  const [registerVehicle, setRegisterVehicle] = useState("");
  const [registerUpi, setRegisterUpi] = useState("");
  const [needsRegister, setNeedsRegister] = useState(false);
  const [partner, setPartner] = useState(null);
  const [partnerUpiEdit, setPartnerUpiEdit] = useState("");
  const [orders, setOrders] = useState([]);
  const [notices, setNotices] = useState([]);
  const [upiVpa, setUpiVpa] = useState("indori.teanight@upi");
  const [upiPayeeName, setUpiPayeeName] = useState("chuskify");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [codOrder, setCodOrder] = useState(null);
  const [codQrUrl, setCodQrUrl] = useState("");
  const [otpOrder, setOtpOrder] = useState(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpCodMode, setOtpCodMode] = useState(null);
  const [sosOpen, setSosOpen] = useState(false);
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  const loadPartnerData = async (pid) => {
    const res = await apiRequest(`/api/delivery/partners/${pid}/orders`);
    setPartner(res.partner);
    setPartnerUpiEdit(res.partner.upiId || "");
    setOrders(res.orders);
    setNotices(res.notices);
    setUpiVpa(res.upiVpa);
    setUpiPayeeName(res.upiPayeeName);
  };
  useEffect(() => {
    if (!partner) return;
    const socket = ensureSocketConnected();
    const joinPartner = () => socket.emit("join:partner", partner.id);
    if (socket.connected) joinPartner();
    const onConnect = () => {
      joinPartner();
      loadPartnerData(partner.id).catch(() => void 0);
    };
    const onUpdate = () => {
      loadPartnerData(partner.id).catch(() => void 0);
      if (soundEnabled) playOrderChime(true);
    };
    socket.on("connect", onConnect);
    socket.on("order:updated", onUpdate);
    socket.on("delivery:stage_updated", onUpdate);
    socket.on("delivery:partners_updated", onUpdate);
    socket.on("delivery:notices_updated", onUpdate);
    socket.on("orders:updated", onUpdate);
    return () => {
      socket.off("connect", onConnect);
      socket.off("order:updated", onUpdate);
      socket.off("delivery:stage_updated", onUpdate);
      socket.off("delivery:partners_updated", onUpdate);
      socket.off("delivery:notices_updated", onUpdate);
      socket.off("orders:updated", onUpdate);
    };
  }, [partner?.id, soundEnabled]);
  useEffect(() => {
    if (!codOrder) return;
    const uri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(
      upiPayeeName
    )}&am=${codOrder.totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`COD-${codOrder.orderNumber}`)}`;
    QRCode.toDataURL(uri, { width: 200, margin: 2 }).then(setCodQrUrl).catch(() => setCodQrUrl(""));
  }, [codOrder, upiPayeeName, upiVpa]);
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/delivery/login", {
        method: "POST",
        body: JSON.stringify({
          phone: phoneInput,
          name: needsRegister ? registerName : void 0,
          vehicleNumber: needsRegister ? registerVehicle : void 0,
          upiId: needsRegister ? registerUpi : void 0
        })
      });
      setPartner(res.partner);
      setPartnerUpiEdit(res.partner.upiId || "");
      setUpiVpa(res.upiVpa);
      setUpiPayeeName(res.upiPayeeName);
      await loadPartnerData(res.partner.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed";
      setError(msg);
      if (msg.toLowerCase().includes("register")) {
        setNeedsRegister(true);
      }
    }
  };
  const handleSavePartnerUpi = async (e) => {
    e.preventDefault();
    if (!partner || !partnerUpiEdit.includes("@")) {
      setError("Enter a valid UPI ID (e.g. name@okaxis)");
      return;
    }
    setError("");
    try {
      const res = await apiRequest(`/api/delivery/partners/${partner.id}/upi`, {
        method: "PATCH",
        body: JSON.stringify({ upiId: partnerUpiEdit })
      });
      setPartner(res.partner);
      notify("Rider settlement UPI ID saved!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save UPI ID");
    }
  };
  const toggleOnline = async () => {
    if (!partner) return;
    setError("");
    try {
      const res = await apiRequest(
        `/api/delivery/partners/${partner.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ isOnline: !partner.isOnline })
        }
      );
      setPartner(res.partner);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot change status");
    }
  };
  const advanceStage = async (orderId, stage, codCollectionMode, deliveryOtp) => {
    if (!partner) return false;
    setError("");
    try {
      await apiRequest(`/api/delivery/orders/${orderId}/stage`, {
        method: "POST",
        body: JSON.stringify({
          partnerId: partner.id,
          stage,
          codCollectionMode,
          ...(deliveryOtp ? { deliveryOtp } : {})
        })
      });
      setCodOrder(null);
      setOtpOrder(null);
      setOtpInput("");
      setOtpError("");
      setOtpCodMode(null);
      await loadPartnerData(partner.id);
      if (stage === "Delivered") notify("OTP verified! Order marked Delivered.");
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to update stage";
      if (stage === "Delivered") {
        setOtpError(msg);
      } else {
        setError(msg);
      }
      return false;
    }
  };
  const openDeliveryOtpModal = (ord, mode = null) => {
    setCodOrder(null);
    setOtpOrder(ord);
    setOtpCodMode(mode);
    setOtpInput("");
    setOtpError("");
  };
  const activeOrders = orders.filter((o) => o.status !== "Delivered" && o.status !== "Cancelled");
  const completedOrders = orders.filter((o) => o.status === "Delivered");
  const pendingAcceptCount = activeOrders.filter((o) => o.deliveryStage === "Assigned").length;
  useEffect(() => {
    if (!partner?.isOnline || !soundEnabled || pendingAcceptCount === 0) return;
    playOrderChime(true);
    const interval = setInterval(() => {
      playOrderChime(true);
    }, 3500);
    return () => clearInterval(interval);
  }, [partner?.isOnline, soundEnabled, pendingAcceptCount]);
  return <div className="min-h-screen bg-[#FAF7F2] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <SeoHead
    title="Delivery Partner Shift Console | chuskify"
    description="Night delivery partner portal for chuskify Indore."
    canonicalPath="/delivery-partner"
    noIndex
  />
      {toast && <div className="fixed top-20 right-4 z-50 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>}

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!partner ? <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
              <Bike className="h-5 w-5" />
              <span className="font-mono text-xs font-semibold uppercase">ITN Fleet Operations</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold">Delivery Partner Portal</h1>
            <p className="mt-1 text-xs text-stone-500">
              Sign in with your 10-digit registered mobile number or register with your payout UPI ID.
            </p>

            {error && <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>}

            <form onSubmit={handleLogin} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold">10-Digit Mobile Number</label>
                <input
    type="tel"
    required
    value={phoneInput}
    onChange={(e) => setPhoneInput(e.target.value)}
    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 font-mono text-sm dark:border-stone-700 dark:bg-stone-950"
  />
              </div>

              {needsRegister && <>
                  <input
    type="text"
    required
    value={registerName}
    onChange={(e) => setRegisterName(e.target.value)}
    placeholder="Full Name"
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    required
    value={registerVehicle}
    onChange={(e) => setRegisterVehicle(e.target.value)}
    placeholder="Vehicle No (e.g. MP09-XY-1234)"
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs uppercase dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    required
    value={registerUpi}
    onChange={(e) => setRegisterUpi(e.target.value)}
    placeholder="Your UPI ID for Payouts/COD QR (e.g. rahul@ybl)"
    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                </>}

              <button
    type="submit"
    className="w-full rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
  >
                {needsRegister ? "Register & Enter Shift" : "Sign In to Shift"}
              </button>

              <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-600 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400">
                Active demo riders:{" "}
                <button type="button" onClick={() => setPhoneInput("9981001122")} className="font-mono underline">
                  9981001122 (Deepak)
                </button>{" "}
                ·{" "}
                <button type="button" onClick={() => setPhoneInput("9981003344")} className="font-mono underline">
                  9981003344 (Arjun)
                </button>
              </div>
            </form>
          </div> : <div className="space-y-6">
            {
    /* Top Status Bar */
  }
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
              <div>
                <p className="font-mono text-xs text-amber-800 dark:text-amber-400">
                  {partner.vehicleNumber} · {partner.zone}
                </p>
                <h1 className="font-display text-2xl font-bold">{partner.name}</h1>
                <p className="mt-0.5 font-mono text-[11px] text-stone-500">
                  Partner UPI: {partner.upiId || "Not set"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
    type="button"
    onClick={() => setSoundEnabled((v) => !v)}
    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${soundEnabled && pendingAcceptCount > 0 && partner.isOnline ? "border-red-400 bg-red-50 text-red-800" : "border-stone-300 dark:border-stone-700"}`}
  >
                  <Volume2 className="h-4 w-4" />
                  {soundEnabled ? pendingAcceptCount > 0 && partner.isOnline ? `Ringing (${pendingAcceptCount})` : "Bell On" : "Muted"}
                </button>
                <button
    type="button"
    onClick={toggleOnline}
    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${partner.isOnline ? "bg-emerald-700 hover:bg-emerald-800" : "bg-stone-700 hover:bg-stone-800"}`}
  >
                  <Power className="h-4 w-4" />
                  {partner.isOnline ? "Online \xB7 Accepting Drops" : "Offline"}
                </button>
                <button
    type="button"
    onClick={() => setSosOpen(true)}
    className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white"
  >
                  <AlertTriangle className="h-4 w-4" />
                  SOS
                </button>
              </div>
            </div>

            {
    /* Partner Settlement UPI ID Card */
  }
            <form
    onSubmit={handleSavePartnerUpi}
    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
  >
              <div>
                <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Your Settlement UPI ID (for Admin QR Payment)
                </p>
                <p className="text-[11px] text-stone-500">
                  Admin uses this UPI ID to generate a direct payment QR when settling payouts or COD ledgers.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
    type="text"
    required
    value={partnerUpiEdit}
    onChange={(e) => setPartnerUpiEdit(e.target.value)}
    placeholder="partnername@okaxis"
    className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <button
    type="submit"
    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950"
  >
                  <Save className="h-3.5 w-3.5" />
                  Update UPI
                </button>
              </div>
            </form>

            {error && <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>}

            {
    /* Earnings & COD Ledger */
  }
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Total Deliveries</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{partner.totalDeliveries}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Total Earnings</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">₹{partner.totalEarnings}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">COD Cash Held</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-700">₹{partner.codCashHeld}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">COD UPI Collected</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">₹{partner.codUpiCollected}</p>
              </div>
            </div>

            {
    /* Dispatch Noticeboard */
  }
            {notices.length > 0 && <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  <Bell className="h-4 w-4" />
                  Ops Noticeboard
                </h2>
                <div className="mt-2 space-y-2 text-xs">
                  {notices.map((n) => <div key={n.id}>
                      <span className="font-bold">{n.title}:</span> {n.message}
                    </div>)}
                </div>
              </div>}

            {
    /* Active Assigned Orders */
  }
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Active Drops ({activeOrders.length})</h2>
              {activeOrders.length === 0 ? <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                  No active drops assigned right now. Stay Online to receive dispatch chimes.
                </div> : activeOrders.map((ord) => <div
    key={ord.id}
    className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900"
  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                      <div>
                        <span className="font-mono text-sm font-bold">{ord.orderNumber}</span>
                        <span className="mx-2 text-stone-400">·</span>
                        <span className="text-xs font-semibold text-amber-800 dark:text-amber-400">
                          Stage: {ord.deliveryStage}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-bold tabular-nums">
                        {ord.paymentMethod === "COD" ? `Collect COD \u20B9${ord.totalAmount}` : `Prepaid UPI \u20B9${ord.totalAmount}`}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 text-xs">
                      <p className="font-semibold">{ord.customerName} · {ord.customerPhone}</p>
                      <p className="flex items-start gap-1 text-stone-600 dark:text-stone-400">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        {ord.address}, {ord.area} {ord.landmark ? `(${ord.landmark})` : ""}
                      </p>
                      <p className="text-stone-500">
                        Items: {ord.items.map((i) => `${i.qty}\xD7 ${i.name}`).join(", ")}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                      {ord.deliveryStage === "Assigned" && (() => {
    const isDispatched = Boolean(ord.kitchenDispatched) || ord.status === "Ready" || ord.status === "Out for Delivery";
    return <>
                            <button
      type="button"
      disabled={!isDispatched}
      onClick={() => advanceStage(ord.id, "Accepted")}
      className="min-h-[44px] rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 dark:disabled:bg-stone-800 dark:disabled:text-stone-400"
    >
                              {isDispatched ? "Accept Drop" : "Waiting Kitchen Dispatch"}
                            </button>
                            <button
      type="button"
      onClick={() => advanceStage(ord.id, "Rejected")}
      className="min-h-[44px] rounded-lg border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700"
    >
                              Reject (Reassign)
                            </button>
                          </>;
  })()}
                      {ord.deliveryStage === "Accepted" && <button
    type="button"
    onClick={() => advanceStage(ord.id, "ArrivedAtRestaurant")}
    className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white"
  >
                          Arrived at Kitchen
                        </button>}
                      {ord.deliveryStage === "ArrivedAtRestaurant" && <button
    type="button"
    onClick={() => advanceStage(ord.id, "PickedUp")}
    className="rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white"
  >
                          Confirm Picked Up
                        </button>}
                      {ord.deliveryStage === "PickedUp" && <button
    type="button"
    onClick={() => advanceStage(ord.id, "ReachedCustomer")}
    className="rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white"
  >
                          Reached Customer Gate
                        </button>}
                      {ord.deliveryStage === "ReachedCustomer" && <button
    type="button"
    onClick={() => {
      if (ord.paymentMethod === "COD") {
        setCodOrder(ord);
      } else {
        openDeliveryOtpModal(ord, null);
      }
    }}
    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
  >
                          <CheckCircle2 className="h-4 w-4" />
                          {ord.paymentMethod === "COD" ? "Collect COD & Verify OTP" : "Verify OTP & Deliver"}
                        </button>}

                      <a
    href={`https://wa.me/91${ord.customerPhone}?text=${encodeURIComponent(
      `Namaste ${ord.customerName}, I am ${partner.name} from chuskify with your order ${ord.orderNumber}. Please share your live pin if needed!`
    )}`}
    target="_blank"
    rel="noreferrer"
    className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-stone-700"
  >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp Pin
                      </a>
                    </div>
                  </div>)}
            </div>

            {
    /* Completed Drops History */
  }
            {completedOrders.length > 0 && <div className="space-y-3">
                <h2 className="font-display text-lg font-bold">Recent Completed Drops</h2>
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      <tr>
                        <th className="px-4 py-2.5">Order</th>
                        <th className="px-4 py-2.5">Customer &amp; Area</th>
                        <th className="px-4 py-2.5">Settlement</th>
                        <th className="px-4 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {completedOrders.map((o) => <tr key={o.id}>
                          <td className="px-4 py-2.5 font-mono font-semibold">{o.orderNumber}</td>
                          <td className="px-4 py-2.5">{o.customerName} · {o.area}</td>
                          <td className="px-4 py-2.5 font-mono">{o.paymentStatus}</td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums">₹{o.totalAmount}</td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>}
          </div>}
      </div>

      {
    /* COD Collection Modal (Cash vs UPI QR) */
  }
      {codOrder && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4">
          <div className="relative w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl">
            <button
    type="button"
    onClick={() => setCodOrder(null)}
    className="absolute top-4 right-4 rounded p-1 text-stone-500 hover:bg-stone-100"
  >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-amber-800">
              <QrCode className="h-5 w-5" />
              <span className="font-mono text-xs font-semibold uppercase">COD Settlement</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold">
              Collect ₹<span className="tabular-nums">{codOrder.totalAmount}</span>
            </h3>
            <p className="text-xs text-stone-500">
              Let customer scan merchant QR or collect cash directly.
            </p>
            <div className="mt-4 flex justify-center rounded-xl border border-stone-200 p-3">
              {codQrUrl && <img src={codQrUrl} alt="COD UPI QR" className="h-40 w-40" />}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
    type="button"
    onClick={() => openDeliveryOtpModal(codOrder, "Cash")}
    className="rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white"
  >
                Cash Collected → OTP
              </button>
              <button
    type="button"
    onClick={() => openDeliveryOtpModal(codOrder, "UPI")}
    className="rounded-xl bg-emerald-700 py-2.5 text-xs font-semibold text-white"
  >
                UPI Paid → OTP
              </button>
            </div>
          </div>
        </div>}

      {/* 4-Digit Delivery OTP Verification Modal */}
      {otpOrder && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const clean = otpInput.replace(/\D/g, "").slice(0, 4);
              if (clean.length !== 4) {
                setOtpError("Customer ke app se 4-digit numeric OTP enter karein.");
                return;
              }
              setOtpBusy(true);
              await advanceStage(otpOrder.id, "Delivered", otpCodMode || undefined, clean);
              setOtpBusy(false);
            }}
            className="relative w-full max-w-sm rounded-2xl border border-emerald-300 bg-white p-6 text-stone-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                setOtpOrder(null);
                setOtpInput("");
                setOtpError("");
              }}
              className="absolute top-4 right-4 rounded p-1 text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-emerald-700">
              <KeyRound className="h-5 w-5" />
              <span className="font-mono text-xs font-bold uppercase">Verify Delivery OTP</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold">
              Order {otpOrder.orderNumber}
            </h3>
            <p className="mt-1 text-xs text-stone-600">
              Customer ({otpOrder.customerName}) ke Orders screen se <strong>4-digit Delivery OTP</strong> lekar neeche enter karein.
              {otpCodMode ? ` Payment mode: COD (${otpCodMode}).` : ""}
            </p>
            {otpError && (
              <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {otpError}
              </div>
            )}
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              maxLength={4}
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                setOtpError("");
              }}
              placeholder="0000"
              className="mt-4 w-full rounded-xl border-2 border-emerald-500/70 bg-stone-50 px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.45em] text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={otpBusy || otpInput.length !== 4}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{otpBusy ? "Verifying OTP..." : "Confirm & Mark Delivered"}</span>
            </button>
          </form>
        </div>}

      {
    /* SOS Modal */
  }
      {sosOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-red-300 bg-white p-6 text-stone-900 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-red-700">Emergency Rider Support</h3>
            <p className="mt-2 text-xs text-stone-600">
              24/7 Night Shift Dispatch Desk: <span className="font-mono font-bold">+91 98260 00001</span>
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Indore Police / Emergency Helpline: <span className="font-mono font-bold">112</span>
            </p>
            <button
    type="button"
    onClick={() => setSosOpen(false)}
    className="mt-4 w-full rounded-xl bg-stone-900 py-2 text-xs font-semibold text-white"
  >
              Close
            </button>
          </div>
        </div>}

      <StoreFooter />
    </div>;
}
export {
  DeliveryPartnerDashboard
};

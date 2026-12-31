import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Bell,
  Bike,
  CheckCircle2,
  History,
  IndianRupee,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Package,
  Power,
  QrCode,
  RefreshCw,
  Save,
  Volume2,
  VolumeX,
  Wallet,
  X
} from "lucide-react";
import { SeoHead } from "../components/SeoHead.jsx";
import { ChuskifyWordmark } from "../components/BrandLogo.jsx";
import { apiRequest, ensureSocketConnected } from "../services/api.js";
import { playOrderChime } from "../utils/soundAlert.js";

function DeliveryPartnerDashboard() {
  const [phoneInput, setPhoneInput] = useState("9981001122");
  const [registerName, setRegisterName] = useState("");
  const [registerVehicle, setRegisterVehicle] = useState("");
  const [registerUpi, setRegisterUpi] = useState("");
  const [needsRegister, setNeedsRegister] = useState(false);

  const [partner, setPartner] = useState(null);
  const [partnerToken, setPartnerToken] = useState("");
  const partnerTokenRef = useRef("");
  const [partnerUpiEdit, setPartnerUpiEdit] = useState("");
  const [orders, setOrders] = useState([]);
  const [notices, setNotices] = useState([]);
  const [upiVpa, setUpiVpa] = useState("indori.teanight@upi");
  const [upiPayeeName, setUpiPayeeName] = useState("chuskify");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeView, setActiveView] = useState("orders"); // "orders" | "history" | "earnings" | "upi" | "notices"
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
    setTimeout(() => setToast(""), 2600);
  };

  const partnerApiRequest = (url, options = {}) => {
    const token = partnerTokenRef.current || partnerToken;
    const headers = {
      ...(options.headers || {}),
      ...(token ? { "X-Partner-Token": token } : {})
    };
    return apiRequest(url, { ...options, headers });
  };

  const loadPartnerData = async (pid, showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await partnerApiRequest(`/api/delivery/partners/${pid}/orders`);
      setPartner(res.partner);
      setPartnerUpiEdit(res.partner.upiId || "");
      setOrders(res.orders || []);
      setNotices(res.notices || []);
      setUpiVpa(res.upiVpa);
      setUpiPayeeName(res.upiPayeeName);
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!partner) return;
    const socket = ensureSocketConnected();
    const joinPartner = () =>
      socket.emit("join:partner", {
        partnerId: partner.id,
        token: partnerTokenRef.current || partnerToken
      });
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
  }, [partner?.id, partnerToken, soundEnabled]);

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
      partnerTokenRef.current = res.partnerToken || "";
      setPartnerToken(res.partnerToken || "");
      setPartner(res.partner);
      setPartnerUpiEdit(res.partner.upiId || "");
      setUpiVpa(res.upiVpa);
      setUpiPayeeName(res.upiPayeeName);
      setActiveView("orders");
      setDrawerOpen(false);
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
      const res = await partnerApiRequest(`/api/delivery/partners/${partner.id}/upi`, {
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
      const res = await partnerApiRequest(`/api/delivery/partners/${partner.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isOnline: !partner.isOnline })
      });
      setPartner(res.partner);
      notify(res.partner.isOnline ? "You are now ON duty" : "You are now OFF duty");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot change status");
    }
  };

  const advanceStage = async (orderId, stage, codCollectionMode, deliveryOtp) => {
    if (!partner) return false;
    setError("");
    try {
      await partnerApiRequest(`/api/delivery/orders/${orderId}/stage`, {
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

  const navigateView = (view) => {
    setActiveView(view);
    setDrawerOpen(false);
    setError("");
  };

  // Standalone Partner Login Screen (NO customer header/footer)
  if (!partner) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#06231C] px-4 py-10 text-white">
        <SeoHead
          title="Delivery Partner Shift Console | Chuskify"
          description="Standalone delivery partner portal for Chuskify Indore."
          canonicalPath="/delivery-partner"
          noIndex
        />
        <div className="w-full max-w-md rounded-3xl border border-emerald-400/25 bg-[#0B1F1A] p-6 shadow-2xl sm:p-8">
          <div className="flex items-center justify-between">
            <ChuskifyWordmark variant="dark" className="h-7 w-auto" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold tracking-wider text-amber-200 uppercase">
              <Bike className="h-3.5 w-3.5" />
              Rider App
            </span>
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold text-white">
            Delivery Partner Login
          </h1>
          <p className="mt-1 text-xs text-emerald-100/75">
            Sign in with your 10-digit registered mobile number to view your assigned drops.
          </p>

          {error && (
            <div className="mt-3 rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-medium text-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-100">
                10-Digit Mobile Number
              </label>
              <input
                type="tel"
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="chuskify-auth-input mt-1 w-full rounded-xl border border-emerald-400/30 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            {needsRegister && (
              <>
                <input
                  type="text"
                  required
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Full Name"
                  className="chuskify-auth-input w-full rounded-xl border border-emerald-400/30 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  required
                  value={registerVehicle}
                  onChange={(e) => setRegisterVehicle(e.target.value)}
                  placeholder="Vehicle No (e.g. MP09-XY-1234)"
                  className="chuskify-auth-input w-full rounded-xl border border-emerald-400/30 px-3.5 py-2.5 text-xs uppercase outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  required
                  value={registerUpi}
                  onChange={(e) => setRegisterUpi(e.target.value)}
                  placeholder="Settlement UPI ID (e.g. rahul@ybl)"
                  className="chuskify-auth-input w-full rounded-xl border border-emerald-400/30 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-emerald-400"
                />
              </>
            )}

            <button
              type="submit"
              className="chuskify-btn-3d mt-2 min-h-[46px] w-full rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 py-2.5 text-sm font-bold text-white shadow-lg transition hover:from-emerald-400 hover:to-emerald-600"
            >
              {needsRegister ? "Register & Start Shift" : "Enter Rider Console"}
            </button>

            <div className="rounded-xl border border-emerald-400/20 bg-[#071814] p-3 text-[11px] text-emerald-100/80">
              Demo riders:{" "}
              <button type="button" onClick={() => setPhoneInput("9981001122")} className="font-mono font-bold text-emerald-300 underline">
                9981001122 (Deepak)
              </button>{" "}
              ·{" "}
              <button type="button" onClick={() => setPhoneInput("9981003344")} className="font-mono font-bold text-emerald-300 underline">
                9981003344 (Arjun)
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <SeoHead
        title={`${partner.name} · Rider Console | Chuskify`}
        description="Standalone delivery partner shift console for Chuskify Indore."
        canonicalPath="/delivery-partner"
        noIndex
      />

      {toast && (
        <div className="fixed top-18 right-4 z-50 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Minimal Standalone Sticky Top Bar: Hamburger + Partner Name + ON/OFF */}
      <header className="sticky top-0 z-40 border-b border-emerald-900/15 bg-[#06231C] text-white shadow-sm">
        <div className="mx-auto flex h-15 max-w-3xl items-center justify-between gap-3 px-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open rider menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base leading-tight font-bold text-white">
                {partner.name}
              </h1>
              <p className="truncate font-mono text-[10px] text-emerald-200/80">
                {partner.vehicleNumber} · {activeView === "orders" ? "Active Orders" : activeView === "history" ? "Delivery History" : activeView === "earnings" ? "Earnings & COD" : activeView === "upi" ? "UPI Details" : "Notices"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleOnline}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-extrabold tracking-wide shadow-sm transition ${
              partner.isOnline
                ? "bg-emerald-500 text-[#041812] hover:bg-emerald-400"
                : "bg-stone-700 text-stone-200 hover:bg-stone-600"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{partner.isOnline ? "ON" : "OFF"}</span>
          </button>
        </div>
      </header>

      {/* Slide-out Hamburger Menu Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[84vw] flex-col bg-white shadow-2xl dark:bg-stone-900">
            <div className="flex items-start justify-between border-b border-emerald-900/15 bg-[#06231C] p-5 text-white">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <Bike className="h-3 w-3" />
                  Chuskify Rider
                </span>
                <p className="mt-2 truncate font-display text-lg font-bold">{partner.name}</p>
                <p className="font-mono text-[11px] text-emerald-200/80">
                  {partner.vehicleNumber} · {partner.zone}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-amber-200/90">
                  UPI: {partner.upiId || "Not set"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-emerald-100/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3 text-sm">
              {[
                { id: "orders", label: "Active Orders", icon: Package, count: activeOrders.length },
                { id: "history", label: "Delivery History", icon: History, count: completedOrders.length },
                { id: "earnings", label: "Earnings & COD", icon: IndianRupee },
                { id: "upi", label: "UPI & Payout ID", icon: Wallet },
                { id: "notices", label: "Shift Notices", icon: Bell, count: notices.length || undefined }
              ].map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateView(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {typeof item.count === "number" && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          active
                            ? "bg-emerald-700 text-white"
                            : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="my-3 border-t border-stone-200 dark:border-stone-800" />

              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <span className="inline-flex items-center gap-2.5">
                  {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-600" /> : <VolumeX className="h-4 w-4 text-stone-400" />}
                  Order Bell Sound
                </span>
                <span className="text-[11px] font-bold">{soundEnabled ? "ON" : "Muted"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setSosOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <AlertTriangle className="h-4 w-4" />
                Emergency SOS Support
              </button>
            </nav>

            <div className="border-t border-stone-200 p-3 dark:border-stone-800">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  partnerTokenRef.current = "";
                  setPartnerToken("");
                  setPartner(null);
                  setOrders([]);
                  setError("");
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                Switch Rider / Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-3xl px-3.5 py-4 sm:px-5 sm:py-5">
        {error && (
          <div className="mb-3 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {error}
          </div>
        )}

        {/* DEFAULT MAIN SCREEN: ORDERS ONLY */}
        {activeView === "orders" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                Orders ({activeOrders.length})
              </h2>
              <button
                type="button"
                onClick={() => loadPartnerData(partner.id, true)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-stone-900">
                <Bike className="mx-auto h-10 w-10 text-emerald-600/70" />
                <p className="mt-3 text-sm font-bold">No active orders right now</p>
                <p className="mt-1 text-xs text-stone-500">
                  {partner.isOnline
                    ? "You are ON duty. New assigned drops will appear right here."
                    : "Switch ON duty from the top right button to receive orders."}
                </p>
              </div>
            ) : (
              activeOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5 dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold">{ord.orderNumber}</span>
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                        {ord.deliveryStage}
                      </span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                        ord.paymentMethod === "COD"
                          ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      }`}
                    >
                      {ord.paymentMethod === "COD"
                        ? `COD Collect ₹${ord.totalAmount}`
                        : `Prepaid ₹${ord.totalAmount}`}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {ord.customerName} ·{" "}
                      <a href={`tel:${ord.customerPhone}`} className="font-mono text-emerald-700 underline dark:text-emerald-400">
                        {ord.customerPhone}
                      </a>
                    </p>
                    <p className="flex items-start gap-1.5 text-stone-700 dark:text-stone-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                      <span>
                        {ord.address}, {ord.area}
                        {ord.landmark ? ` (${ord.landmark})` : ""}
                      </span>
                    </p>
                    <p className="text-stone-500">
                      Items: {(ord.items || []).map((i) => `${i.qty}× ${i.name}`).join(", ")}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                    {ord.deliveryStage === "Assigned" &&
                      (() => {
                        const isDispatched =
                          Boolean(ord.kitchenDispatched) ||
                          ord.status === "Ready" ||
                          ord.status === "Out for Delivery";
                        return (
                          <>
                            <button
                              type="button"
                              disabled={!isDispatched}
                              onClick={() => advanceStage(ord.id, "Accepted")}
                              className="min-h-[42px] rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 dark:disabled:bg-stone-800 dark:disabled:text-stone-400"
                            >
                              {isDispatched ? "Accept Order" : "Waiting for Kitchen"}
                            </button>
                            <button
                              type="button"
                              onClick={() => advanceStage(ord.id, "Rejected")}
                              className="min-h-[42px] rounded-xl border border-red-300 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                            >
                              Reject
                            </button>
                          </>
                        );
                      })()}

                    {ord.deliveryStage === "Accepted" && (
                      <button
                        type="button"
                        onClick={() => advanceStage(ord.id, "PickedUp")}
                        className="min-h-[42px] rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800"
                      >
                        Picked Up from Kitchen
                      </button>
                    )}

                    {ord.deliveryStage === "PickedUp" && (
                      <button
                        type="button"
                        onClick={() => advanceStage(ord.id, "ReachedCustomer")}
                        className="min-h-[42px] rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800"
                      >
                        Reached Customer Gate
                      </button>
                    )}

                    {ord.deliveryStage === "ReachedCustomer" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (ord.paymentMethod === "COD") {
                            setCodOrder(ord);
                          } else {
                            openDeliveryOtpModal(ord, null);
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {ord.paymentMethod === "COD" ? "Collect COD & Verify OTP" : "Verify OTP & Deliver"}
                      </button>
                    )}

                    <a
                      href={`https://wa.me/91${ord.customerPhone}?text=${encodeURIComponent(
                        `Namaste ${ord.customerName}, I am ${partner.name} from Chuskify with your order ${ord.orderNumber}. Please share your live pin if needed!`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:text-emerald-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* HISTORY VIEW (accessed via Hamburger Menu) */}
        {activeView === "history" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                Delivery History ({completedOrders.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveView("orders")}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
              >
                Back to Orders
              </button>
            </div>
            {completedOrders.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                Abhi koi completed delivery history nahi hai.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    <tr>
                      <th className="px-4 py-2.5">Order</th>
                      <th className="px-4 py-2.5">Customer &amp; Area</th>
                      <th className="px-4 py-2.5">Payment</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {completedOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-2.5 font-mono font-bold">{o.orderNumber}</td>
                        <td className="px-4 py-2.5">{o.customerName} · {o.area}</td>
                        <td className="px-4 py-2.5 font-mono">{o.paymentStatus}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">₹{o.totalAmount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* EARNINGS & COD LEDGER VIEW */}
        {activeView === "earnings" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Earnings &amp; COD Ledger</h2>
              <button
                type="button"
                onClick={() => setActiveView("orders")}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
              >
                Back to Orders
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Total Deliveries</p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums">{partner.totalDeliveries}</p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Total Earnings</p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  ₹{partner.totalEarnings}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">COD Cash Held</p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-700">
                  ₹{partner.codCashHeld}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">COD UPI Collected</p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
                  ₹{partner.codUpiCollected}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* UPI DETAILS VIEW */}
        {activeView === "upi" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Settlement UPI Details</h2>
              <button
                type="button"
                onClick={() => setActiveView("orders")}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
              >
                Back to Orders
              </button>
            </div>
            <form
              onSubmit={handleSavePartnerUpi}
              className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
            >
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Admin uses this UPI ID to pay your delivery earnings and settle COD ledgers.
              </p>
              <input
                type="text"
                required
                value={partnerUpiEdit}
                onChange={(e) => setPartnerUpiEdit(e.target.value)}
                placeholder="partnername@okaxis"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-mono text-sm dark:border-stone-700 dark:bg-stone-950"
              />
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Save className="h-4 w-4" />
                Save Settlement UPI
              </button>
            </form>
          </section>
        )}

        {/* SHIFT NOTICES VIEW */}
        {activeView === "notices" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Shift Notices</h2>
              <button
                type="button"
                onClick={() => setActiveView("orders")}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
              >
                Back to Orders
              </button>
            </div>
            {notices.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                No shift notices right now.
              </div>
            ) : (
              notices.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs dark:border-amber-800 dark:bg-amber-950/30"
                >
                  <p className="font-bold text-amber-950 dark:text-amber-200">{n.title}</p>
                  <p className="mt-1 text-amber-900/90 dark:text-amber-100/80">{n.message}</p>
                </div>
              ))
            )}
          </section>
        )}
      </main>

      {/* COD Collection Modal */}
      {codOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4">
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
        </div>
      )}

      {/* 4-Digit Delivery OTP Verification Modal */}
      {otpOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4">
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
              Customer ({otpOrder.customerName}) ke Orders screen se{" "}
              <strong>4-digit Delivery OTP</strong> lekar neeche enter karein.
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
        </div>
      )}

      {/* SOS Modal */}
      {sosOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-red-300 bg-white p-6 text-stone-900 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-red-700">Emergency Rider Support</h3>
            <p className="mt-2 text-xs text-stone-600">
              24/7 Night Shift Dispatch Desk:{" "}
              <span className="font-mono font-bold">+91 98260 00001</span>
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Indore Police / Emergency Helpline:{" "}
              <span className="font-mono font-bold">112</span>
            </p>
            <button
              type="button"
              onClick={() => setSosOpen(false)}
              className="mt-4 w-full rounded-xl bg-stone-900 py-2.5 text-xs font-semibold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export { DeliveryPartnerDashboard };

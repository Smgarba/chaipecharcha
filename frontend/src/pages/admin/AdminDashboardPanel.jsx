import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import QRCode from "qrcode";
import { AdminCampaignPanel } from "../../components/AdminCampaignPanel.jsx";
import { AdminIppPanel } from "../../components/AdminIppPanel.jsx";
import { AdminLiveMapPanel } from "../../components/AdminLiveMapPanel.jsx";
import { AdminTrafficAnalyticsPanel } from "../../components/AdminTrafficAnalyticsPanel.jsx";
import { AdminNotificationPanel } from "../../components/AdminNotificationPanel.jsx";
import { AdminRegistrationsPanel } from "../../components/AdminRegistrationsPanel.jsx";
import { AdminProductionReadinessPanel } from "../../components/AdminProductionReadinessPanel.jsx";
import { AdminSipAnalyticsSection } from "../../components/AdminSipAnalyticsSection.jsx";
import {
  Activity,
  AlertCircle,
  Ban,
  BarChart3,
  Bell,
  Bike,
  Check,
  CheckCircle2,
  ChefHat,
  CloudUpload,
  Coins,
  Download,
  Edit3,
  ExternalLink,
  EyeOff,
  Globe,
  Handshake,
  Headphones,
  ImagePlus,
  Images,
  IndianRupee,
  Layers,
  Lock,
  MapPin,
  Minus,
  Moon,
  Music2,
  Palette,
  Pause,
  Play,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Store,
  Tag,
  Trash2,
  Truck,
  Unlock,
  Upload,
  UserPlus,
  Users,
  UtensilsCrossed,
  Volume2,
  X
} from "lucide-react";
import { SeoHead } from "../../components/SeoHead.jsx";
import { SocialPlatformIcon, safeExternalUrl } from "../../components/SocialMediaIconsBar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useStoreBootstrap } from "../../context/ThemeContext.jsx";
import { apiRequest, ensureSocketConnected, getAuthToken } from "../../services/api.js";
import { downloadCsv } from "../../utils/exportReports.js";
import { playMusicPreview, playOrderChime, stopMusicPreview } from "../../utils/soundAlert.js";
const ADMIN_TAB_STORAGE_KEY = "cpc_admin_active_tab_v1";
const SOCIAL_PLATFORM_OPTIONS = [
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "youtube", label: "YouTube" },
  { value: "facebook", label: "Facebook" },
  { value: "twitter", label: "X (Twitter)" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "threads", label: "Threads" },
  { value: "telegram", label: "Telegram" },
  { value: "website", label: "Website / Blog" }
];
const VALID_ADMIN_TABS = new Set([
  "overview",
  "live-orders",
  "kds",
  "menu",
  "delivery",
  "coupons",
  "slider",
  "theme",
  "stories-music",
  "inventory",
  "finance",
  "crm-staff",
  "charcha-mod",
  "support",
  "ipp",
  "live-map",
  "traffic-sources",
  "notifications",
  "trust-docs",
  "production",
  "night-ops"
]);

function readInitialAdminTab() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlTab = (params.get("tab") || "").trim();
    if (VALID_ADMIN_TABS.has(urlTab)) return urlTab;
  } catch {
    // ignore
  }
  try {
    const saved = (window.localStorage.getItem(ADMIN_TAB_STORAGE_KEY) || "").trim();
    if (VALID_ADMIN_TABS.has(saved)) return saved;
  } catch {
    // ignore
  }
  return "overview";
}

function AdminDashboardPanel() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const { reloadBootstrap, setStoreSettings, festivalStyles } = useStoreBootstrap();
  const [tab, setTab] = useState(readInitialAdminTab);
  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_TAB_STORAGE_KEY, tab);
    } catch {
      // ignore
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get("tab") !== tab) {
        url.searchParams.set("tab", tab);
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // ignore
    }
  }, [tab]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [alarmOn, setAlarmOn] = useState(true);
  const [topSearch, setTopSearch] = useState("");
  const [kotOrder, setKotOrder] = useState(null);
  const [codSettlePartner, setCodSettlePartner] = useState(null);
  const [codSettleQr, setCodSettleQr] = useState("");
  const [bulkPct, setBulkPct] = useState("5");
  const [productModal, setProductModal] = useState({
    open: false,
    editingId: null,
    name: "",
    category: "Signature Chai",
    customCategory: "",
    price: "",
    originalPrice: "",
    foodCost: "15",
    prepTimeMins: "8",
    portionSize: "",
    sku: "",
    stockQty: "50",
    image: "",
    variantsText: "",
    addOnsText: "",
    startTime: "",
    endTime: "",
    description: "",
    isVeg: true,
    isCombo: false,
    isAvailable: true,
    isBestSeller: false,
    slotTags: []
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteDish, setConfirmDeleteDish] = useState(null);
  const modalMenuFileRef = useRef(null);
  const [newSupplierName, setNewSupplierName] = useState("");
  const [newSupplierPhone, setNewSupplierPhone] = useState("");
  const [newSupplierCat, setNewSupplierCat] = useState("Dairy & Spices");
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponTitle, setNewCouponTitle] = useState("");
  const [newCouponType, setNewCouponType] = useState("FLAT");
  const [newCouponValue, setNewCouponValue] = useState("25");
  const [newCouponMinSubtotal, setNewCouponMinSubtotal] = useState("120");
  const [newCouponTerms, setNewCouponTerms] = useState("");
  const [newCouponOneTime, setNewCouponOneTime] = useState(true);
  const [selectedCouponSkus, setSelectedCouponSkus] = useState([]);
  const [skuFilter, setSkuFilter] = useState("");
  const [slideTitle, setSlideTitle] = useState("");
  const [slideSubtitle, setSlideSubtitle] = useState("");
  const [slideBadge, setSlideBadge] = useState("NIGHT SPECIAL");
  const [slideCtaLabel, setSlideCtaLabel] = useState("Order Now");
  const [slideCtaRoute, setSlideCtaRoute] = useState("#menu-catalog");
  const [slideImageUrl, setSlideImageUrl] = useState("");
  const [slideVisualTheme, setSlideVisualTheme] = useState("kulhad-chai");
  const [slideSortOrder, setSlideSortOrder] = useState("1");
  const [editingSlideId, setEditingSlideId] = useState(null);
  const slideFileRef = useRef(null);
  const [musicTitle, setMusicTitle] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [musicCategory, setMusicCategory] = useState("Bollywood");
  const [musicDataUrl, setMusicDataUrl] = useState("");
  const [musicFileName, setMusicFileName] = useState("");
  const [musicReading, setMusicReading] = useState(false);
  const [musicUploading, setMusicUploading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState(null);
  const audioFileRef = useRef(null);
  const [newExpTitle, setNewExpTitle] = useState("");
  const [newExpAmount, setNewExpAmount] = useState("");
  const [newExpCat, setNewExpCat] = useState("Raw Ingredients");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");
  const [noticePriority, setNoticePriority] = useState("normal");
  const [storyTitle, setStoryTitle] = useState("");
  const [storyCaption, setStoryCaption] = useState("");
  const [storyTheme, setStoryTheme] = useState("kulhad");
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [adminReply, setAdminReply] = useState("");
  const [replyCouponCode, setReplyCouponCode] = useState("");
  const [agentName, setAgentName] = useState("");
  const [agentUsername, setAgentUsername] = useState("");
  const [agentPhone, setAgentPhone] = useState("");
  const [agentPassword, setAgentPassword] = useState("Agent@2026");
  const [walletDraft, setWalletDraft] = useState({});
  const [themeBannerEdit, setThemeBannerEdit] = useState("");
  const [themeGreetingEdit, setThemeGreetingEdit] = useState("");
  const [outletMinSubtotal, setOutletMinSubtotal] = useState("120");
  const [outletUpiVpa, setOutletUpiVpa] = useState("");
  const [outletUpiPayee, setOutletUpiPayee] = useState("");
  const [outletQrPreview, setOutletQrPreview] = useState("");
  const [socialLinksDraft, setSocialLinksDraft] = useState([]);
  const [newSocialPlatform, setNewSocialPlatform] = useState("instagram");
  const [newSocialLabel, setNewSocialLabel] = useState("");
  const [newSocialUrl, setNewSocialUrl] = useState("");
  const [socialBusy, setSocialBusy] = useState(false);
  const socialLinksDirtyRef = useRef(false);
  const [activityAreaFilter, setActivityAreaFilter] = useState("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjSummary, setNewProjSummary] = useState("");
  const [newProjCategory, setNewProjCategory] = useState("Technology and Software Development");
  const [newProjSkills, setNewProjSkills] = useState("React, Operations, Design");
  const [newChgTitle, setNewChgTitle] = useState("");
  const [newChgSponsor, setNewChgSponsor] = useState("ITN Innovation Desk");
  const [newChgReward, setNewChgReward] = useState("\u20B92,500 Tapri Grant + Featured Badge");
  const [newChgDeadline, setNewChgDeadline] = useState("2027-06-30");
  const [newChgDesc, setNewChgDesc] = useState("");
  const [acknowledgedOrderIds, setAcknowledgedOrderIds] = useState([]);
  const [orderReplyDraft, setOrderReplyDraft] = useState({});
  const [couponLogFilter, setCouponLogFilter] = useState("ALL");
  const [editingStoryAdmin, setEditingStoryAdmin] = useState(null);
  const [cloudinaryStatus, setCloudinaryStatus] = useState(null);
  const [cloudinaryMigrating, setCloudinaryMigrating] = useState(false);
  const [cloudinaryMessage, setCloudinaryMessage] = useState("");
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };
  const loadCloudinaryStatus = async () => {
    try {
      const res = await apiRequest("/api/admin/cloudinary/status");
      setCloudinaryStatus(res);
    } catch {
      // keep silent if offline
    }
  };
  const handleMigrateAllToCloudinary = async () => {
    if (cloudinaryMigrating) return;
    setCloudinaryMigrating(true);
    setCloudinaryMessage("");
    try {
      const res = await apiRequest("/api/admin/cloudinary/migrate-all", { method: "POST" });
      const parts = [`${res.uploaded || 0} uploaded`];
      if (res.alreadyOnCloudinary) parts.push(`${res.alreadyOnCloudinary} already on Cloudinary`);
      if (res.reusedFromCache) parts.push(`${res.reusedFromCache} reused`);
      if (res.missingOrUnreachable) parts.push(`${res.missingOrUnreachable} missing`);
      if (!res.alreadyOnCloudinary && !res.reusedFromCache && !res.missingOrUnreachable && res.skipped) {
        parts.push(`${res.skipped} skipped`);
      }
      if (res.failed) parts.push(`${res.failed} failed`);
      const detail = [...(res.errors || []), ...(res.skippedReasons || [])].slice(0, 2).join(" | ");
      const msg = `Cloudinary sync: ${parts.join(", ")}.${detail ? ` (${detail})` : ""}`;
      setCloudinaryMessage(msg);
      notify(msg);
      await Promise.all([loadCloudinaryStatus(), loadOverview(), reloadBootstrap(true)]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Cloudinary migration failed.";
      setCloudinaryMessage(msg);
      notify(msg);
    } finally {
      setCloudinaryMigrating(false);
    }
  };
  const loadOverview = async () => {
    try {
      const res = await apiRequest("/api/admin/overview");
      setData(res);
      setThemeBannerEdit(res.festivalTheme.taglineBanner);
      setThemeGreetingEdit(res.festivalTheme.greetingText);
      setOutletMinSubtotal(String(res.storeSettings.minOrderSubtotal));
      setOutletUpiVpa(res.storeSettings.upiVpa);
      setOutletUpiPayee(res.storeSettings.upiPayeeName);
      if (!socialLinksDirtyRef.current) {
        setSocialLinksDraft(Array.isArray(res.storeSettings.socialLinks) ? res.storeSettings.socialLinks : []);
      }
      if (!selectedTicketId && res.supportTickets.length > 0) {
        setSelectedTicketId(res.supportTickets[0].id);
      }
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load admin operations");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!outletUpiVpa.trim()) {
      setOutletQrPreview("");
      return;
    }
    const uri = `upi://pay?pa=${encodeURIComponent(outletUpiVpa.trim())}&pn=${encodeURIComponent(
      outletUpiPayee.trim() || "chuskify"
    )}&am=150.00&cu=INR&tn=${encodeURIComponent("Chuskify Order")}`;
    QRCode.toDataURL(uri, { width: 170, margin: 2 }).then(setOutletQrPreview).catch(() => setOutletQrPreview(""));
  }, [outletUpiVpa, outletUpiPayee]);
  const lastDirectOrderPatchRef = useRef({});
  const patchOrderInState = (incomingOrder) => {
    if (!incomingOrder?.id) return;
    lastDirectOrderPatchRef.current[incomingOrder.id] = Date.now();
    setData((prev) => {
      if (!prev || !Array.isArray(prev.orders)) return prev;
      const idx = prev.orders.findIndex((o) => o.id === incomingOrder.id);
      if (idx === -1) {
        return {
          ...prev,
          orders: [incomingOrder, ...prev.orders]
        };
      }
      const existing = prev.orders[idx];
      const existingTs = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
      const incomingTs = new Date(incomingOrder.updatedAt || incomingOrder.createdAt || 0).getTime();
      if (Number.isFinite(existingTs) && Number.isFinite(incomingTs) && incomingTs < existingTs) {
        return prev;
      }
      const nextOrders = prev.orders.slice();
      nextOrders[idx] = incomingOrder;
      return {
        ...prev,
        orders: nextOrders
      };
    });
  };
  useEffect(() => {
    if (!isAdmin) return;
    loadOverview();
    loadCloudinaryStatus();
    const socket = ensureSocketConnected();
    const joinAdminRoom = () => {
      socket.emit("join:admin", { token: getAuthToken() || undefined });
    };
    if (socket.connected) joinAdminRoom();
    const onConnect = () => {
      joinAdminRoom();
      loadOverview();
    };
    const onOrderEvent = (payload) => {
      if (payload?.order?.id) {
        patchOrderInState(payload.order);
      } else {
        loadOverview();
      }
    };
    const onOrdersPing = (payload) => {
      const oid = payload?.orderId;
      if (oid && Date.now() - (lastDirectOrderPatchRef.current[oid] || 0) < 2000) {
        return;
      }
      loadOverview();
    };
    const onPartnersUpdated = (payload) => {
      if (Array.isArray(payload?.partners)) {
        setData((prev) => (prev ? { ...prev, deliveryPartners: payload.partners } : prev));
      } else {
        loadOverview();
      }
    };
    const onRefresh = () => loadOverview();
    socket.on("connect", onConnect);
    socket.on("order:created", onOrderEvent);
    socket.on("order:updated", onOrderEvent);
    socket.on("delivery:stage_updated", onOrderEvent);
    socket.on("orders:updated", onOrdersPing);
    socket.on("store:updated", onRefresh);
    socket.on("delivery:partners_updated", onPartnersUpdated);
    socket.on("support:message", onRefresh);
    socket.on("support:ticket_created", onRefresh);
    socket.on("slides:updated", onRefresh);
    socket.on("music:updated", onRefresh);
    socket.on("wallet:updated", onRefresh);
    socket.on("activity:logged", onRefresh);
    socket.on("community:post_created", onRefresh);
    socket.on("project:updated", onRefresh);
    socket.on("challenge:updated", onRefresh);
    return () => {
      socket.off("connect", onConnect);
      socket.off("order:created", onOrderEvent);
      socket.off("order:updated", onOrderEvent);
      socket.off("delivery:stage_updated", onOrderEvent);
      socket.off("orders:updated", onOrdersPing);
      socket.off("store:updated", onRefresh);
      socket.off("delivery:partners_updated", onPartnersUpdated);
      socket.off("support:message", onRefresh);
      socket.off("support:ticket_created", onRefresh);
      socket.off("slides:updated", onRefresh);
      socket.off("music:updated", onRefresh);
      socket.off("wallet:updated", onRefresh);
      socket.off("activity:logged", onRefresh);
      socket.off("community:post_created", onRefresh);
      socket.off("project:updated", onRefresh);
      socket.off("challenge:updated", onRefresh);
    };
  }, [isAdmin]);
  useEffect(() => {
    if (!codSettlePartner) {
      setCodSettleQr("");
      return;
    }
    const partnerUpi = codSettlePartner.upiId || `${codSettlePartner.name.toLowerCase().replace(/\s+/g, "")}@ybl`;
    const amount = Math.max(1, codSettlePartner.codCashHeld || 100);
    const uri = `upi://pay?pa=${encodeURIComponent(partnerUpi)}&pn=${encodeURIComponent(
      codSettlePartner.name
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`ITN-COD-SETTLE-${codSettlePartner.name}`)}`;
    QRCode.toDataURL(uri, { width: 220, margin: 2 }).then(setCodSettleQr).catch(() => setCodSettleQr(""));
  }, [codSettlePartner]);
  const stats = useMemo(() => {
    if (!data) {
      return {
        totalOrders: 0,
        fulfilled: 0,
        cancelled: 0,
        delayed: 0,
        revenue: 0,
        expenses: 0,
        net: 0,
        newCount: 0,
        preparingCount: 0,
        readyCount: 0,
        openTickets: 0,
        lowStock: 0,
        onlineRiders: 0
      };
    }
    const fulfilled = data.orders.filter((o) => o.status === "Delivered").length;
    const cancelled = data.orders.filter((o) => o.status === "Cancelled" || o.status === "Rejected").length;
    const delayed = data.orders.filter((o) => o.prepExtraMins > 0).length;
    const revenue = data.orders.filter((o) => o.status !== "Cancelled" && o.status !== "Rejected").reduce((acc, o) => acc + o.totalAmount, 0);
    const expenses = data.expenses.reduce((acc, e) => acc + e.amount, 0);
    const newCount = data.orders.filter((o) => o.status === "New").length;
    const preparingCount = data.orders.filter((o) => o.status === "Accepted" || o.status === "Preparing").length;
    const readyCount = data.orders.filter((o) => o.status === "Ready" || o.status === "Out for Delivery").length;
    const openTickets = data.supportTickets.filter((t) => t.status === "Open").length;
    const lowStock = data.ingredients.filter((i) => i.stockQty <= i.reorderLevel).length;
    const onlineRiders = data.deliveryPartners.filter((p) => p.isOnline).length;
    return {
      totalOrders: data.orders.length,
      fulfilled,
      cancelled,
      delayed,
      revenue,
      expenses,
      net: revenue - expenses,
      newCount,
      preparingCount,
      readyCount,
      openTickets,
      lowStock,
      onlineRiders
    };
  }, [data]);
  const unacknowledgedNewOrders = useMemo(() => {
    if (!data) return [];
    return data.orders.filter(
      (o) => o.status === "New" && !acknowledgedOrderIds.includes(o.id)
    );
  }, [data, acknowledgedOrderIds]);
  const unacknowledgedSignature = unacknowledgedNewOrders.map((o) => o.id).join(",");
  useEffect(() => {
    if (!isAdmin || !alarmOn || unacknowledgedNewOrders.length === 0) return;
    let rings = 0;
    playOrderChime(true);
    rings += 1;
    const interval = setInterval(() => {
      if (rings >= 3) {
        clearInterval(interval);
        return;
      }
      playOrderChime(true);
      rings += 1;
    }, 3800);
    return () => clearInterval(interval);
  }, [isAdmin, alarmOn, unacknowledgedSignature]);
  const filteredOrders = useMemo(() => {
    if (!data) return [];
    if (!topSearch.trim()) return data.orders;
    const q = topSearch.toLowerCase();
    return data.orders.filter(
      (o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.area.toLowerCase().includes(q) || o.items.some((i) => i.name.toLowerCase().includes(q))
    );
  }, [data, topSearch]);
  const menuCategories = useMemo(() => {
    const base = [
      "Signature Chai",
      "Tapri Snacks",
      "Indori Classics",
      "Late-Night Bowls",
      "Squad Combos",
      "Cold Brews"
    ];
    const fromItems = (data?.menuItems || []).map((m) => m.category).filter(Boolean);
    return Array.from(new Set([...base, ...fromItems]));
  }, [data?.menuItems]);
  if (authLoading) {
    return <div className="p-10 text-center text-sm text-stone-500">Checking DB permissions...</div>;
  }
  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }
  if (loading || !data) {
    return <div className="p-10 text-center text-sm text-stone-500">Loading Operations Console...</div>;
  }
  const acknowledgeOrder = (orderId) => {
    setAcknowledgedOrderIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));
  };
  const silenceAllRings = () => {
    const ids = (data?.orders || []).filter((o) => o.status === "New").map((o) => o.id);
    setAcknowledgedOrderIds((prev) => Array.from(new Set([...prev, ...ids])));
    notify("Order alert silenced");
  };
  const applyOptimisticOrderPatch = (orderId, updater) => {
    const prevOrder = data?.orders?.find((o) => o.id === orderId) || null;
    if (prevOrder) {
      const nextOrder = updater(prevOrder);
      lastDirectOrderPatchRef.current[orderId] = Date.now();
      setData((prev) => {
        if (!prev || !Array.isArray(prev.orders)) return prev;
        return {
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? nextOrder : o))
        };
      });
    }
    return prevOrder;
  };
  const rollbackOrder = (prevOrder) => {
    if (!prevOrder) return;
    setData((prev) => {
      if (!prev || !Array.isArray(prev.orders)) return prev;
      return {
        ...prev,
        orders: prev.orders.map((o) => (o.id === prevOrder.id ? prevOrder : o))
      };
    });
  };
  const verifyUpi = async (orderId, status) => {
    acknowledgeOrder(orderId);
    const prevOrder = applyOptimisticOrderPatch(orderId, (o) => ({
      ...o,
      paymentStatus: status,
      updatedAt: new Date().toISOString()
    }));
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/verify-payment`, {
        method: "POST",
        body: JSON.stringify({ status })
      });
      if (res?.order) patchOrderInState(res.order);
      notify(
        status === "Rejected" && res?.coinsReturned > 0
          ? `UPI Payment Rejected (${res.coinsReturned} Wallet Coins refunded to user)`
          : `UPI Payment ${status}`
      );
    } catch (err) {
      rollbackOrder(prevOrder);
      notify(err instanceof Error ? err.message : "Unable to update UPI payment status");
    }
  };
  const updateOrderStatus = async (orderId, status, prepExtraMins, note, source = "admin") => {
    acknowledgeOrder(orderId);
    const prevOrder = applyOptimisticOrderPatch(orderId, (o) => {
      const next = { ...o, updatedAt: new Date().toISOString() };
      if (status) {
        next.status = status;
        if (status === "Ready" || status === "Out for Delivery") {
          next.kitchenDispatched = true;
        }
      }
      if (typeof prepExtraMins === "number") {
        next.prepExtraMins = Math.max(-10, Math.min(60, (o.prepExtraMins || 0) + prepExtraMins));
        next.etaMins = Math.max(5, (o.etaMins || 15) + prepExtraMins);
      }
      if (note) {
        const prevMsgs = Array.isArray(o.adminMessages) ? o.adminMessages : [];
        next.adminMessages = [
          ...prevMsgs,
          { id: `temp_${Date.now()}`, text: note, senderName: user?.fullName || "Admin", source, at: next.updatedAt }
        ];
        next.adminReply = note;
      }
      return next;
    });
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: "POST",
        body: JSON.stringify({ status, prepExtraMins, note, source })
      });
      if (res?.order) patchOrderInState(res.order);
      notify(status ? `Order moved to ${status}` : note ? "Message sent to customer" : "Prep timer adjusted");
    } catch (err) {
      rollbackOrder(prevOrder);
      const msg = err instanceof Error ? err.message : "Unable to update status";
      if (/not found/i.test(msg)) loadOverview();
      notify(msg);
    }
  };
  const dispatchOrder = async (orderId) => {
    acknowledgeOrder(orderId);
    const prevOrder = applyOptimisticOrderPatch(orderId, (o) => ({
      ...o,
      kitchenDispatched: true,
      status: ["New", "Accepted", "Preparing"].includes(o.status) ? "Ready" : o.status,
      updatedAt: new Date().toISOString()
    }));
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/dispatch`, {
        method: "POST"
      });
      if (res?.order) patchOrderInState(res.order);
      notify("Order dispatched from kitchen \u2014 Rider Accept unlocked!");
    } catch (err) {
      rollbackOrder(prevOrder);
      notify(err instanceof Error ? err.message : "Unable to dispatch order");
    }
  };
  const assignRider = async (orderId, partnerId) => {
    if (!partnerId) return;
    const partner = data?.deliveryPartners?.find((p) => p.id === partnerId);
    const prevOrder = applyOptimisticOrderPatch(orderId, (o) => ({
      ...o,
      deliveryPartnerId: partnerId,
      deliveryPartnerName: partner?.name || o.deliveryPartnerName,
      deliveryPartnerPhone: partner?.phone || o.deliveryPartnerPhone,
      deliveryPartnerVehicleNumber: partner?.vehicleNumber || o.deliveryPartnerVehicleNumber,
      deliveryStage: "Assigned",
      updatedAt: new Date().toISOString()
    }));
    try {
      const res = await apiRequest(`/api/admin/orders/${orderId}/assign-rider`, {
        method: "POST",
        body: JSON.stringify({ partnerId })
      });
      if (res?.order) patchOrderInState(res.order);
      notify("Delivery Partner assigned!");
    } catch (err) {
      rollbackOrder(prevOrder);
      notify(err instanceof Error ? err.message : "Unable to assign rider");
    }
  };
  const patchStoreSettings = async (patch) => {
    try {
      const res = await apiRequest("/api/admin/store-settings", {
        method: "PATCH",
        body: JSON.stringify(patch)
      });
      if (res?.storeSettings) {
        setStoreSettings(res.storeSettings);
        setData((prev) => (prev ? { ...prev, storeSettings: res.storeSettings } : prev));
        if (Array.isArray(res.storeSettings.socialLinks)) {
          socialLinksDirtyRef.current = false;
          setSocialLinksDraft(res.storeSettings.socialLinks);
        }
      }
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
      notify("Store settings saved to database & synced live");
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to save store settings");
      return false;
    }
  };
  const applyThemePreset = async (presetKey) => {
    try {
      const res = await apiRequest("/api/admin/theme", {
        method: "PATCH",
        body: JSON.stringify(
          presetKey ? { presetKey } : {
            taglineBanner: themeBannerEdit,
            greetingText: themeGreetingEdit
          }
        )
      });
      if (res?.festivalTheme) {
        setData((prev) => (prev ? { ...prev, festivalTheme: res.festivalTheme } : prev));
      }
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
      notify("Festival theme saved to database & broadcasted!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to save theme");
    }
  };
  const handleImageRead = (e, onUrl) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("File must be under 4 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const handleAudioUploadRead = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      notify("Audio file must be under 10 MB");
      e.target.value = "";
      return;
    }
    setMusicReading(true);
    setMusicFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setMusicReading(false);
      if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
        setMusicDataUrl(reader.result);
        setMusicTitle((prev) => prev.trim() ? prev : file.name.replace(/\.[^.]+$/, ""));
        notify(`Loaded "${file.name}" \u2014 click Save Song to Library`);
      } else {
        setMusicDataUrl("");
        setMusicFileName("");
        notify("Could not read selected audio file");
      }
    };
    reader.onerror = () => {
      setMusicReading(false);
      setMusicDataUrl("");
      setMusicFileName("");
      notify("Failed to read audio file");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  const formatVariantsText = (variants) =>
    Array.isArray(variants) && variants.length > 0
      ? variants.map((v) => `${v.name}:${v.priceDelta ?? 0}`).join(", ")
      : "";
  const formatAddonsText = (addons) =>
    Array.isArray(addons) && addons.length > 0
      ? addons.map((a) => `${a.name}:${a.price ?? 0}`).join(", ")
      : "";
  const parseVariantsText = (text) =>
    String(text || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((entry) => {
        const [rawName, rawDelta] = entry.split(":");
        return {
          name: String(rawName || "").trim(),
          priceDelta: Number.isFinite(Number(rawDelta)) ? Number(rawDelta) : 0
        };
      })
      .filter((v) => v.name);
  const parseAddonsText = (text) =>
    String(text || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((entry) => {
        const [rawName, rawPrice] = entry.split(":");
        return {
          name: String(rawName || "").trim(),
          price: Math.max(0, Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : 0)
        };
      })
      .filter((a) => a.name);

  const openCreateProductModal = () => {
    setProductModal({
      open: true,
      editingId: null,
      name: "",
      category: menuCategories[0] || "Signature Chai",
      customCategory: "",
      price: "",
      originalPrice: "",
      foodCost: "15",
      prepTimeMins: "8",
      portionSize: "",
      sku: "",
      stockQty: "50",
      image: "",
      variantsText: "",
      addOnsText: "",
      startTime: "22:00",
      endTime: "04:00",
      description: "",
      isVeg: true,
      isCombo: false,
      isAvailable: true,
      isBestSeller: false,
      slotTags: [...(data?.storeSettings?.slots || [])]
    });
  };

  const openEditProductModal = (dish) => {
    const knownCat = menuCategories.includes(dish.category);
    setProductModal({
      open: true,
      editingId: dish.id,
      name: dish.name || "",
      category: knownCat ? dish.category : "__custom__",
      customCategory: knownCat ? "" : dish.category || "",
      price: String(dish.price ?? ""),
      originalPrice: dish.originalPrice ? String(dish.originalPrice) : "",
      foodCost: String(dish.foodCost ?? 0),
      prepTimeMins: String(dish.prepTimeMins ?? 8),
      portionSize: dish.portionSize || "",
      sku: dish.sku || "",
      stockQty: String(dish.stockQty ?? 0),
      image: dish.imageUrl || "",
      variantsText: formatVariantsText(dish.variants),
      addOnsText: formatAddonsText(dish.addons),
      startTime: dish.startTime || "",
      endTime: dish.endTime || "",
      description: dish.description || "",
      isVeg: dish.isVeg !== false,
      isCombo: Boolean(dish.isCombo),
      isAvailable: dish.isAvailable !== false,
      isBestSeller: Boolean(dish.isBestSeller),
      slotTags: Array.isArray(dish.slotTags) ? [...dish.slotTags] : [...(data?.storeSettings?.slots || [])]
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const resolvedCategory =
      productModal.category === "__custom__"
        ? productModal.customCategory.trim()
        : productModal.category.trim();
    if (!productModal.name.trim() || !resolvedCategory || Number(productModal.price) <= 0) {
      notify("Food name, category, and positive selling price are required.");
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        name: productModal.name.trim(),
        category: resolvedCategory,
        price: Number(productModal.price),
        originalPrice: productModal.originalPrice !== "" ? Number(productModal.originalPrice) : "",
        foodCost: Number(productModal.foodCost || 0),
        prepTimeMins: Number(productModal.prepTimeMins || 8),
        portionSize: productModal.portionSize.trim(),
        sku: productModal.sku.trim(),
        stockQty: Number(productModal.stockQty || 0),
        imageUrl: productModal.image.trim(),
        variants: parseVariantsText(productModal.variantsText),
        addons: parseAddonsText(productModal.addOnsText),
        startTime: productModal.startTime.trim(),
        endTime: productModal.endTime.trim(),
        description: productModal.description.trim(),
        isVeg: Boolean(productModal.isVeg),
        isCombo: Boolean(productModal.isCombo),
        isAvailable: Boolean(productModal.isAvailable),
        isBestSeller: Boolean(productModal.isBestSeller),
        slotTags: productModal.slotTags
      };
      if (productModal.editingId) {
        const res = await apiRequest(`/api/admin/menu/${productModal.editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        if (res?.menuItems) {
          setData((prev) => (prev ? { ...prev, menuItems: res.menuItems } : prev));
        } else if (res?.item) {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  menuItems: (prev.menuItems || []).map((m) => (m.id === res.item.id ? res.item : m))
                }
              : prev
          );
        }
        notify(`Updated "${payload.name}" (₹${payload.price})`);
      } else {
        const res = await apiRequest("/api/admin/menu", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        if (res?.item) {
          setData((prev) =>
            prev ? { ...prev, menuItems: [...(prev.menuItems || []), res.item] } : prev
          );
        }
        notify(`Added "${payload.name}" (₹${payload.price}) to menu`);
      }
      setProductModal((p) => ({ ...p, open: false, editingId: null }));
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save food item");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteDish = async (dish) => {
    try {
      await apiRequest(`/api/admin/menu/${dish.id}`, { method: "DELETE" });
      setConfirmDeleteDish(null);
      setData((prev) =>
        prev ? { ...prev, menuItems: (prev.menuItems || []).filter((m) => m.id !== dish.id) } : prev
      );
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
      notify(`Deleted "${dish.name}" from menu`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to delete menu item");
    }
  };

  const supportAgents = data.users.filter((u) => ["support_agent", "admin", "manager"].includes(u.role));
  const selectedTicket = data.supportTickets.find((t) => t.id === selectedTicketId) || null;
  const ticketIsClosed = selectedTicket?.status === "Resolved";
  const sidebarNav = [
    { id: "overview", label: "Dashboard", icon: BarChart3 },
    { id: "live-orders", label: "Orders", icon: Bell, badge: stats.newCount || void 0 },
    { id: "kds", label: "Kitchen (KDS)", icon: ChefHat },
    { id: "menu", label: "Menu", icon: UtensilsCrossed },
    { id: "delivery", label: "Delivery Fleet", icon: Truck },
    { id: "coupons", label: "Coupons", icon: Tag },
    { id: "slider", label: "Hero Slider", icon: Images },
    { id: "theme", label: "3D Themes", icon: Palette },
    { id: "stories-music", label: "Stories & Music", icon: Music2 },
    { id: "inventory", label: "Inventory", icon: Layers, badge: stats.lowStock || void 0 },
    { id: "finance", label: "Finance", icon: IndianRupee },
    { id: "crm-staff", label: "Users & Wallet", icon: Users },
    { id: "charcha-mod", label: "Charcha & Activity", icon: Activity },
    { id: "support", label: "Support Agents", icon: Headphones, badge: stats.openTickets || void 0 },
    { id: "ipp", label: "Influencer (IPP)", icon: Handshake },
    { id: "live-map", label: "Live Visitors & Map", icon: MapPin },
    { id: "traffic-sources", label: "Traffic & QR Links", icon: QrCode },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "trust-docs", label: "Trust & Udyam Docs", icon: ShieldCheck },
    { id: "production", label: "Security & Scale (30)", icon: ShieldCheck },
    { id: "night-ops", label: "Outlet Info", icon: Settings }
  ];
  return <div className="min-h-screen bg-[#09090B] text-[#F5F0E6]">
      <SeoHead
    title="Admin Operations & KDS | chuskify"
    description="Internal kitchen display, fleet dispatch, and store management console."
    canonicalPath="/admin"
    noIndex
  />
      {toast && <div className="fixed top-20 right-4 z-50 rounded-xl border border-[#F0CA65]/40 bg-gradient-to-r from-[#F0CA65] to-[#D4AF37] px-4 py-2.5 text-xs font-bold text-[#09090B] shadow-lg">
          {toast}
        </div>}

      {
    /* Obsidian & Gold Top Header Bar */
  }
      <div className="border-b border-[#D4AF37]/20 bg-[#111114] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] text-[#09090B] shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#F5F0E6]">CHUSKIFY · Partner Ops</p>
              <p className="font-mono text-[10px] text-[#C2B89F]">{user.email} ({user.role})</p>
            </div>
          </div>

          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#C2B89F]/70" />
            <input
    type="search"
    value={topSearch}
    onChange={(e) => setTopSearch(e.target.value)}
    placeholder="Look for order ID, food item, or customer name..."
    className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#09090B] py-2 pr-3 pl-9 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/50 focus:border-[#D4AF37] focus:outline-none"
  />
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Riders Online ({String(stats.onlineRiders).padStart(2, "0")})
            </span>

            {unacknowledgedNewOrders.length > 0 && alarmOn && (
              <button
                type="button"
                onClick={silenceAllRings}
                className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
              >
                Stop Ring ({unacknowledgedNewOrders.length})
              </button>
            )}

            <button
    type="button"
    onClick={() => setAlarmOn((v) => !v)}
    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${alarmOn && unacknowledgedNewOrders.length > 0 ? "border-red-400 bg-red-50 text-red-800" : alarmOn ? "border-orange-300 bg-orange-50 text-orange-800" : "border-stone-200 bg-white text-stone-500"}`}
  >
              <Volume2 className="h-3.5 w-3.5" />
              {alarmOn ? unacknowledgedNewOrders.length > 0 ? `Ringing (${unacknowledgedNewOrders.length} New)` : "Bell On" : "Muted"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 lg:grid-cols-12">
        {
    /* Crisp White Left Navigation Sidebar */
  }
        <aside className="lg:col-span-2">
          <div className="flex gap-1 overflow-x-auto rounded-2xl border border-[#D4AF37]/20 bg-[#111114] p-2 shadow-2xs lg:flex-col">
            {sidebarNav.map((item) => {
    const Icon = item.icon;
    const active = tab === item.id;
    return <button
      key={item.id}
      type="button"
      onClick={() => setTab(item.id)}
      className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${active ? "bg-gradient-to-r from-[#F0CA65] via-[#D4AF37] to-[#B88E22] font-bold text-[#09090B] shadow-sm" : "text-[#C2B89F] hover:bg-[#1A1A20] hover:text-[#F5F0E6]"}`}
    >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge ? <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${active ? "bg-[#09090B] text-[#F0CA65]" : "bg-red-600 text-white"}`}>
                      {item.badge}
                    </span> : null}
                </button>;
  })}
          </div>
        </aside>

        {
    /* Main Operations Workspace */
  }
        <div className="lg:col-span-10">
          {error && <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>}

          {
    /* 1. OVERVIEW TAB (Screenshot 4 & 8 Aesthetic: 5-KPI + Timeline SVG + Donut Breakdown + Delivery Execs + Order List) */
  }
          {tab === "overview" && <div className="space-y-6">
              {
    /* 5-KPI Bar */
  }
              <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-stone-800 dark:bg-stone-900">
                <div>
                  <p className="text-xs font-medium text-stone-500">Total Orders</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums">{stats.totalOrders}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-stone-500">Fulfilled Orders</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-emerald-700">{stats.fulfilled}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-stone-500">Cancelled / Rejected</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-red-600">{stats.cancelled}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-stone-500">Delayed (+Prep)</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-600">{stats.delayed}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-stone-500">Gross Revenue</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900 dark:text-amber-400">
                    ₹{stats.revenue}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {
    /* Order Timeline + Food Ready Breakdown Donut */
  }
                <div className="space-y-6 lg:col-span-8">
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-bold">Order Timeline (Indore Night Shift)</h2>
                        <p className="text-xs text-stone-500">10:00 PM – 04:00 AM Live Order Flow</p>
                      </div>
                      <button
    type="button"
    onClick={() => downloadCsv(
      "itn-orders-report.csv",
      ["Order Number", "Customer", "Area", "Payment Method", "Status", "Total Amount", "Date"],
      data.orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.area,
        o.paymentMethod,
        o.status,
        o.totalAmount,
        o.createdAt
      ])
    )}
    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 dark:border-stone-700"
  >
                        <Download className="h-3.5 w-3.5" />
                        Export CSV
                      </button>
                    </div>
                    <svg viewBox="0 0 600 150" className="mt-4 h-36 w-full overflow-visible">
                      <defs>
                        <linearGradient id="timelineFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F97316" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="120" x2="600" y2="120" stroke="#E5E7EB" strokeWidth="1" />
                      <line x1="0" y1="70" x2="600" y2="70" stroke="#F3F4F6" strokeWidth="1" />
                      <line x1="0" y1="25" x2="600" y2="25" stroke="#F3F4F6" strokeWidth="1" />
                      <path
    d="M 20 105 L 110 85 L 200 45 L 290 62 L 380 35 L 470 72 L 570 40 L 570 120 L 20 120 Z"
    fill="url(#timelineFill)"
  />
                      <polyline
    fill="none"
    stroke="#F97316"
    strokeWidth="3"
    points="20,105 110,85 200,45 290,62 380,35 470,72 570,40"
  />
                      <circle cx="570" cy="40" r="5" fill="#18181B" stroke="#F97316" strokeWidth="2.5" />
                      {["22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"].map((lbl, i) => <text key={lbl} x={20 + i * 90} y="140" fontSize="11" fill="#78716C">
                          {lbl}
                        </text>)}
                    </svg>
                  </div>

                  {
    /* Donut Breakdown + Order List */
  }
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                      <h3 className="text-sm font-bold">Kitchen Breakdown</h3>
                      <div className="mt-4 flex items-center gap-5">
                        <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0">
                          <circle cx="60" cy="60" r="44" fill="none" stroke="#E5E7EB" strokeWidth="14" />
                          <circle cx="60" cy="60" r="44" fill="none" stroke="#4F46E5" strokeWidth="14" strokeDasharray="175 276" strokeDashoffset="0" />
                          <circle cx="60" cy="60" r="44" fill="none" stroke="#F59E0B" strokeWidth="14" strokeDasharray="65 276" strokeDashoffset="-175" />
                          <circle cx="60" cy="60" r="44" fill="none" stroke="#EF4444" strokeWidth="14" strokeDasharray="36 276" strokeDashoffset="-240" />
                          <text x="60" y="57" textAnchor="middle" fontSize="18" fontWeight="bold" fill="currentColor">
                            {stats.totalOrders}
                          </text>
                          <text x="60" y="72" textAnchor="middle" fontSize="9" fill="#78716C">
                            Orders
                          </text>
                        </svg>
                        <div className="flex-1 space-y-2 text-xs">
                          <div className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white">
                            {stats.fulfilled + stats.readyCount} Ready / Fulfilled
                          </div>
                          <div className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-stone-950">
                            {stats.preparingCount + stats.newCount} New / Preparing
                          </div>
                          <div className="rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white">
                            {stats.delayed} Delayed / Extended
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                      <h3 className="text-sm font-bold">Recent Order List</h3>
                      <div className="mt-3 space-y-2 text-xs">
                        {filteredOrders.slice(0, 4).map((o) => <div
    key={o.id}
    className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50 px-3 py-2 dark:border-stone-800 dark:bg-stone-950"
  >
                            <div>
                              <p className="font-mono font-bold">{o.orderNumber}</p>
                              <p className="text-[11px] text-stone-500">{o.customerName} · {o.area}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-mono font-bold">₹{o.totalAmount}</p>
                              <span className="text-[10px] font-semibold text-emerald-700">{o.status}</span>
                            </div>
                          </div>)}
                      </div>
                    </div>
                  </div>
                </div>

                {
    /* Right Rail: Delivery Executives & Alerts */
  }
                <div className="space-y-4 lg:col-span-4">
                  {stats.newCount > 0 && <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-900">
                      <p className="font-bold">Attention: {stats.newCount} New Order(s) Waiting</p>
                      <button
    type="button"
    onClick={() => setTab("live-orders")}
    className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white"
  >
                        Review Live Orders →
                      </button>
                    </div>}

                  <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <h3 className="text-sm font-bold">Delivery Executives</h3>
                    <div className="mt-3 space-y-3">
                      {data.deliveryPartners.map((p) => <div key={p.id} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-800">
                              {p.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold">{p.name}</p>
                              <p className="font-mono text-[10px] text-stone-500">{p.upiId || p.phone}</p>
                            </div>
                          </div>
                          <span
    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.isOnline ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-500"}`}
  >
                            {p.isOnline ? "Online" : "Offline"}
                          </span>
                        </div>)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                    <h3 className="text-sm font-bold">High-Demand Zones (Indore)</h3>
                    <div className="mt-3 space-y-2 text-xs text-stone-600 dark:text-stone-400">
                      {data.storeSettings.serviceAreas.map((zone) => <div key={zone} className="flex items-center justify-between">
                          <span>{zone}</span>
                          <span className="font-mono font-bold text-stone-900 dark:text-stone-200">
                            {data.orders.filter((o) => o.area === zone).length} orders
                          </span>
                        </div>)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Integrated Sip Voice Assistant Analytics & Full Per-User Audit inside existing Dashboard */}
              <AdminSipAnalyticsSection />
            </div>}

          {
    /* 2. LIVE ORDERS + UPI VERIFY */
  }
          {tab === "live-orders" && <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-2xl font-bold">Live Orders &amp; UPI Verification</h1>
                <button
    type="button"
    onClick={() => loadOverview()}
    className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
  >
                  Refresh Queue
                </button>
              </div>

              {filteredOrders.map((ord) => {
    const isFinalized = ["Cancelled", "Rejected", "Delivered"].includes(ord.status);
    const hasRider = Boolean(ord.deliveryPartnerId);
    const replyDraft = orderReplyDraft[ord.id] ?? "";
    return <div
    key={ord.id}
    className={`rounded-2xl border p-5 shadow-2xs ${isFinalized ? "border-stone-200 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-900/60" : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"}`}
  >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold">{ord.orderNumber}</span>
                        <span
    className={`rounded-lg px-2 py-0.5 text-xs font-bold ${ord.status === "Cancelled" || ord.status === "Rejected" ? "bg-red-100 text-red-800" : ord.status === "Delivered" ? "bg-emerald-100 text-emerald-800" : "bg-orange-100 text-orange-800"}`}
  >
                          {ord.status}
                        </span>
                        <span className="font-mono text-xs text-stone-500">
                          {ord.paymentMethod} · {ord.paymentStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                        {ord.customerName} ({ord.customerPhone}) · {ord.address}, {ord.area}
                      </p>
                      {ord.utrNumber && <p className="mt-1 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300">
                          UTR Ref: {ord.utrNumber}
                        </p>}
                      {(ord.couponCode || ord.influencerCode || ord.referrerCode || (ord.walletCoinsUsed || 0) > 0 || (ord.cashbackEarned || 0) > 0) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          {ord.influencerCode && (
                            <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                              Influencer IPP: {ord.influencerCode}
                              {ord.influencerName ? ` · ${ord.influencerName}` : ""}
                            </span>
                          )}
                          {!ord.influencerCode && ord.referrerCode && (
                            <span className="rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                              User Ref: {ord.referrerCode}
                              {ord.referrerName ? ` · ${ord.referrerName}` : ""}
                            </span>
                          )}
                          {ord.couponCode && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              Coupon: {ord.couponCode}
                              {(ord.couponDiscount || 0) > 0 ? ` (-₹${ord.couponDiscount})` : ""}
                              {(ord.cashbackEarned || 0) > 0 ? ` (+${ord.cashbackEarned} Cashback Coins)` : ""}
                            </span>
                          )}
                          {(ord.walletCoinsUsed || 0) > 0 && (
                            <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                              Wallet Coins Used: {ord.walletCoinsUsed} Coins (-₹{ord.walletCoinsUsed})
                            </span>
                          )}
                        </div>
                      )}
                      {ord.cancelReason && (
                        <p className="mt-1 text-xs font-medium text-red-700 dark:text-red-400">
                          Reason: {ord.cancelReason}
                        </p>
                      )}
                      {Array.isArray(ord.adminMessages) && ord.adminMessages.length > 0 ? (
                        <div className="mt-1.5 space-y-1">
                          {ord.adminMessages.map((msg) => (
                            <p key={msg.id} className="text-xs font-medium text-amber-800 dark:text-amber-300">
                              {msg.source === "kitchen" ? "Kitchen Msg" : "Admin Msg"}: {msg.text}
                            </p>
                          ))}
                        </div>
                      ) : ord.adminReply ? (
                        <p className="mt-1 text-xs font-medium text-stone-700 dark:text-stone-300">
                          Admin Reply: {ord.adminReply}
                        </p>
                      ) : null}
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-xl font-bold tabular-nums">₹{ord.totalAmount}</p>
                      <button
    type="button"
    onClick={() => setKotOrder(ord)}
    className="mt-1 inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold dark:border-stone-700"
  >
                        <Printer className="h-3 w-3" />
                        Print KOT
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    {ord.items.map((i, idx) => <div key={idx} className="flex items-center justify-between">
                        <span className="flex items-center gap-2 font-medium">
                          <span className="flex h-4 w-4 items-center justify-center rounded border border-emerald-700">
                            <span className="h-2 w-2 rounded-full bg-emerald-700" />
                          </span>
                          {i.qty} × {i.name} {i.variantName ? `(${i.variantName})` : ""}
                        </span>
                        <span className="font-mono tabular-nums">₹{i.lineTotal}</span>
                      </div>)}
                  </div>

                  {isFinalized ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-stone-500">
                        <Lock className="h-3.5 w-3.5" />
                        Order {ord.status} — Status &amp; Dispatch controls are locked
                      </span>
                      {ord.deliveryPartnerName && (
                        <span className="font-mono text-stone-500">
                          Rider: {ord.deliveryPartnerName}
                          {ord.deliveryPartnerVehicleNumber ? ` · ${ord.deliveryPartnerVehicleNumber}` : ""}
                        </span>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                        {ord.paymentMethod === "UPI" && ord.paymentStatus === "Pending" && <>
                            <button
        type="button"
        onClick={() => verifyUpi(ord.id, "Verified")}
        className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
      >
                              Verify UTR
                            </button>
                            <button
        type="button"
        onClick={() => verifyUpi(ord.id, "Rejected")}
        className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
      >
                              Reject UTR
                            </button>
                          </>}

                        {ord.paymentMethod === "UPI" && ord.paymentStatus === "Rejected" && (
                          <span className="rounded-xl border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                            UTR Rejected — Waiting for customer to Pay Again, enter new UTR, or switch to COD
                          </span>
                        )}

                        {["New", "Accepted", "Preparing", "Ready", "Out for Delivery"].map((st) => {
                          const needsRider = st === "Out for Delivery" && !hasRider;
                          const needsPaymentVerify = st === "Accepted" && ord.paymentMethod === "UPI" && ord.paymentStatus !== "Verified";
                          return <button
        key={st}
        type="button"
        disabled={needsRider || needsPaymentVerify}
        title={needsPaymentVerify ? "Verify UPI UTR first (or wait for customer to switch to COD)" : needsRider ? "Assign a delivery partner first" : undefined}
        onClick={async () => {
          const msg = replyDraft.trim() || void 0;
          await updateOrderStatus(ord.id, st, void 0, msg, "admin");
          if (msg) setOrderReplyDraft((prev) => ({ ...prev, [ord.id]: "" }));
        }}
        className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${ord.status === st ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "border border-stone-300 text-stone-700 dark:border-stone-700 dark:text-stone-300"}`}
      >
                            {st}
                          </button>;
                        })}

                        <button
                          type="button"
                          onClick={async () => {
                            const msg = replyDraft.trim();
                            await updateOrderStatus(
                              ord.id,
                              "Rejected",
                              void 0,
                              msg || "Order rejected by kitchen / admin",
                              "admin"
                            );
                            if (msg) setOrderReplyDraft((prev) => ({ ...prev, [ord.id]: "" }));
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Reject Order
                        </button>

                        {ord.kitchenDispatched ? <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Dispatched
                            </span> : <button
        type="button"
        disabled={!hasRider || (ord.paymentMethod === "UPI" && ord.paymentStatus !== "Verified")}
        title={ord.paymentMethod === "UPI" && ord.paymentStatus !== "Verified" ? "Verify UPI UTR before dispatching" : !hasRider ? "Assign a delivery partner before dispatching" : "Dispatch order to assigned partner"}
        onClick={() => dispatchOrder(ord.id)}
        className="inline-flex items-center gap-1 rounded-xl bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-45"
      >
                              <Send className="h-3.5 w-3.5" />
                              {hasRider ? "Dispatch Order" : "Assign Partner to Dispatch"}
                            </button>}

                        <select
        value={ord.deliveryPartnerId || ""}
        onChange={(e) => assignRider(ord.id, e.target.value)}
        className="ml-auto rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
      >
                          <option value="">
                            {stats.onlineRiders === 0 ? "No Online Riders Available" : "Assign Online Rider..."}
                          </option>
                          {data.deliveryPartners.map((p) => <option key={p.id} value={p.id} disabled={!p.isOnline}>
                              {p.name}{p.vehicleNumber ? ` · ${p.vehicleNumber}` : ""} ({p.isOnline ? "Online" : "Offline \u2014 Unavailable"})
                            </option>)}
                        </select>
                      </div>
                    </>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={replyDraft}
                      onChange={(e) =>
                        setOrderReplyDraft((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      placeholder="Send message to customer on this order..."
                      className="min-w-[220px] flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!replyDraft.trim()) return;
                        await updateOrderStatus(ord.id, void 0, void 0, replyDraft.trim(), "admin");
                        setOrderReplyDraft((prev) => ({ ...prev, [ord.id]: "" }));
                      }}
                      className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                    >
                      Send Message to User
                    </button>
                  </div>
                </div>;
  })}
            </div>}

          {
    /* 3. KITCHEN KDS KANBAN CARDS (Screenshot 5 Color-Coded Blue/Amber/Red/Green Cards + Veg Badges) */
  }
          {tab === "kds" && <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold">Kitchen Display (KDS)</h1>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-xl bg-slate-700 px-3 py-1.5 text-white">New ({stats.newCount})</span>
                  <span className="rounded-xl bg-amber-500 px-3 py-1.5 text-stone-950">In Kitchen ({stats.preparingCount})</span>
                  <span className="rounded-xl bg-red-600 px-3 py-1.5 text-white">Delayed ({stats.delayed})</span>
                  <span className="rounded-xl bg-emerald-600 px-3 py-1.5 text-white">Ready / Done ({stats.readyCount})</span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOrders.filter((o) => o.status !== "Cancelled" && o.status !== "Rejected").map((ord) => {
    const isDelayed = ord.prepExtraMins > 0;
    const headerColor = ord.status === "Ready" || ord.status === "Delivered" || ord.status === "Out for Delivery" ? "bg-emerald-600 text-white" : isDelayed ? "bg-red-600 text-white" : ord.status === "New" ? "bg-slate-600 text-white" : "bg-amber-500 text-white";
    return <div
      key={ord.id}
      className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"
    >
                        <div className={`flex items-center justify-between px-4 py-3 ${headerColor}`}>
                          <div>
                            <p className="text-xs font-bold">{ord.customerName}</p>
                            <p className="text-[11px] opacity-90">{ord.area} · {ord.paymentMethod}</p>
                          </div>
                          <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-bold text-stone-900">
                            {ord.orderNumber}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2 text-[11px] text-stone-500 dark:border-stone-800">
                          <span className="font-mono font-semibold text-stone-800 dark:text-stone-200">
                            Status: {ord.status}
                          </span>
                          <span>ETA ~{ord.etaMins}m</span>
                        </div>

                        <div className="flex-1 space-y-2 p-4 text-xs">
                          {ord.items.map((item, idx) => <div key={idx} className="flex items-center justify-between">
                              <span className="flex items-center gap-2 font-medium">
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-emerald-700">
                                  <span className="h-2 w-2 rounded-full bg-emerald-700" />
                                </span>
                                {item.name} {item.variantName ? `(${item.variantName})` : ""}
                              </span>
                              <span className="font-mono font-bold">×{item.qty}</span>
                            </div>)}

                          {Array.isArray(ord.adminMessages) && ord.adminMessages.length > 0 && (
                            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                              <span className="font-bold">Last Msg: </span>
                              {ord.adminMessages[ord.adminMessages.length - 1].text}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 border-t border-stone-100 px-3 py-2 dark:border-stone-800">
                          <input
                            type="text"
                            value={orderReplyDraft[`kds_${ord.id}`] || ""}
                            onChange={(e) =>
                              setOrderReplyDraft((prev) => ({ ...prev, [`kds_${ord.id}`]: e.target.value }))
                            }
                            placeholder="Message customer from kitchen..."
                            className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-[11px] dark:border-stone-700 dark:bg-stone-950"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const txt = (orderReplyDraft[`kds_${ord.id}`] || "").trim();
                              if (!txt) return;
                              await updateOrderStatus(ord.id, void 0, void 0, txt, "kitchen");
                              setOrderReplyDraft((prev) => ({ ...prev, [`kds_${ord.id}`]: "" }));
                            }}
                            className="rounded-lg bg-stone-900 px-2.5 py-1.5 text-[11px] font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
                          >
                            Send
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 border-t border-stone-100 p-3 dark:border-stone-800">
                          <button
      type="button"
      onClick={() => updateOrderStatus(ord.id, void 0, 5)}
      className="rounded-xl border border-stone-300 py-2 text-xs font-semibold hover:bg-stone-50 dark:border-stone-700"
    >
                            +5 Min Prep
                          </button>
                          {ord.kitchenDispatched ? <span className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Dispatched
                            </span> : <button
      type="button"
      disabled={!ord.deliveryPartnerId}
      title={!ord.deliveryPartnerId ? "Assign partner in Live Orders tab first" : undefined}
      onClick={() => dispatchOrder(ord.id)}
      className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
    >
                              <Send className="h-3.5 w-3.5" />
                              {ord.deliveryPartnerId ? "Dispatch Order" : "Assign Partner First"}
                            </button>}
                        </div>
                      </div>;
  })}
              </div>
            </div>}

          {
    /* 4. MENU MANAGEMENT (Full CRUD Modal + Variants + Add-Ons + Image Upload) */
  }
          {tab === "menu" && <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold">Menu &amp; Dish Management</h1>
                  <p className="text-xs text-stone-500">
                    Create, edit, or delete dishes with descriptions, variants, add-ons, portion size, timing, and pricing.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={cloudinaryMigrating}
                    onClick={handleMigrateAllToCloudinary}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-stone-950 px-3.5 py-2.5 text-xs font-bold text-amber-300 shadow-sm hover:border-amber-400 hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cloudinaryMigrating ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
                    {cloudinaryMigrating ? "Uploading to Cloudinary..." : "Sync All Images to Cloudinary"}
                  </button>
                  <button
                    type="button"
                    onClick={openCreateProductModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-800"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Food Item
                  </button>
                </div>
              </div>

              {cloudinaryStatus && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-stone-950/90 px-4 py-3 text-xs text-stone-200">
                  <div className="space-y-0.5">
                    <p className="font-bold text-amber-300">
                      Cloudinary CDN: {cloudinaryStatus.configured ? `Connected (${cloudinaryStatus.cloudName || cloudinaryStatus.folder})` : "Keys Not Set on Backend"}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      {cloudinaryStatus.configured
                        ? `Uploaded on Cloudinary: ${cloudinaryStatus.migrated ?? 0} • Pending local/inline: ${cloudinaryStatus.pending ?? 0}. All new uploads go straight to Cloudinary automatically.`
                        : "Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) on Render backend env vars. Until then, local images stay active so nothing breaks."}
                    </p>
                    {cloudinaryMessage && (
                      <p className="text-[11px] font-medium text-amber-200">{cloudinaryMessage}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={loadCloudinaryStatus}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-stone-900 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-stone-800"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh Status
                  </button>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <div>
                    <p className="text-xs font-bold uppercase text-stone-500">Complete Food Item Editor</p>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                      Add full descriptions, Variants (e.g. Half:0, Full:40), Add-Ons (e.g. Extra Ginger:10), Original MRP, Prep Time, Portion Size, SKU &amp; Availability window.
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={openCreateProductModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Open Add Dish Form
                    </button>
                    <span className="inline-flex items-center rounded-xl bg-stone-100 px-3 py-2 font-mono text-[11px] font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                      {data.menuItems.length} Total Dishes
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <div>
                    <p className="text-xs font-bold uppercase text-stone-500">Bulk Price Adjustment</p>
                    <p className="mt-1 text-xs text-stone-500">Apply a uniform percentage increase/decrease across all menu items.</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="number"
                      value={bulkPct}
                      onChange={(e) => setBulkPct(e.target.value)}
                      className="w-24 rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const pct = Number(bulkPct);
                        if (!Number.isFinite(pct) || pct === 0 || Math.abs(pct) > 50) {
                          notify("Enter a non-zero percentage between -50 and +50.");
                          return;
                        }
                        try {
                          const res = await apiRequest("/api/admin/menu/bulk-price", {
                            method: "POST",
                            body: JSON.stringify({ percentChange: pct })
                          });
                          if (Array.isArray(res?.menuItems)) {
                            setData((prev) => (prev ? { ...prev, menuItems: res.menuItems } : prev));
                          }
                          await Promise.all([loadOverview(), reloadBootstrap(true)]);
                          notify(`Bulk pricing updated (${pct > 0 ? "+" : ""}${pct}%)`);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : "Failed to update bulk pricing");
                        }
                      }}
                      className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Apply % Change
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs dark:border-amber-900 dark:bg-amber-950/25">
                <p className="font-bold text-amber-950 dark:text-amber-300">
                  Menu Table Column Declaration (Field Usage Guide)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-[11px] text-stone-700 dark:text-stone-300">
                  <p><strong>SKU &amp; Dish:</strong> Unique SKU code (for Item-Wise Coupons), food name, description &amp; Veg/Combo tags.</p>
                  <p><strong>Category &amp; Portion:</strong> Storefront filter tab grouping + portion size &amp; prep timing.</p>
                  <p><strong>Variants &amp; Add-ons:</strong> Size options (Name:Delta) and optional toppings (Name:Price) shown on order.</p>
                  <p><strong>Selling / MRP / Cost (₹):</strong> Customer price, crossed-out original MRP &amp; kitchen cost for P&amp;L.</p>
                  <p><strong>Stock &amp; Timing:</strong> Nightly servings count plus HH:MM availability window &amp; night slots.</p>
                  <p><strong>Actions:</strong> Instant Available/Sold Out toggle, full Edit modal, and Delete dish.</p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    <tr>
                      <th className="px-4 py-3">Dish &amp; Description</th>
                      <th className="px-4 py-3">Category &amp; Portion</th>
                      <th className="px-4 py-3">Variants &amp; Add-ons</th>
                      <th className="px-4 py-3">Price / Cost (₹)</th>
                      <th className="px-4 py-3">Stock &amp; Timing</th>
                      <th className="px-4 py-3">Status &amp; Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {data.menuItems.map((m) => <tr key={m.id} className="align-top">
                        <td className="px-4 py-3 max-w-xs">
                          <div className="flex items-start gap-2.5">
                            {m.imageUrl ? (
                              <img
                                src={m.imageUrl}
                                alt={m.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                {m.isVeg ? "VEG" : "NV"}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] text-stone-400">{m.sku}</span>
                                {m.isBestSeller && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                    BEST SELLER
                                  </span>
                                )}
                                {m.isCombo && (
                                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold text-purple-800">
                                    COMBO
                                  </span>
                                )}
                              </div>
                              <p className="font-bold text-stone-900 dark:text-stone-100">{m.name}</p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-500">{m.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{m.category}</p>
                          <p className="text-[11px] text-stone-500">
                            {m.portionSize || "Standard"} · {m.prepTimeMins}m prep
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[11px]">
                          <p className="text-stone-700 dark:text-stone-300">
                            <strong>Variants:</strong>{" "}
                            {Array.isArray(m.variants) && m.variants.length > 0
                              ? m.variants.map((v) => `${v.name} (+₹${v.priceDelta})`).join(", ")
                              : "None"}
                          </p>
                          <p className="mt-0.5 text-stone-500">
                            <strong>Add-ons:</strong>{" "}
                            {Array.isArray(m.addons) && m.addons.length > 0
                              ? m.addons.map((a) => `${a.name} (+₹${a.price})`).join(", ")
                              : "None"}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          <p className="font-bold text-stone-900 dark:text-amber-400">
                            ₹{m.price}
                            {m.originalPrice && m.originalPrice > m.price && (
                              <span className="ml-1.5 text-[11px] font-normal text-stone-400 line-through">
                                ₹{m.originalPrice}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-stone-500">Cost: ₹{m.foodCost}</p>
                        </td>
                        <td className="px-4 py-3 text-[11px]">
                          <p className="font-mono font-semibold">{m.stockQty} units</p>
                          {(m.startTime || m.endTime) && (
                            <p className="font-mono text-[10px] text-stone-500">
                              {m.startTime || "22:00"} – {m.endTime || "04:00"}
                            </p>
                          )}
                          <p className="mt-0.5 text-[10px] text-stone-400">
                            {Array.isArray(m.slotTags) && m.slotTags.length > 0
                              ? `${m.slotTags.length} slots`
                              : "All Night"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await apiRequest(`/api/admin/menu/${m.id}`, {
                                    method: "PATCH",
                                    body: JSON.stringify({ isAvailable: !m.isAvailable })
                                  });
                                  if (Array.isArray(res?.menuItems)) {
                                    setData((prev) => (prev ? { ...prev, menuItems: res.menuItems } : prev));
                                  }
                                  await Promise.all([loadOverview(), reloadBootstrap(true)]);
                                } catch (err) {
                                  notify(err instanceof Error ? err.message : "Failed to toggle availability");
                                }
                              }}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${m.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}
                            >
                              {m.isAvailable ? "Available" : "Sold Out"}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProductModal(m)}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDish(m)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>}

          {
    /* 5. DELIVERY FLEET + PARTNER UPI QR COD SETTLEMENT */
  }
          {tab === "delivery" && <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Delivery Partners &amp; Partner UPI QR Settlement</h1>
              <div className="grid gap-4 md:grid-cols-3">
                {data.deliveryPartners.map((p) => <div key={p.id} className="rounded-2xl border border-stone-200 bg-white p-5 text-xs dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-sm font-bold">
                        <Bike className="h-4 w-4 text-amber-700" />
                        {p.name}
                      </span>
                      <span className={p.isOnline ? "font-bold text-emerald-700" : "text-stone-400"}>
                        {p.isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                    <p className="mt-1 text-stone-500">{p.phone} · {p.vehicleNumber} · {p.zone}</p>
                    <p className="mt-1.5 rounded-lg bg-stone-50 px-2.5 py-1 font-mono text-[11px] text-stone-700 dark:bg-stone-950 dark:text-stone-300">
                      Partner UPI: {p.upiId || "Not Provided"}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono font-bold text-amber-700">COD Held: ₹{p.codCashHeld}</span>
                      <span className="font-mono text-stone-500">Earnings: ₹{p.totalEarnings}</span>
                    </div>

                    <button
    type="button"
    onClick={() => setCodSettlePartner(p)}
    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
  >
                      <QrCode className="h-4 w-4" />
                      {p.codCashHeld > 0 ? `Clear / Pay COD QR (\u20B9${p.codCashHeld})` : "Open Partner UPI QR"}
                    </button>
                  </div>)}
              </div>

              <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/admin/delivery-notices", {
        method: "POST",
        body: JSON.stringify({ title: noticeTitle, message: noticeMsg, priority: noticePriority })
      });
      setNoticeTitle("");
      setNoticeMsg("");
      await loadOverview();
      notify("Broadcasted notice to rider fleet");
    }}
    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <h2 className="font-display text-lg font-bold">Broadcast Rider Notice</h2>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
    type="text"
    required
    value={noticeTitle}
    onChange={(e) => setNoticeTitle(e.target.value)}
    placeholder="Notice Headline"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs sm:col-span-2 dark:border-stone-700 dark:bg-stone-950"
  />
                  <select
    value={noticePriority}
    onChange={(e) => setNoticePriority(e.target.value)}
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                    <option value="normal">Normal Priority</option>
                    <option value="urgent">Urgent Alert</option>
                  </select>
                </div>
                <textarea
    required
    rows={2}
    value={noticeMsg}
    onChange={(e) => setNoticeMsg(e.target.value)}
    placeholder="Instruction or surge bonus details..."
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <button type="submit" className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white">
                  Send Notice to Riders
                </button>
              </form>
            </div>}

          {
    /* 6. COUPONS (Terms & Conditions + Item-Wise Suggestions + Cashback) */
  }
          {tab === "coupons" && <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-2xl font-bold">Coupons CRUD, Item-Wise Suggestions &amp; Cashback</h1>
                {editingCouponId && <button
    type="button"
    onClick={() => {
      setEditingCouponId(null);
      setNewCouponCode("");
      setNewCouponTitle("");
      setNewCouponTerms("");
      setSelectedCouponSkus([]);
      setNewCouponOneTime(true);
    }}
    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700"
  >
                    Cancel Editing
                  </button>}
              </div>

              <form
    onSubmit={async (e) => {
      e.preventDefault();
      const payload = {
        code: newCouponCode,
        title: newCouponTitle || newCouponCode,
        type: newCouponType,
        value: Number(newCouponValue),
        minSubtotal: Number(newCouponMinSubtotal),
        applicableSkus: selectedCouponSkus,
        termsAndConditions: newCouponTerms,
        oneTimePerUser: newCouponOneTime
      };
      if (editingCouponId) {
        await apiRequest(`/api/admin/coupons/${editingCouponId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        notify(`Updated coupon ${newCouponCode.toUpperCase()}`);
      } else {
        await apiRequest("/api/admin/coupons", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        notify("Coupon created & live!");
      }
      setEditingCouponId(null);
      setNewCouponCode("");
      setNewCouponTitle("");
      setNewCouponTerms("");
      setSelectedCouponSkus([]);
      setNewCouponOneTime(true);
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
    }}
    className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <div className="grid gap-3 sm:grid-cols-5">
                  <input
    type="text"
    required
    value={newCouponCode}
    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
    placeholder="CODE (e.g. XMAS50)"
    className="rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs uppercase dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    value={newCouponTitle}
    onChange={(e) => setNewCouponTitle(e.target.value)}
    placeholder="Short Title"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <select
    value={newCouponType}
    onChange={(e) => setNewCouponType(e.target.value)}
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                    <option value="FLAT">Flat ₹ Off</option>
                    <option value="PERCENTAGE">Percentage % Off</option>
                    <option value="ITEM_WISE">Item/SKU-Wise Off</option>
                    <option value="CASHBACK">Cashback → Auto Wallet Coins</option>
                  </select>
                  <input
    type="number"
    value={newCouponValue}
    onChange={(e) => setNewCouponValue(e.target.value)}
    placeholder={newCouponType === "CASHBACK" ? "Cashback Coins" : "Discount Value"}
    className="rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="number"
    value={newCouponMinSubtotal}
    onChange={(e) => setNewCouponMinSubtotal(e.target.value)}
    placeholder="Min Subtotal ₹"
    className="rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                </div>

                {
    /* Item-Wise Dish Autocomplete Picker */
  }
                {newCouponType === "ITEM_WISE" && <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-3.5 dark:border-amber-800 dark:bg-amber-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                        Select Dish / SKU Suggestions (Click to Toggle)
                      </span>
                      <input
    type="search"
    value={skuFilter}
    onChange={(e) => setSkuFilter(e.target.value)}
    placeholder="Search dishes..."
    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {data.menuItems.filter(
    (m) => !skuFilter.trim() || m.name.toLowerCase().includes(skuFilter.toLowerCase()) || m.sku.toLowerCase().includes(skuFilter.toLowerCase())
  ).map((item) => {
    const active = selectedCouponSkus.includes(item.sku);
    return <button
      key={item.id}
      type="button"
      onClick={() => setSelectedCouponSkus(
        (prev) => active ? prev.filter((s) => s !== item.sku) : [...prev, item.sku]
      )}
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${active ? "bg-emerald-700 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"}`}
    >
                              {item.name} <span className="font-mono opacity-75">({item.sku})</span>
                            </button>;
  })}
                    </div>
                  </div>}

                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400">
                    Terms &amp; Conditions
                  </label>
                  <textarea
    rows={2}
    required
    value={newCouponTerms}
    onChange={(e) => setNewCouponTerms(e.target.value)}
    placeholder="e.g. Valid once per account & mobile number on orders above ₹149."
    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300">
                  <input
    type="checkbox"
    checked={newCouponOneTime}
    onChange={(e) => setNewCouponOneTime(e.target.checked)}
    className="h-4 w-4 rounded border-stone-300 accent-amber-700"
  />
                  Restrict to 1 redemption per user account &amp; 10-digit mobile number
                </label>

                <div className="flex items-center gap-3">
                  <button type="submit" className="rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-800">
                    {editingCouponId ? "Update Coupon" : "Publish Coupon"}
                  </button>
                </div>
              </form>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.coupons.map((c) => {
    const usedCount = Math.max(
      c.totalRedemptions || 0,
      c.redemptions?.length || 0,
      c.usedByPhones?.length || 0,
      c.usedByUserIds?.length || 0
    );
    return <div
      key={c.id}
      className={`flex flex-col justify-between rounded-2xl border p-4 text-xs ${c.active ? "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900" : "border-stone-200 bg-stone-100/80 opacity-75 dark:border-stone-800 dark:bg-stone-900/50"}`}
    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-amber-800 dark:text-amber-400">{c.code}</span>
                          <span
      className={`rounded px-2 py-0.5 text-[10px] font-bold ${c.type === "CASHBACK" ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}
    >
                            {c.type} ({c.type === "PERCENTAGE" ? `${c.value}%` : c.type === "CASHBACK" ? `+${c.value} Coins` : `\u20B9${c.value}`})
                          </span>
                        </div>
                        <p className="mt-1 font-semibold">{c.title}</p>
                        <p className="mt-1 text-[11px] text-stone-500">T&amp;C: {c.termsAndConditions}</p>
                        {c.applicableSkus.length > 0 && <p className="mt-1 font-mono text-[10px] text-amber-700">SKUs: {c.applicableSkus.join(", ")}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] text-stone-500">
                          <span>Min ₹{c.minSubtotal}</span>
                          <span>·</span>
                          <span>{c.oneTimePerUser ? "1-Time/User & Phone" : "Multi-Use"}</span>
                          <span>·</span>
                          <span className="font-bold tabular-nums text-stone-800 dark:text-stone-200">{usedCount} redemptions</span>
                          <span>·</span>
                          <span className={c.active ? "font-bold text-emerald-700" : "font-bold text-red-600"}>
                            {c.active ? "Active" : "Paused"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3 dark:border-stone-800">
                        <button
      type="button"
      onClick={() => {
        setEditingCouponId(c.id);
        setNewCouponCode(c.code);
        setNewCouponTitle(c.title);
        setNewCouponType(c.type);
        setNewCouponValue(String(c.value));
        setNewCouponMinSubtotal(String(c.minSubtotal));
        setNewCouponTerms(c.termsAndConditions);
        setSelectedCouponSkus(c.applicableSkus || []);
        setNewCouponOneTime(Boolean(c.oneTimePerUser));
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700"
    >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/coupons/${c.id}`, {
          method: "PATCH",
          body: JSON.stringify({ active: !c.active })
        });
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify(`${c.code} ${c.active ? "paused" : "activated"}`);
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
    >
                          <Pause className="h-3 w-3" />
                          {c.active ? "Pause" : "Activate"}
                        </button>
                        <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify(`Deleted coupon ${c.code}`);
      }}
      className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
    >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>;
  })}
              </div>

              {/* Coupon Redemptions Audit Log */}
              <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">Coupon Redemptions History (User, Time &amp; Date)</h2>
                    <p className="text-xs text-stone-500">
                      Tracks exact customer, order number, benefit, and timestamp for every coupon redemption.
                    </p>
                  </div>
                  <select
                    value={couponLogFilter}
                    onChange={(e) => setCouponLogFilter(e.target.value)}
                    className="rounded-xl border border-stone-300 px-3 py-1.5 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                  >
                    <option value="ALL">All Coupons</option>
                    {data.coupons.map((c) => (
                      <option key={c.id} value={c.code}>
                        {c.code} ({c.redemptions?.length || 0} logged)
                      </option>
                    ))}
                  </select>
                </div>

                {(() => {
                  const allRedemptions = data.coupons
                    .flatMap((c) => c.redemptions || [])
                    .filter((r) => couponLogFilter === "ALL" || r.couponCode === couponLogFilter)
                    .sort((a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime());
                  if (allRedemptions.length === 0) {
                    return (
                      <p className="py-4 text-xs text-stone-500">
                        No coupon redemptions recorded yet for this filter.
                      </p>
                    );
                  }
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                          <tr>
                            <th className="px-3 py-2.5">Date &amp; Time</th>
                            <th className="px-3 py-2.5">Coupon</th>
                            <th className="px-3 py-2.5">Customer</th>
                            <th className="px-3 py-2.5">Order #</th>
                            <th className="px-3 py-2.5 text-right">Discount / Cashback</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                          {allRedemptions.map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-stone-600 dark:text-stone-400">
                                {new Date(r.redeemedAt).toLocaleString()}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-bold text-amber-800 dark:text-amber-400">
                                {r.couponCode}
                              </td>
                              <td className="px-3 py-2.5">
                                <p className="font-semibold">{r.userName}</p>
                                <p className="font-mono text-[10px] text-stone-500">
                                  {r.userEmail} · {r.userPhone}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 font-mono font-semibold">{r.orderNumber}</td>
                              <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                {r.discountAmount > 0 ? `-₹${r.discountAmount}` : ""}
                                {r.cashbackCoins > 0 ? ` +${r.cashbackCoins} Coins` : ""}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              {/* Chai Club 50 & Mystery Box Offer Controls inside Coupons tab */}
              <AdminCampaignPanel />
            </div>}

          {
    /* 7. HERO SLIDER CRUD */
  }
          {tab === "slider" && <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="font-display text-2xl font-bold">Storefront Hero Slider Manager</h1>
                  <p className="text-xs text-stone-500">
                    Add, edit, reorder, hide, or delete image slides. Storefront renders clean full-bleed images with one compact left CTA button.
                  </p>
                </div>
                {editingSlideId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSlideId(null);
                      setSlideTitle("");
                      setSlideSubtitle("");
                      setSlideBadge("NIGHT SPECIAL");
                      setSlideCtaLabel("Order Now");
                      setSlideCtaRoute("#menu-catalog");
                      setSlideVisualTheme("kulhad-chai");
                      setSlideSortOrder("1");
                      setSlideImageUrl("");
                    }}
                    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 dark:border-stone-700"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              <form
    onSubmit={async (e) => {
      e.preventDefault();
      try {
        const payload = {
          title: slideTitle,
          subtitle: slideSubtitle,
          badgeText: slideBadge,
          ctaLabel: slideCtaLabel,
          ctaRoute: slideCtaRoute,
          imageUrl: slideImageUrl || void 0,
          visualTheme: slideVisualTheme,
          sortOrder: Number(slideSortOrder) || undefined
        };
        if (editingSlideId) {
          await apiRequest(`/api/admin/slides/${editingSlideId}`, {
            method: "PATCH",
            body: JSON.stringify(payload)
          });
          notify("Hero slide updated!");
        } else {
          await apiRequest("/api/admin/slides", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          notify("Hero slide published!");
        }
        setEditingSlideId(null);
        setSlideTitle("");
        setSlideSubtitle("");
        setSlideBadge("NIGHT SPECIAL");
        setSlideCtaLabel("Order Now");
        setSlideCtaRoute("#menu-catalog");
        setSlideSortOrder("1");
        setSlideImageUrl("");
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to save slide");
      }
    }}
    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <div className="flex items-center justify-between text-xs font-bold text-stone-700 dark:text-stone-200">
                  <span>{editingSlideId ? "Editing Hero Slide" : "Add New Hero Slide"}</span>
                  <span className="font-mono text-[10px] font-normal text-stone-400">Recommended ratio: 24:9 wide banner</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
    type="text"
    required
    value={slideTitle}
    onChange={(e) => setSlideTitle(e.target.value)}
    placeholder="Slide Title (for SEO alt text)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs sm:col-span-2 dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    value={slideBadge}
    onChange={(e) => setSlideBadge(e.target.value)}
    placeholder="Badge (e.g. NEW YEAR 2027)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                </div>
                <input
    type="text"
    required
    value={slideSubtitle}
    onChange={(e) => setSlideSubtitle(e.target.value)}
    placeholder="Short internal description..."
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <div className="grid gap-3 sm:grid-cols-4">
                  <input
    type="text"
    value={slideCtaLabel}
    onChange={(e) => setSlideCtaLabel(e.target.value)}
    placeholder="Button Label (e.g. Order Now)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    value={slideCtaRoute}
    onChange={(e) => setSlideCtaRoute(e.target.value)}
    placeholder="Target (#menu-catalog or /orders)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <select
    value={slideVisualTheme}
    onChange={(e) => setSlideVisualTheme(e.target.value)}
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                    <option value="kulhad-chai">Kulhad Visual</option>
                    <option value="charcha-combo">Charcha Combo Visual</option>
                    <option value="flask-chai">Flask Chai Visual</option>
                    <option value="christmas">Christmas 3D Visual</option>
                    <option value="newyear2027">Happy New Year 2027 Visual</option>
                    <option value="diwali">Diwali Visual</option>
                  </select>
                  <input
    type="number"
    min="1"
    value={slideSortOrder}
    onChange={(e) => setSlideSortOrder(e.target.value)}
    placeholder="Order (1, 2...)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
    ref={slideFileRef}
    type="file"
    accept="image/*"
    onChange={(e) => handleImageRead(e, setSlideImageUrl)}
    className="hidden"
  />
                  <button
    type="button"
    onClick={() => slideFileRef.current?.click()}
    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold dark:border-stone-700"
  >
                    <Upload className="h-3.5 w-3.5" />
                    {slideImageUrl ? "Change Slide Image" : "Upload Slide Image"}
                  </button>
                  {slideImageUrl && (
                    <img src={slideImageUrl} alt="Slide preview" className="h-10 w-20 rounded-lg border border-stone-300 object-cover" />
                  )}
                  <button type="submit" className="ml-auto rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800">
                    {editingSlideId ? "Save Slide Changes" : "Add Hero Slide"}
                  </button>
                </div>
              </form>

              <div className="grid gap-4 sm:grid-cols-2">
                {data.heroSlides.map((s) => <div key={s.id} className="rounded-2xl border border-stone-200 bg-white p-4 text-xs dark:border-stone-800 dark:bg-stone-900">
                    {s.imageUrl && <img src={s.imageUrl} alt={s.title} className="mb-3 h-32 w-full rounded-xl object-cover" />}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-amber-700">#{s.sortOrder || 1} · {s.badgeText}</span>
                      <span className={s.active ? "font-bold text-emerald-700" : "text-stone-400"}>
                        {s.active ? "Active" : "Hidden"}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold">{s.title}</h3>
                    <p className="mt-1 text-stone-500">{s.subtitle}</p>
                    <p className="mt-1 font-mono text-[10px] text-stone-400">
                      CTA: {s.ctaLabel || "Order Now"} → {s.ctaRoute || "#menu-catalog"} · Theme: {s.visualTheme || "kulhad-chai"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
    type="button"
    onClick={() => {
      setEditingSlideId(s.id);
      setSlideTitle(s.title || "");
      setSlideSubtitle(s.subtitle || "");
      setSlideBadge(s.badgeText || "NIGHT SPECIAL");
      setSlideCtaLabel(s.ctaLabel || "Order Now");
      setSlideCtaRoute(s.ctaRoute || "#menu-catalog");
      setSlideVisualTheme(s.visualTheme || "kulhad-chai");
      setSlideSortOrder(String(s.sortOrder || 1));
      setSlideImageUrl(s.imageUrl || "");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }}
    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
  >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
    type="button"
    onClick={async () => {
      try {
        await apiRequest(`/api/admin/slides/${s.id}`, {
          method: "PATCH",
          body: JSON.stringify({ active: !s.active })
        });
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify(s.active ? "Slide hidden" : "Slide activated");
      } catch (err) {
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify(err instanceof Error ? err.message : "Slide could not be updated");
      }
    }}
    className="rounded-lg border border-stone-300 px-3 py-1.5 font-semibold"
  >
                        {s.active ? "Hide" : "Activate"}
                      </button>
                      <button
    type="button"
    onClick={async () => {
      try {
        await apiRequest(`/api/admin/slides/${s.id}`, { method: "DELETE" });
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify("Slide deleted");
      } catch (err) {
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify(err instanceof Error ? err.message : "Slide could not be deleted");
      }
    }}
    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white"
  >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>)}
              </div>
            </div>}

          {
    /* 8. 3D FESTIVAL UI THEME ENGINE (Christmas + Happy New Year 2027 + Full Button Styles) */
  }
          {tab === "theme" && <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">3D Festival UI Theme Engine</h1>
                <p className="text-xs text-stone-500">
                  Switching festivals updates full 3D button styles, bevels, seasonal colors, and dish cards live (Christmas, Happy New Year 2027, Diwali, Holi, Monsoon, Winter).
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.festivalPresets.map((preset) => {
    const active = data.festivalTheme.presetKey === preset.presetKey;
    return <button
      key={preset.presetKey}
      type="button"
      onClick={() => applyThemePreset(preset.presetKey)}
      className={`rounded-2xl border-2 p-4 text-left transition ${active ? "border-amber-600 bg-amber-50 shadow-md dark:bg-amber-950/30" : "border-stone-200 bg-white hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900"}`}
    >
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                        <span>{preset.buttonVariant} · {preset.motifLabel}</span>
                        {active && <CheckCircle2 className="h-4 w-4 text-amber-700" />}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold">{preset.name}</h3>
                      <p className="mt-1 text-xs text-stone-500">{preset.taglineBanner}</p>
                    </button>;
  })}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                  <h3 className="text-xs font-bold uppercase text-stone-500">Customize Active Festival Copy</h3>
                  <input
    type="text"
    value={themeBannerEdit}
    onChange={(e) => setThemeBannerEdit(e.target.value)}
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    value={themeGreetingEdit}
    onChange={(e) => setThemeGreetingEdit(e.target.value)}
    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <button
    type="button"
    onClick={() => applyThemePreset()}
    className={`px-4 py-2 text-xs font-semibold ${festivalStyles.primaryBtn}`}
  >
                    Save &amp; Broadcast Festival Copy
                  </button>
                </div>

                {
    /* Live 3D Bevel & Surface Preview */
  }
                <div className={`rounded-2xl p-5 ${festivalStyles.heroBackdrop}`}>
                  <p className="font-mono text-[10px] uppercase tracking-widest opacity-80">
                    Live 3D Theme Preview · {data.festivalTheme.name} ({data.festivalTheme.buttonVariant})
                  </p>
                  <p className="mt-1 font-display text-xl font-bold">{data.festivalTheme.taglineBanner}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" className={`px-4 py-2.5 text-xs font-bold ${festivalStyles.primaryBtn}`}>
                      3D Primary CTA
                    </button>
                    <button type="button" className={`px-4 py-2.5 text-xs font-bold ${festivalStyles.secondaryBtn}`}>
                      3D Secondary CTA
                    </button>
                  </div>
                  <div className={`mt-4 p-3 text-stone-900 dark:text-stone-100 ${festivalStyles.dishSurface}`}>
                    <p className="text-xs font-bold">3D Elevated Dish Card Surface</p>
                    <p className="text-[11px] text-stone-500">Hover to preview 3D tilt, rim depth, and pressed button physics.</p>
                  </div>
                </div>
              </div>
            </div>}

          {
    /* 9. STORIES & MUSIC LIBRARY UPLOAD */
  }
          {tab === "stories-music" && <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Music Library (Downloads Upload) &amp; Stories</h1>

              {
    /* Admin Upload Audio File */
  }
              <form
    onSubmit={async (e) => {
      e.preventDefault();
      if (musicReading) {
        notify("Audio file is still loading, please wait a second...");
        return;
      }
      if (!musicTitle.trim()) {
        notify("Please enter a song title");
        return;
      }
      if (!musicDataUrl.trim()) {
        notify("Please select an audio file (.mp3 / .wav) from your device first");
        audioFileRef.current?.click();
        return;
      }
      setMusicUploading(true);
      try {
        await apiRequest("/api/admin/music", {
          method: "POST",
          body: JSON.stringify({
            title: musicTitle.trim(),
            artist: musicArtist.trim() || "Admin Upload",
            category: musicCategory,
            audioDataUrl: musicDataUrl,
            durationSec: 60
          })
        });
        setMusicTitle("");
        setMusicArtist("");
        setMusicDataUrl("");
        setMusicFileName("");
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify("Track added to Story Music Library!");
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to save song");
      } finally {
        setMusicUploading(false);
      }
    }}
    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <p className="text-xs font-bold uppercase text-stone-600 dark:text-stone-300">Upload Song from Computer / Downloads Folder (.mp3 / .wav, max 10 MB)</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
    type="text"
    required
    value={musicTitle}
    onChange={(e) => setMusicTitle(e.target.value)}
    placeholder="Song Title (e.g. Kesariya)"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                  <input
    type="text"
    value={musicArtist}
    onChange={(e) => setMusicArtist(e.target.value)}
    placeholder="Artist Name"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                  <select
    value={musicCategory}
    onChange={(e) => setMusicCategory(e.target.value)}
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  >
                    <option value="Bollywood">Bollywood</option>
                    <option value="Hollywood">Hollywood</option>
                    <option value="Tapri Lo-Fi">Tapri Lo-Fi</option>
                    <option value="Admin Upload">Admin Upload</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
    ref={audioFileRef}
    type="file"
    accept="audio/*"
    onChange={handleAudioUploadRead}
    className="hidden"
  />
                  <button
    type="button"
    disabled={musicReading || musicUploading}
    onClick={() => audioFileRef.current?.click()}
    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${musicDataUrl ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "border-stone-300 dark:border-stone-700"}`}
  >
                    <Upload className="h-3.5 w-3.5" />
                    {musicReading
                      ? "Reading Audio..."
                      : musicDataUrl
                        ? `Audio Ready${musicFileName ? `: ${musicFileName}` : ""}`
                        : "Select Audio File from Downloads"}
                  </button>
                  {musicDataUrl && <button
    type="button"
    onClick={() => {
      setMusicDataUrl("");
      setMusicFileName("");
    }}
    className="rounded-xl border border-stone-200 px-2.5 py-2 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
  >
                      Clear File
                    </button>}
                  <button
    type="submit"
    disabled={musicReading || musicUploading}
    className="ml-auto rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
  >
                    {musicUploading ? "Uploading..." : "Save Song to Library"}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-700 dark:text-stone-200">
                    Uploaded Songs Shown in Story Creator ({data.musicLibrary.length})
                  </p>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400">
                    All tracks sync live to users' Add Story Music picker
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.musicLibrary.map((track) => {
    const playing = playingTrackId === track.id;
    return <div key={track.id} className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-xs text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100">
                        <div className="min-w-0 pr-2">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                              {track.category}
                            </span>
                            {track.uploadedBy && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Admin
                              </span>}
                            {track.isTrending && <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                Trending
                              </span>}
                          </div>
                          <p className="mt-1 truncate font-bold">{track.title}</p>
                          <p className="truncate text-stone-500 dark:text-stone-400">{track.artist}</p>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          <button
        type="button"
        title="Toggle Trending"
        onClick={async () => {
          try {
            await apiRequest(`/api/admin/music/${track.id}`, {
              method: "PATCH",
              body: JSON.stringify({ isTrending: !track.isTrending })
            });
            await Promise.all([loadOverview(), reloadBootstrap(true)]);
            notify(track.isTrending ? "Removed from Trending" : "Marked as Trending!");
          } catch (err) {
            notify(err instanceof Error ? err.message : "Unable to update track");
          }
        }}
        className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${track.isTrending ? "border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300" : "border-stone-200 text-stone-500 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"}`}
      >
                            {track.isTrending ? "Hot" : "Pin"}
                          </button>
                          <button
        type="button"
        onClick={() => {
          if (playing) {
            stopMusicPreview();
            setPlayingTrackId(null);
          } else {
            setPlayingTrackId(track.id);
            playMusicPreview({
              audioDataUrl: track.audioDataUrl,
              synthNotes: track.synthNotes,
              durationSec: 10
            });
          }
        }}
        className="rounded-lg bg-stone-900 p-2 text-amber-400"
      >
                            {playing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button
        type="button"
        onClick={async () => {
          try {
            await apiRequest(`/api/admin/music/${track.id}`, { method: "DELETE" });
            await Promise.all([loadOverview(), reloadBootstrap(true)]);
            notify("Track deleted");
          } catch (err) {
            notify(err instanceof Error ? err.message : "Unable to delete track");
          }
        }}
        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
      >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>;
  })}
                </div>
              </div>

              {
    /* Publish Official Story */
  }
              <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/stories", {
        method: "POST",
        body: JSON.stringify({
          title: storyTitle,
          caption: storyCaption,
          visualTheme: storyTheme,
          musicTrackId: data.musicLibrary[0]?.id || "",
          musicTitle: data.musicLibrary[0]?.title || "Tapri Lo-Fi",
          musicArtist: data.musicLibrary[0]?.artist || "ITN Studio",
          audioDataUrl: data.musicLibrary[0]?.audioDataUrl || ""
        })
      });
      setStoryTitle("");
      setStoryCaption("");
      await Promise.all([loadOverview(), reloadBootstrap(true)]);
      notify("Published Tapri Story!");
    }}
    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <p className="text-xs font-bold uppercase text-stone-600 dark:text-stone-300">Quick Publish Story</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
    type="text"
    required
    value={storyTitle}
    onChange={(e) => setStoryTitle(e.target.value)}
    placeholder="Story Title"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                  <select
    value={storyTheme}
    onChange={(e) => setStoryTheme(e.target.value)}
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  >
                    <option value="kulhad">Kulhad Visual</option>
                    <option value="bunmaska">Bun Maska Visual</option>
                    <option value="night">Flask Night Visual</option>
                    <option value="charcha">Charcha Combo</option>
                  </select>
                </div>
                <input
    type="text"
    required
    value={storyCaption}
    onChange={(e) => setStoryCaption(e.target.value)}
    placeholder="Story Caption"
    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                <button type="submit" className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-stone-950">
                  Publish Story
                </button>
              </form>

              {/* Admin Stories Manager (Creators, 24h Expiry Archive, Edit & Delete) */}
              <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    All Tapri Stories &amp; Creators ({(data.stories || []).length} in Database)
                  </h2>
                  <p className="text-xs text-stone-500">
                    Stories older than 24 hours hide automatically from the public page while remaining preserved here in the database.
                  </p>
                </div>

                {editingStoryAdmin && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiRequest(`/api/stories/${editingStoryAdmin.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({
                          title: editingStoryAdmin.title,
                          caption: editingStoryAdmin.caption,
                          overlayText: editingStoryAdmin.overlayText,
                          visualTheme: editingStoryAdmin.visualTheme
                        })
                      });
                      setEditingStoryAdmin(null);
                      await Promise.all([loadOverview(), reloadBootstrap(true)]);
                      notify("Story updated");
                    }}
                    className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30"
                  >
                    <p className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      Editing Story by {editingStoryAdmin.authorName} ({editingStoryAdmin.authorHandle})
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={editingStoryAdmin.title}
                        onChange={(e) => setEditingStoryAdmin({ ...editingStoryAdmin, title: e.target.value })}
                        placeholder="Story Title"
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                      />
                      <input
                        type="text"
                        value={editingStoryAdmin.overlayText || ""}
                        onChange={(e) => setEditingStoryAdmin({ ...editingStoryAdmin, overlayText: e.target.value })}
                        placeholder="Overlay Text"
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                      />
                    </div>
                    <input
                      type="text"
                      value={editingStoryAdmin.caption || ""}
                      onChange={(e) => setEditingStoryAdmin({ ...editingStoryAdmin, caption: e.target.value })}
                      placeholder="Caption"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                    />
                    <div className="flex gap-2">
                      <button type="submit" className="rounded-xl bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white">
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingStoryAdmin(null)}
                        className="rounded-xl border border-stone-300 bg-white px-4 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(data.stories || []).map((st) => {
                    const ageMs = Date.now() - new Date(st.createdAt).getTime();
                    const isExpired24h = ageMs > 24 * 60 * 60 * 1000;
                    const isHidden = Boolean(st.deletedFromFeed);
                    return (
                      <div
                        key={st.id}
                        className="flex flex-col justify-between rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold text-amber-800 dark:text-amber-400">
                              {st.authorName} · {st.authorHandle}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                isHidden
                                  ? "bg-red-100 text-red-700"
                                  : isExpired24h
                                  ? "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {isHidden ? "Hidden" : isExpired24h ? ">24h Expired (DB)" : "Live (<24h)"}
                            </span>
                          </div>
                          {st.imageUrl && (
                            <img
                              src={st.imageUrl}
                              alt={st.title}
                              className="mt-2 h-24 w-full rounded-lg object-cover"
                            />
                          )}
                          <h3 className="mt-2 font-bold">{st.title}</h3>
                          <p className="mt-0.5 text-stone-600 dark:text-stone-400">{st.caption}</p>
                          <p className="mt-1 font-mono text-[10px] text-stone-400">
                            {new Date(st.createdAt).toLocaleString()} · {st.likes?.length || 0} Likes
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                          <button
                            type="button"
                            onClick={() => setEditingStoryAdmin(st)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/stories/${st.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ deletedFromFeed: !st.deletedFromFeed })
                              });
                              await Promise.all([loadOverview(), reloadBootstrap(true)]);
                              notify(st.deletedFromFeed ? "Restored to feed" : "Hidden from public feed");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
                          >
                            <EyeOff className="h-3 w-3" />
                            {st.deletedFromFeed ? "Restore" : "Hide"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/stories/${st.id}?permanent=true`, { method: "DELETE" });
                              await Promise.all([loadOverview(), reloadBootstrap(true)]);
                              notify("Story permanently deleted");
                            }}
                            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>}

          {
    /* 10. INVENTORY & SUPPLIERS */
  }
          {tab === "inventory" && <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Raw Ingredients &amp; Suppliers</h1>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.ingredients.map((ing) => <div key={ing.id} className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold">{ing.name}</span>
                      <span className={ing.stockQty <= ing.reorderLevel ? "font-bold text-red-600" : "text-emerald-700"}>
                        {ing.stockQty} {ing.unit}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">
                      Reorder threshold: {ing.reorderLevel} {ing.unit} · ₹{ing.costPerUnit}/{ing.unit}
                    </p>
                    <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/ingredients/${ing.id}`, {
        method: "PATCH",
        body: JSON.stringify({ addQty: 10 })
      });
      await loadOverview();
      notify(`Restocked +10 ${ing.unit} of ${ing.name}`);
    }}
    className="mt-3 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
  >
                      +10 {ing.unit} Restock
                    </button>
                  </div>)}
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="font-display text-lg font-bold">Approved Suppliers</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {data.suppliers.map((s) => <div key={s.id} className="rounded-xl border border-stone-200 p-3 text-xs dark:border-stone-800">
                      <p className="font-bold">{s.name}</p>
                      <p className="text-stone-500">{s.category} · {s.phone}</p>
                    </div>)}
                </div>
                <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/admin/suppliers", {
        method: "POST",
        body: JSON.stringify({ name: newSupplierName, phone: newSupplierPhone, category: newSupplierCat })
      });
      setNewSupplierName("");
      setNewSupplierPhone("");
      await loadOverview();
    }}
    className="mt-4 flex flex-wrap gap-2"
  >
                  <input
    type="text"
    required
    value={newSupplierName}
    onChange={(e) => setNewSupplierName(e.target.value)}
    placeholder="Supplier Name"
    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="tel"
    required
    value={newSupplierPhone}
    onChange={(e) => setNewSupplierPhone(e.target.value)}
    placeholder="Phone"
    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <input
    type="text"
    value={newSupplierCat}
    onChange={(e) => setNewSupplierCat(e.target.value)}
    placeholder="Category"
    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  <button type="submit" className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white">
                    Add Supplier
                  </button>
                </form>
              </div>
            </div>}

          {
    /* 11. FINANCE & EXPENSES */
  }
          {tab === "finance" && <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-2xl font-bold">Expenses &amp; P&amp;L Ledger</h1>
                <button
    type="button"
    onClick={() => downloadCsv(
      "itn-expenses.csv",
      ["Date", "Title", "Category", "Amount", "Recorded By"],
      data.expenses.map((ex) => [ex.date, ex.title, ex.category, ex.amount, ex.recordedBy])
    )}
    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white"
  >
                  <Download className="h-3.5 w-3.5" />
                  Export Expenses CSV
                </button>
              </div>

              <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/admin/expenses", {
        method: "POST",
        body: JSON.stringify({ title: newExpTitle, amount: Number(newExpAmount), category: newExpCat })
      });
      setNewExpTitle("");
      setNewExpAmount("");
      await loadOverview();
      notify("Expense recorded");
    }}
    className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-4 dark:border-stone-800 dark:bg-stone-900"
  >
                <input
    type="text"
    required
    value={newExpTitle}
    onChange={(e) => setNewExpTitle(e.target.value)}
    placeholder="Expense Title"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <input
    type="number"
    required
    value={newExpAmount}
    onChange={(e) => setNewExpAmount(e.target.value)}
    placeholder="Amount ₹"
    className="rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <input
    type="text"
    value={newExpCat}
    onChange={(e) => setNewExpCat(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white">
                  Record Expense
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {data.expenses.map((ex) => <tr key={ex.id}>
                        <td className="px-4 py-3 font-mono">{ex.date}</td>
                        <td className="px-4 py-3 font-semibold">{ex.title}</td>
                        <td className="px-4 py-3">{ex.category}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">₹{ex.amount}</td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>}

          {
    /* 12. USERS, STAFF ROLES, MODERATION & REAL-TIME WALLET CREDIT/DEBIT */
  }
          {tab === "crm-staff" && <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">Users, Wallet (+/-), COD Guard &amp; Account Moderation</h1>
                <p className="text-xs text-stone-500">
                  Add or subtract wallet coins (negative balances settle on next checkout), unblock COD locks, or block/restrict accounts live.
                </p>
              </div>
              {data.first20Promo && (
                <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#121216] p-5 text-[#F5F0E6]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold tracking-wider text-[#F0CA65] uppercase">
                        First 20 Launch Offer ({data.first20Promo.couponCode || "FIRST20"})
                      </p>
                      <h2 className="mt-0.5 text-lg font-bold">
                        {data.first20Promo.claimedCount} / {data.first20Promo.maxUsers} Slots Allotted
                        {data.first20Promo.isOpen ? " · Active" : " · Completed (Reverted to +10 Coins)"}
                      </h2>
                      <p className="text-xs text-[#C2B89F]">
                        Free Delivery on ₹{data.first20Promo.minOrderSubtotal || 99}+ orders · 1 coupon per email &amp; 1 per mobile · Customer #21+ automatically gets normal rules (+10 Coins).
                      </p>
                    </div>
                    <span className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${data.first20Promo.isOpen ? "bg-[#D4AF37]/20 text-[#F0CA65] ring-1 ring-[#D4AF37]/40" : "bg-stone-800 text-stone-300"}`}>
                      {data.first20Promo.remainingSlots} left
                    </span>
                  </div>
                  {Array.isArray(data.first20Promo.claims) && data.first20Promo.claims.length > 0 && (
                    <div className="mt-4 overflow-x-auto rounded-xl border border-[#D4AF37]/20">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#18181D] text-[#C2B89F]">
                          <tr>
                            <th className="px-3 py-2">Slot</th>
                            <th className="px-3 py-2">Customer</th>
                            <th className="px-3 py-2">Email &amp; Mobile</th>
                            <th className="px-3 py-2">Coupon</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D4AF37]/10">
                          {data.first20Promo.claims.map((cl) => (
                            <tr key={cl.userId || cl.slotNumber}>
                              <td className="px-3 py-2 font-mono font-bold text-[#F0CA65]">#{cl.slotNumber}</td>
                              <td className="px-3 py-2 font-semibold">{cl.fullName || "—"}</td>
                              <td className="px-3 py-2 font-mono text-[#C2B89F]">{cl.contactEmail || cl.email} · {cl.phone}</td>
                              <td className="px-3 py-2 font-mono font-bold">{cl.couponCode}</td>
                              <td className="px-3 py-2">
                                <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${cl.redeemedAt ? "bg-emerald-950 text-emerald-300" : "bg-[#D4AF37]/20 text-[#F0CA65]"}`}>
                                  {cl.redeemedAt ? "Used" : "Allotted"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
              <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    <tr>
                      <th className="px-4 py-3">User &amp; Trust Signals</th>
                      <th className="px-4 py-3">Wallet Coins</th>
                      <th className="px-4 py-3">Add / Subtract Wallet Coins</th>
                      <th className="px-4 py-3">Moderation &amp; COD</th>
                      <th className="px-4 py-3">DB Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {data.users.map((u) => {
    const draft = walletDraft[u.id] || { amount: "25", reason: "Admin Tapri Adjustment" };
    const parsedAmt = Math.max(1, Math.abs(Number(draft.amount) || 0));
    return <tr key={u.id} className={u.isBlocked ? "bg-red-50/40 dark:bg-red-950/15" : ""}>
                          <td className="px-4 py-3">
                            <p className="font-bold">{u.fullName}</p>
                            <p className="font-mono text-[10px] text-stone-500">{u.email} · {u.phone}</p>
                            <div className="mt-1 flex flex-wrap gap-1 font-mono text-[10px]">
                              <span className={u.emailVerified !== false ? "text-emerald-700 font-semibold" : "text-amber-700"}>
                                {u.emailVerified !== false ? "Email Verified" : "Email Pending"}
                              </span>
                              {u.isFirst20Member && (
                                <span className="font-bold text-[#D4AF37]">
                                  · {u.assignedCouponCode || "FIRST20"} #{u.registrationSlotNumber || "?"} ({u.first20CouponUsed ? "Used" : "Active"})
                                </span>
                              )}
                              {u.codBlocked && <span className="font-bold text-red-600">· COD Blocked ({u.codCancelCount || 0} cancels)</span>}
                              {(u.penaltyPoints || 0) > 0 && <span className="text-red-700">· Penalty Pts: {u.penaltyPoints}</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono font-bold tabular-nums ${u.walletCoins < 0 ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}
    >
                              <Coins className="h-3.5 w-3.5" />
                              {u.walletCoins}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
      type="number"
      min={1}
      value={draft.amount}
      onChange={(e) => setWalletDraft((p) => ({
        ...p,
        [u.id]: { ...draft, amount: e.target.value }
      }))}
      className="w-16 rounded-lg border border-stone-300 px-2 py-1 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
    />
                              <input
      type="text"
      value={draft.reason}
      onChange={(e) => setWalletDraft((p) => ({
        ...p,
        [u.id]: { ...draft, reason: e.target.value }
      }))}
      placeholder="Reason"
      className="w-32 rounded-lg border border-stone-300 px-2 py-1 text-[11px] dark:border-stone-700 dark:bg-stone-950"
    />
                              <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/users/${u.id}/wallet`, {
          method: "POST",
          body: JSON.stringify({
            deltaCoins: parsedAmt,
            reason: draft.reason || "Admin Credit"
          })
        });
        await loadOverview();
        notify(`Added +${parsedAmt} coins to ${u.email}`);
      }}
      className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-700 px-2 py-1 font-semibold text-white hover:bg-emerald-800"
    >
                                <Plus className="h-3 w-3" />
                                Add
                              </button>
                              <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/users/${u.id}/wallet`, {
          method: "POST",
          body: JSON.stringify({
            deltaCoins: -parsedAmt,
            reason: draft.reason || "Admin Debit"
          })
        });
        await loadOverview();
        notify(`Deducted -${parsedAmt} coins from ${u.email}`);
      }}
      className="inline-flex items-center gap-0.5 rounded-lg bg-red-600 px-2 py-1 font-semibold text-white hover:bg-red-700"
    >
                                <Minus className="h-3 w-3" />
                                Subtract
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/users/${u.id}/moderation`, {
          method: "PATCH",
          body: JSON.stringify({ isBlocked: !u.isBlocked })
        });
        await loadOverview();
        notify(`${u.email} ${u.isBlocked ? "unblocked" : "blocked"}`);
      }}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${u.isBlocked ? "bg-red-600 text-white" : "border border-stone-300 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"}`}
    >
                                <Ban className="h-3 w-3" />
                                {u.isBlocked ? "Unblock" : "Block"}
                              </button>
                              <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/users/${u.id}/moderation`, {
          method: "PATCH",
          body: JSON.stringify({ isRestricted: !u.isRestricted })
        });
        await loadOverview();
        notify(`${u.email} posting ${u.isRestricted ? "restored" : "restricted"}`);
      }}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${u.isRestricted ? "bg-amber-600 text-white" : "border border-stone-300 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"}`}
    >
                                <EyeOff className="h-3 w-3" />
                                {u.isRestricted ? "Unrestrict" : "Restrict"}
                              </button>
                              {u.codBlocked && <button
      type="button"
      onClick={async () => {
        await apiRequest(`/api/admin/users/${u.id}/moderation`, {
          method: "PATCH",
          body: JSON.stringify({ codBlocked: false })
        });
        await loadOverview();
        notify(`COD re-enabled for ${u.email}`);
      }}
      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white"
    >
                                  <Unlock className="h-3 w-3" />
                                  Unblock COD
                                </button>}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <select
      value={u.role}
      onChange={async (e) => {
        await apiRequest(`/api/admin/users/${u.id}/role`, {
          method: "PATCH",
          body: JSON.stringify({ role: e.target.value })
        });
        await loadOverview();
        notify(`Updated ${u.email} role`);
      }}
      className="rounded-lg border border-stone-300 px-2 py-1 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
    >
                              {["customer", "support_agent", "chef", "delivery_staff", "kitchen_manager", "manager", "accountant", "admin"].map(
      (r) => <option key={r} value={r}>{r}</option>
    )}
                            </select>
                          </td>
                        </tr>;
  })}
                  </tbody>
                </table>
              </div>
            </div>}

          {
    /* 13. SUPPORT AGENTS HIRE, TICKET TRANSFER & IN-CHAT COUPONS (No Auto-Coupon on Close + Locked When Closed) */
  }
          {tab === "support" && <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Support Agents &amp; Ticket Transfer Desk</h1>

              {
    /* Hire Support Agent Form */
  }
              <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/admin/agents", {
        method: "POST",
        body: JSON.stringify({
          fullName: agentName,
          username: agentUsername,
          phone: agentPhone,
          password: agentPassword
        })
      });
      setAgentName("");
      setAgentUsername("");
      setAgentPhone("");
      await loadOverview();
      notify(`Hired Support Agent (${agentUsername}@chuskify.live)`);
    }}
    className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-5 dark:border-stone-800 dark:bg-stone-900"
  >
                <div className="sm:col-span-5 flex items-center gap-2 text-xs font-bold uppercase text-stone-500">
                  <UserPlus className="h-4 w-4 text-amber-700" />
                  Hire / Create Support Agent ID (@chuskify.live)
                </div>
                <input
    type="text"
    required
    value={agentName}
    onChange={(e) => setAgentName(e.target.value)}
    placeholder="Agent Full Name"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <input
    type="text"
    required
    value={agentUsername}
    onChange={(e) => setAgentUsername(e.target.value)}
    placeholder="Username (e.g. aarti.agent)"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <input
    type="tel"
    required
    value={agentPhone}
    onChange={(e) => setAgentPhone(e.target.value)}
    placeholder="10-Digit Phone"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <input
    type="text"
    required
    value={agentPassword}
    onChange={(e) => setAgentPassword(e.target.value)}
    placeholder="Login Password"
    className="rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                <button type="submit" className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800">
                  Create Agent ID
                </button>
              </form>

              <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-5 md:grid-cols-12 dark:border-stone-800 dark:bg-stone-900">
                <div className="space-y-2 md:col-span-4">
                  <h2 className="text-xs font-bold uppercase text-stone-500">Tickets ({data.supportTickets.length})</h2>
                  {data.supportTickets.map((t) => <button
    key={t.id}
    type="button"
    onClick={() => setSelectedTicketId(t.id)}
    className={`w-full rounded-xl border p-3 text-left text-xs ${selectedTicket?.id === t.id ? "border-amber-700 bg-amber-50 dark:bg-amber-950/30" : "border-stone-200 dark:border-stone-800"}`}
  >
                      <div className="flex justify-between font-mono font-bold">
                        <span>{t.ticketNumber}</span>
                        <span className={t.status === "Resolved" ? "text-stone-500" : "text-emerald-700"}>
                          {t.status}
                        </span>
                      </div>
                      <p className="mt-0.5 font-semibold">{t.subject}</p>
                      <p className="text-[11px] text-stone-500">
                        {t.customerName} · {t.assignedAgentName ? `Agent: ${t.assignedAgentName}` : "Unassigned"}
                      </p>
                    </button>)}
                </div>

                {selectedTicket && <div className="flex flex-col justify-between border-t pt-4 md:col-span-8 md:border-t-0 md:border-l md:pt-0 md:pl-4 dark:border-stone-800">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3 dark:border-stone-800">
                        <div>
                          <span className="font-mono text-sm font-bold">{selectedTicket.ticketNumber}</span>
                          <span className="ml-2 text-xs text-stone-500">
                            {selectedTicket.customerName} ({selectedTicket.customerPhone})
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
    value={selectedTicket.assignedAgentId || ""}
    onChange={async (e) => {
      if (!e.target.value) return;
      await apiRequest(`/api/support/tickets/${selectedTicket.id}/assign`, {
        method: "POST",
        body: JSON.stringify({ agentId: e.target.value })
      });
      await loadOverview();
      notify("Ticket transferred to agent");
    }}
    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            <option value="">Transfer to Agent...</option>
                            {supportAgents.map((ag) => <option key={ag.id} value={ag.id}>
                                {ag.fullName} ({ag.email})
                              </option>)}
                          </select>

                          {selectedTicket.status === "Open" && <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/support/tickets/${selectedTicket.id}/resolve`, {
        method: "POST",
        body: JSON.stringify({})
      });
      await loadOverview();
      notify("Ticket closed (no auto-coupon issued)");
    }}
    className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
  >
                              Close Ticket
                            </button>}
                        </div>
                      </div>

                      <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-xs">
                        {selectedTicket.messages.map((m) => <div
    key={m.id}
    className={`rounded-xl p-3 ${m.sender === "customer" ? "bg-stone-100 dark:bg-stone-800" : "bg-amber-50 dark:bg-amber-950/30"}`}
  >
                            <p className="font-mono text-[10px] text-stone-500">{m.senderName}</p>
                            <p className="mt-0.5">{m.text}</p>
                            {m.couponCode && <span className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                                <Tag className="h-3 w-3" />
                                Shared Coupon: {m.couponCode}
                              </span>}
                          </div>)}
                      </div>
                    </div>

                    {ticketIsClosed ? <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-stone-100 py-2.5 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                        <Lock className="h-3.5 w-3.5" />
                        Ticket is closed — further messages disabled.
                      </div> : <div className="mt-4 space-y-2.5">
                        <div>
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            Pre-Defined Support Reply Templates (1-Click Fill)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              {
                                label: "Order Preparing Fresh",
                                text: "Namaste! Our tapri kitchen is preparing your order fresh right now — dispatching in 8-12 mins."
                              },
                              {
                                label: "UTR Payment Verified",
                                text: "Your UPI UTR payment has been verified! Your order is confirmed and moving to preparation."
                              },
                              {
                                label: "Rider Out for Delivery",
                                text: "Good news! Your delivery partner has picked up the order and is on the way to your location."
                              },
                              {
                                label: "UTR Mismatch / Re-Pay",
                                text: "We could not match that UTR on our statement. Please submit the correct 12-digit UTR or switch to COD from your Orders sidebar."
                              },
                              {
                                label: "Coins / Refund Credited",
                                text: "Your Tapri Wallet Coins / refund have been credited back to your account. You can check them in your Wallet anytime."
                              },
                              {
                                label: "Apology + Coupon",
                                text: "We sincerely apologize for the delay tonight. Please enjoy this special Chuskify coupon on your next order!"
                              }
                            ].map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() => setAdminReply(tpl.text)}
                                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                              >
                                {tpl.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <select
    value={replyCouponCode}
    onChange={(e) => setReplyCouponCode(e.target.value)}
    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            <option value="">Attach Coupon in Chat (Optional)...</option>
                            {data.coupons.map((c) => <option key={c.id} value={c.code}>
                                {c.code} — {c.title}
                              </option>)}
                          </select>
                        </div>

                        <div className="flex gap-2">
                          <input
    type="text"
    value={adminReply}
    onChange={(e) => setAdminReply(e.target.value)}
    placeholder="Write agent resolution message..."
    className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <button
    type="button"
    onClick={async () => {
      if (!adminReply.trim() && !replyCouponCode) return;
      await apiRequest(`/api/support/tickets/${selectedTicket.id}/messages`, {
        method: "POST",
        body: JSON.stringify({
          text: adminReply.trim() || `Here is a special coupon for you: ${replyCouponCode}`,
          couponCode: replyCouponCode || void 0,
          asAdmin: true
        })
      });
      setAdminReply("");
      setReplyCouponCode("");
      await loadOverview();
    }}
    className="inline-flex items-center gap-1 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white"
  >
                            <Send className="h-3.5 w-3.5" />
                            Send
                          </button>
                        </div>
                      </div>}
                  </div>}
              </div>
            </div>}

          {
    /* 13B. CHARCHA HUB MODERATION & LIVE ACTIVITY TRACKER */
  }
          {tab === "charcha-mod" && <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">Charcha Hub Moderation &amp; Live Activity Tracker</h1>
                <p className="text-xs text-stone-500">
                  Track every user action across Store, Wallet, Auth, and Charcha Hub; create or moderate posts, projects, and challenges.
                </p>
              </div>

              {
    /* A. Live User & Charcha Activity Tracker */
  }
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">User &amp; Charcha Activity Tracker</h2>
                    <p className="text-xs text-stone-500">Real-time chronological audit trail across all user accounts</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
    value={activityAreaFilter}
    onChange={(e) => setActivityAreaFilter(e.target.value)}
    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                      <option value="all">All Areas</option>
                      <option value="charcha">Charcha Hub</option>
                      <option value="store">Store &amp; Orders</option>
                      <option value="wallet">Wallet &amp; Coins</option>
                      <option value="auth">Auth &amp; WhatsApp</option>
                      <option value="admin">Admin Actions</option>
                    </select>
                    <input
    type="search"
    value={activitySearch}
    onChange={(e) => setActivitySearch(e.target.value)}
    placeholder="Filter by @handle or action..."
    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                  </div>
                </div>

                <div className="mt-4 max-h-80 overflow-y-auto rounded-xl border border-stone-200 dark:border-stone-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      <tr>
                        <th className="px-3 py-2">Time</th>
                        <th className="px-3 py-2">User</th>
                        <th className="px-3 py-2">Area</th>
                        <th className="px-3 py-2">Action</th>
                        <th className="px-3 py-2">Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {(data.activities || []).filter((a) => activityAreaFilter === "all" || a.area === activityAreaFilter).filter(
    (a) => !activitySearch.trim() || a.actorHandle.toLowerCase().includes(activitySearch.toLowerCase()) || a.action.toLowerCase().includes(activitySearch.toLowerCase()) || a.summary.toLowerCase().includes(activitySearch.toLowerCase())
  ).slice(0, 80).map((act) => <tr key={act.id}>
                            <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] tabular-nums text-stone-500">
                              {new Date(act.at).toLocaleString()}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] font-semibold">{act.actorHandle}</td>
                            <td className="px-3 py-2 font-mono text-[10px] uppercase text-amber-700">{act.area}</td>
                            <td className="px-3 py-2 font-mono text-[11px] font-bold">{act.action}</td>
                            <td className="px-3 py-2 text-stone-600 dark:text-stone-300">{act.summary}</td>
                          </tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              {
    /* B. Open Community Posts Moderation */
  }
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="font-display text-lg font-bold">Open Community Posts ({data.posts?.length || 0})</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {(data.posts || []).map((post) => <div
    key={post.id}
    className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${post.isPaused ? "border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20" : "border-stone-200 dark:border-stone-800"}`}
  >
                      <div>
                        <div className="flex items-center justify-between font-mono text-[10px] text-stone-500">
                          <span>{post.authorHandle} · {post.category}</span>
                          <span className={post.isPaused ? "font-bold text-amber-700" : "font-bold text-emerald-700"}>
                            {post.isPaused ? "PAUSED" : "LIVE"}
                          </span>
                        </div>
                        <p className="mt-1 font-bold">{post.title}</p>
                        <p className="mt-1 line-clamp-2 text-stone-600 dark:text-stone-400">{post.body}</p>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/posts/${post.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPaused: !post.isPaused })
      });
      await loadOverview();
      notify(post.isPaused ? "Post resumed" : "Post paused");
    }}
    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold dark:border-stone-700"
  >
                          <Pause className="h-3 w-3" />
                          {post.isPaused ? "Resume" : "Pause"}
                        </button>
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/posts/${post.id}`, { method: "DELETE" });
      await loadOverview();
      notify("Post deleted");
    }}
    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
  >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>)}
                </div>
              </div>

              {
    /* C. Projects & Open Loops CRUD */
  }
              <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="font-display text-lg font-bold">Projects &amp; Open Loops CRUD ({data.projects?.length || 0})</h2>
                <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/charcha/projects", {
        method: "POST",
        body: JSON.stringify({
          title: newProjTitle,
          summary: newProjSummary,
          category: newProjCategory,
          neededSkills: newProjSkills.split(",").map((s) => s.trim()).filter(Boolean),
          isOpenLoop: true
        })
      });
      setNewProjTitle("");
      setNewProjSummary("");
      await loadOverview();
      notify("Admin Open Loop Project published");
    }}
    className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2 dark:border-stone-800 dark:bg-stone-950"
  >
                  <input
    type="text"
    required
    value={newProjTitle}
    onChange={(e) => setNewProjTitle(e.target.value)}
    placeholder="New Project / Open Loop Title"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    value={newProjCategory}
    onChange={(e) => setNewProjCategory(e.target.value)}
    placeholder="Category"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    required
    value={newProjSummary}
    onChange={(e) => setNewProjSummary(e.target.value)}
    placeholder="Project summary & goal..."
    className="sm:col-span-2 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    value={newProjSkills}
    onChange={(e) => setNewProjSkills(e.target.value)}
    placeholder="Needed skills (comma-separated)"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <button type="submit" className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800">
                    + Launch Project / Open Loop
                  </button>
                </form>

                <div className="grid gap-3 sm:grid-cols-2">
                  {(data.projects || []).map((proj) => <div key={proj.id} className="rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{proj.title}</span>
                        <select
    value={proj.status}
    onChange={async (e) => {
      await apiRequest(`/api/admin/charcha/projects/${proj.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: e.target.value })
      });
      await loadOverview();
      notify(`Project moved to ${e.target.value}`);
    }}
    className="rounded-lg border border-stone-300 px-2 py-1 text-[11px] dark:border-stone-700 dark:bg-stone-950"
  >
                          <option value="Open Loop">Open Loop</option>
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <p className="mt-1 text-stone-500">{proj.summary}</p>
                      <p className="mt-1 font-mono text-[10px] text-stone-400">
                        Owner: {proj.ownerHandle} · {proj.steps?.length || 0} steps · {proj.members.length} members
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/projects/${proj.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isFeatured: !proj.isFeatured })
      });
      await loadOverview();
      notify(proj.isFeatured ? "Unfeatured project" : "Featured project");
    }}
    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${proj.isFeatured ? "bg-amber-600 text-white" : "border border-stone-300 dark:border-stone-700"}`}
  >
                          <Sparkles className="h-3 w-3" />
                          {proj.isFeatured ? "Featured" : "Feature"}
                        </button>
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/projects/${proj.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPaused: !proj.isPaused })
      });
      await loadOverview();
      notify(proj.isPaused ? "Project resumed" : "Project paused");
    }}
    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold dark:border-stone-700"
  >
                          <Pause className="h-3 w-3" />
                          {proj.isPaused ? "Resume" : "Pause"}
                        </button>
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/projects/${proj.id}`, { method: "DELETE" });
      await loadOverview();
      notify("Project deleted");
    }}
    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
  >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>)}
                </div>
              </div>

              {
    /* D. Innovation Challenges CRUD & Terminate */
  }
              <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="font-display text-lg font-bold">Innovation Challenges CRUD &amp; Terminate ({data.challenges?.length || 0})</h2>
                <form
    onSubmit={async (e) => {
      e.preventDefault();
      await apiRequest("/api/charcha/challenges", {
        method: "POST",
        body: JSON.stringify({
          title: newChgTitle,
          sponsor: newChgSponsor,
          reward: newChgReward,
          deadline: newChgDeadline,
          description: newChgDesc
        })
      });
      setNewChgTitle("");
      setNewChgDesc("");
      await loadOverview();
      notify("Challenge published");
    }}
    className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2 dark:border-stone-800 dark:bg-stone-950"
  >
                  <input
    type="text"
    required
    value={newChgTitle}
    onChange={(e) => setNewChgTitle(e.target.value)}
    placeholder="Challenge Title"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    value={newChgSponsor}
    onChange={(e) => setNewChgSponsor(e.target.value)}
    placeholder="Sponsor"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    value={newChgReward}
    onChange={(e) => setNewChgReward(e.target.value)}
    placeholder="Reward"
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="date"
    value={newChgDeadline}
    onChange={(e) => setNewChgDeadline(e.target.value)}
    className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <input
    type="text"
    required
    value={newChgDesc}
    onChange={(e) => setNewChgDesc(e.target.value)}
    placeholder="Challenge rules & problem statement..."
    className="sm:col-span-2 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  <button type="submit" className="sm:col-span-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800">
                    + Publish Innovation Challenge
                  </button>
                </form>

                <div className="grid gap-3 sm:grid-cols-2">
                  {(data.challenges || []).map((ch) => <div key={ch.id} className="rounded-xl border border-stone-200 p-4 text-xs dark:border-stone-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{ch.title}</span>
                        <span
    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${ch.status === "Terminated" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}
  >
                          {ch.status || "Active"}
                        </span>
                      </div>
                      <p className="mt-1 text-stone-500">{ch.description}</p>
                      <p className="mt-1 font-mono text-[10px] text-amber-800 dark:text-amber-300">
                        Reward: {ch.reward} · Deadline: {ch.deadline}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
    type="button"
    onClick={async () => {
      const nextStatus = ch.status === "Terminated" ? "Active" : "Terminated";
      await apiRequest(`/api/admin/charcha/challenges/${ch.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      await loadOverview();
      notify(`Challenge ${nextStatus === "Terminated" ? "terminated" : "reactivated"}`);
    }}
    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${ch.status === "Terminated" ? "bg-emerald-700 text-white" : "border border-amber-400 bg-amber-50 text-amber-900"}`}
  >
                          <Ban className="h-3 w-3" />
                          {ch.status === "Terminated" ? "Reactivate" : "Terminate"}
                        </button>
                        <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/charcha/challenges/${ch.id}`, { method: "DELETE" });
      await loadOverview();
      notify("Challenge deleted");
    }}
    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
  >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>)}
                </div>
              </div>
            </div>}

          {
    /* 14. NIGHT OPS & OUTLET SETTINGS */
  }
          {tab === "ipp" && <AdminIppPanel />}
          {tab === "live-map" && <AdminLiveMapPanel />}
          {tab === "traffic-sources" && <AdminTrafficAnalyticsPanel />}
          {tab === "notifications" && <AdminNotificationPanel />}
          {tab === "trust-docs" && <AdminRegistrationsPanel />}
          {tab === "production" && (
            <AdminProductionReadinessPanel
              menuItems={data?.menuItems || []}
              onRefreshMenu={async () => {
                await Promise.all([loadOverview(), reloadBootstrap(true)]);
              }}
            />
          )}
          {tab === "night-ops" && <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Night Operations &amp; Customer Payment QR Controls</h1>
              <div className="grid gap-4 sm:grid-cols-3">
                <button
    type="button"
    onClick={() => patchStoreSettings({ isKitchenOpen: true, isPaused: false, pauseReason: "" })}
    className={`rounded-2xl border p-5 text-left ${data.storeSettings.isKitchenOpen && !data.storeSettings.isPaused ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100" : "border-stone-200 bg-white text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"}`}
  >
                  <Store className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <p className="mt-2 font-bold">Open Live Kitchen</p>
                  <p className="text-xs opacity-75">Immediate delivery active</p>
                </button>
                <button
    type="button"
    onClick={() => patchStoreSettings({ isKitchenOpen: true, isPaused: true, pauseReason: "Rain / Peak Rush" })}
    className={`rounded-2xl border p-5 text-left ${data.storeSettings.isPaused ? "border-amber-600 bg-amber-50 text-amber-950 dark:bg-amber-950/60 dark:text-amber-100" : "border-stone-200 bg-white text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"}`}
  >
                  <Settings className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  <p className="mt-2 font-bold">Pause Rush (Slots Only)</p>
                  <p className="text-xs opacity-75">Require advance slot selection</p>
                </button>
                <button
    type="button"
    onClick={() => patchStoreSettings({ isKitchenOpen: false, isPaused: false })}
    className={`rounded-2xl border p-5 text-left ${!data.storeSettings.isKitchenOpen ? "border-red-600 bg-red-50 text-red-950 dark:bg-red-950/60 dark:text-red-100" : "border-stone-200 bg-white text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"}`}
  >
                  <Moon className="h-5 w-5 text-red-600 dark:text-red-400" />
                  <p className="mt-2 font-bold">Close Shift</p>
                  <p className="text-xs opacity-75">Advance booking only</p>
                </button>
              </div>

              <div className="grid gap-6 rounded-2xl border border-stone-200 bg-white p-5 lg:grid-cols-12 dark:border-stone-800 dark:bg-stone-900">
                <form
    onSubmit={async (e) => {
      e.preventDefault();
      await patchStoreSettings({
        minOrderSubtotal: Number(outletMinSubtotal) || 0,
        upiVpa: outletUpiVpa.trim(),
        upiPayeeName: outletUpiPayee.trim() || "chuskify"
      });
    }}
    className="space-y-4 lg:col-span-8"
  >
                  <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">Customer Checkout UPI QR &amp; Minimum Order</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Minimum Order Subtotal (₹)</label>
                      <input
    type="number"
    min={0}
    value={outletMinSubtotal}
    onChange={(e) => setOutletMinSubtotal(e.target.value)}
    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Merchant Payee Name (Shown on QR)</label>
                      <input
    type="text"
    required
    value={outletUpiPayee}
    onChange={(e) => setOutletUpiPayee(e.target.value)}
    placeholder="chuskify"
    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Customer Payment QR UPI VPA</label>
                    <input
    type="text"
    required
    value={outletUpiVpa}
    onChange={(e) => setOutletUpiVpa(e.target.value)}
    placeholder="yourbusiness@upi"
    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                  </div>
                  <button
    type="submit"
    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
  >
                    <Check className="h-4 w-4" />
                    Save Outlet &amp; Customer Payment QR Settings
                  </button>
                </form>

                <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center lg:col-span-4 dark:border-stone-800 dark:bg-stone-950">
                  <p className="font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Live Customer UPI QR Preview</p>
                  {outletQrPreview ? <img src={outletQrPreview} alt="Customer Checkout UPI QR Preview" className="mt-2 h-36 w-36 rounded-xl border bg-white p-1" /> : <span className="mt-4 text-xs text-stone-400">Enter UPI VPA to preview QR</span>}
                  <p className="mt-2 font-mono text-[11px] font-bold text-stone-900 dark:text-stone-100">{outletUpiPayee || "chuskify"}</p>
                  <p className="font-mono text-[10px] text-stone-500 dark:text-stone-400">{outletUpiVpa}</p>
                </div>
              </div>

              {/* Footer & User Page Social Media Links Management */}
              <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                      <Share2 className="h-5 w-5 text-amber-700" />
                      Social Media Links (User Page &amp; Footer)
                    </h2>
                    <p className="text-xs text-stone-500">
                      Add full URLs, domain links, @handles, or WhatsApp numbers. Icons appear live on the customer page and website footer.
                    </p>
                  </div>
                  <button
    type="button"
    disabled={socialBusy}
    onClick={async () => {
      setSocialBusy(true);
      try {
        await patchStoreSettings({ socialLinks: socialLinksDraft });
      } finally {
        setSocialBusy(false);
      }
    }}
    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
  >
                    <Check className="h-4 w-4" />
                    Save All Social Links
                  </button>
                </div>

                <form
    onSubmit={async (e) => {
      e.preventDefault();
      if (!newSocialUrl.trim()) {
        notify("Please enter a link, @handle, or WhatsApp number");
        return;
      }
      setSocialBusy(true);
      try {
        const res = await apiRequest("/api/admin/social-links", {
          method: "POST",
          body: JSON.stringify({
            platform: newSocialPlatform,
            label: newSocialLabel.trim() || undefined,
            url: newSocialUrl.trim()
          })
        });
        socialLinksDirtyRef.current = false;
        if (Array.isArray(res?.socialLinks)) {
          setSocialLinksDraft(res.socialLinks);
        }
        if (res?.storeSettings) {
          setStoreSettings(res.storeSettings);
        }
        setNewSocialLabel("");
        setNewSocialUrl("");
        await Promise.all([loadOverview(), reloadBootstrap(true)]);
        notify("Social link added and published live!");
      } catch (err) {
        notify(err instanceof Error ? err.message : "Unable to add social link");
      } finally {
        setSocialBusy(false);
      }
    }}
    className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 sm:grid-cols-12 dark:border-stone-800 dark:bg-stone-950"
  >
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold">Platform</label>
                    <select
    value={newSocialPlatform}
    onChange={(e) => setNewSocialPlatform(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  >
                      {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold">Button Label</label>
                    <input
    type="text"
    value={newSocialLabel}
    onChange={(e) => setNewSocialLabel(e.target.value)}
    placeholder="e.g. Instagram"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold">Link / @handle / WhatsApp No.</label>
                    <input
    type="text"
    required
    value={newSocialUrl}
    onChange={(e) => setNewSocialUrl(e.target.value)}
    placeholder={newSocialPlatform === "whatsapp" ? "9826000001 or https://wa.me/..." : "https://instagram.com/chaipecharcha or @handle"}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <button
    type="submit"
    disabled={socialBusy}
    className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-stone-900 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
  >
                      <Plus className="h-3.5 w-3.5" />
                      {socialBusy ? "Adding..." : "Add Link"}
                    </button>
                  </div>
                </form>

                {socialLinksDraft.length > 0 && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/20">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200">Live Icon Preview:</span>
                    {socialLinksDraft.map((soc, idx) => {
                      const safeUrl = safeExternalUrl(soc.url);
                      return <span
    key={soc.id || `prev-${idx}`}
    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
    title={safeUrl || soc.url}
  >
                          <SocialPlatformIcon platform={soc.platform} className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                          <span>{soc.label || soc.platform}</span>
                        </span>;
                    })}
                  </div>}

                {socialLinksDraft.length === 0 ? <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500 dark:border-stone-700">
                    No social media links configured yet. Add one above to display its icon on the user page and footer.
                  </p> : <div className="space-y-2">
                    {socialLinksDraft.map((soc, idx) => {
                      const safeHref = safeExternalUrl(soc.url);
                      return <div
    key={soc.id || `${soc.platform}-${idx}`}
    className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-stone-800 dark:bg-stone-950"
  >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          <SocialPlatformIcon platform={soc.platform} className="h-4 w-4" />
                        </span>
                        <select
    value={soc.platform || "website"}
    onChange={(e) => {
      socialLinksDirtyRef.current = true;
      const next = socialLinksDraft.map((item, i) => i === idx ? { ...item, platform: e.target.value } : item);
      setSocialLinksDraft(next);
    }}
    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
  >
                          {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        <input
    type="text"
    value={soc.label || ""}
    onChange={(e) => {
      socialLinksDirtyRef.current = true;
      const next = socialLinksDraft.map((item, i) => i === idx ? { ...item, label: e.target.value } : item);
      setSocialLinksDraft(next);
    }}
    placeholder="Label"
    className="w-32 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                        <input
    type="text"
    value={soc.url || ""}
    onChange={(e) => {
      socialLinksDirtyRef.current = true;
      const next = socialLinksDraft.map((item, i) => i === idx ? { ...item, url: e.target.value } : item);
      setSocialLinksDraft(next);
    }}
    placeholder="https://... or @handle"
    className="min-w-[180px] flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-stone-700 dark:bg-stone-900"
  />
                        <button
    type="button"
    disabled={socialBusy}
    onClick={async () => {
      setSocialBusy(true);
      try {
        if (soc.id) {
          const res = await apiRequest(`/api/admin/social-links/${soc.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              platform: soc.platform,
              label: soc.label,
              url: soc.url
            })
          });
          socialLinksDirtyRef.current = false;
          if (Array.isArray(res?.socialLinks)) setSocialLinksDraft(res.socialLinks);
          if (res?.storeSettings) setStoreSettings(res.storeSettings);
          await Promise.all([loadOverview(), reloadBootstrap(true)]);
          notify("Social link updated!");
        } else {
          await patchStoreSettings({ socialLinks: socialLinksDraft });
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : "Unable to update social link");
      } finally {
        setSocialBusy(false);
      }
    }}
    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
  >
                          <Check className="h-3 w-3" />
                          Save
                        </button>
                        {safeHref && <a
    href={safeHref}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
  >
                          <ExternalLink className="h-3 w-3" />
                          Test
                        </a>}
                        <button
    type="button"
    disabled={socialBusy}
    onClick={async () => {
      setSocialBusy(true);
      try {
        if (soc.id) {
          const res = await apiRequest(`/api/admin/social-links/${soc.id}`, {
            method: "DELETE"
          });
          socialLinksDirtyRef.current = false;
          if (Array.isArray(res?.socialLinks)) setSocialLinksDraft(res.socialLinks);
          if (res?.storeSettings) setStoreSettings(res.storeSettings);
          await Promise.all([loadOverview(), reloadBootstrap(true)]);
          notify("Social link removed!");
        } else {
          const updated = socialLinksDraft.filter((_, i) => i !== idx);
          setSocialLinksDraft(updated);
          await patchStoreSettings({ socialLinks: updated });
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : "Unable to delete social link");
      } finally {
        setSocialBusy(false);
      }
    }}
    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
  >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>;
                    })}
                  </div>}
              </div>
            </div>}
        </div>
      </div>

      {
    /* Delivery Partner UPI QR COD Settlement Modal */
  }
      {codSettlePartner && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl">
            <button
    type="button"
    onClick={() => setCodSettlePartner(null)}
    className="absolute top-4 right-4 rounded-lg p-1 text-stone-500 hover:bg-stone-100"
  >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-emerald-700">
              <QrCode className="h-5 w-5" />
              <span className="font-mono text-xs font-bold uppercase">Partner UPI QR Payment</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold">{codSettlePartner.name}</h3>
            <p className="font-mono text-xs text-stone-500">
              UPI: {codSettlePartner.upiId || "Not set"} · Amount: ₹{codSettlePartner.codCashHeld}
            </p>

            <div className="mt-4 flex justify-center rounded-2xl border border-stone-200 bg-stone-50 p-4">
              {codSettleQr ? <img src={codSettleQr} alt="Delivery Partner UPI QR" className="h-44 w-44" /> : <span className="text-xs text-stone-400">Generating QR...</span>}
            </div>

            <p className="mt-3 text-center text-[11px] text-stone-500">
              Scan this QR with GPay, PhonePe, or Paytm to settle directly to {codSettlePartner.name}&apos;s UPI, then confirm cleared.
            </p>

            <button
    type="button"
    onClick={async () => {
      await apiRequest(`/api/admin/delivery-partners/${codSettlePartner.id}/settle-cod`, {
        method: "POST"
      });
      const settledAmt = codSettlePartner.codCashHeld;
      const pName = codSettlePartner.name;
      setCodSettlePartner(null);
      await loadOverview();
      notify(`COD payment cleared (\u20B9${settledAmt}) for ${pName}`);
    }}
    className="mt-4 w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
  >
              Confirm Payment Cleared
            </button>
          </div>
        </div>}

      {
    /* KOT Print Modal */
  }
      {kotOrder && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-stone-900 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-mono text-sm font-bold">KOT · {kotOrder.orderNumber}</h3>
              <button type="button" onClick={() => setKotOrder(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold">
              {kotOrder.customerName} ({kotOrder.area})
            </p>
            <ul className="mt-3 space-y-1 border-y py-3 font-mono text-xs">
              {kotOrder.items.map((i, idx) => <li key={idx} className="flex justify-between">
                  <span>{i.qty} × {i.name}</span>
                  <span>₹{i.lineTotal}</span>
                </li>)}
            </ul>
            <p className="mt-2 flex justify-between font-mono text-sm font-bold">
              <span>TOTAL</span>
              <span>₹{kotOrder.totalAmount}</span>
            </p>
            <button
    type="button"
    onClick={() => window.print()}
    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-2 text-xs font-semibold text-white"
  >
              <Printer className="h-4 w-4" />
              Print Kitchen Ticket
            </button>
          </div>
        </div>}

      {/* Add / Edit Food Item Modal */}
      {productModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveProduct}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white text-stone-900 shadow-2xl dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 dark:border-stone-800">
              <div>
                <h3 className="font-display text-lg font-bold">
                  {productModal.editingId ? "Edit Food Item" : "Add New Food Item"}
                </h3>
                <p className="text-[11px] text-stone-500">
                  Full dish configuration synced instantly to customer menu &amp; checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModal((p) => ({ ...p, open: false }))}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 overflow-y-auto p-6 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={productModal.name}
                  onChange={(e) => setProductModal((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Double Adrak Kulhad Chai"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Category *
                </label>
                <select
                  value={productModal.category}
                  onChange={(e) => setProductModal((p) => ({ ...p, category: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                >
                  {menuCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom Category...</option>
                </select>
                {productModal.category === "__custom__" && (
                  <input
                    type="text"
                    required
                    value={productModal.customCategory}
                    onChange={(e) => setProductModal((p) => ({ ...p, customCategory: e.target.value }))}
                    placeholder="Enter new category name"
                    className="mt-1.5 w-full rounded-xl border border-amber-400 px-3 py-1.5 text-xs dark:bg-stone-950"
                  />
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={productModal.price}
                  onChange={(e) => setProductModal((p) => ({ ...p, price: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Original Price / MRP (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={productModal.originalPrice}
                  onChange={(e) => setProductModal((p) => ({ ...p, originalPrice: e.target.value }))}
                  placeholder="Optional crossed-out MRP"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Food Cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={productModal.foodCost}
                  onChange={(e) => setProductModal((p) => ({ ...p, foodCost: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Prep Time (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  value={productModal.prepTimeMins}
                  onChange={(e) => setProductModal((p) => ({ ...p, prepTimeMins: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Portion Size
                </label>
                <input
                  type="text"
                  value={productModal.portionSize}
                  onChange={(e) => setProductModal((p) => ({ ...p, portionSize: e.target.value }))}
                  placeholder="e.g. 150ml Kulhad / 2 Pcs"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  SKU (for Coupons &amp; Reports)
                </label>
                <input
                  type="text"
                  value={productModal.sku}
                  onChange={(e) => setProductModal((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="Auto-generated if empty"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs uppercase dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Stock Qty
                </label>
                <input
                  type="number"
                  min={0}
                  value={productModal.stockQty}
                  onChange={(e) => setProductModal((p) => ({ ...p, stockQty: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Image URL (HTTPS / Cloudinary) or Upload
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="text"
                    value={productModal.image}
                    onChange={(e) => setProductModal((p) => ({ ...p, image: e.target.value }))}
                    placeholder="https://... or upload"
                    className="min-w-0 flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                  />
                  <input
                    ref={modalMenuFileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageRead(e, (url) => setProductModal((p) => ({ ...p, image: url })))}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => modalMenuFileRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-stone-300 px-2.5 py-2 text-[11px] font-semibold hover:bg-stone-100 dark:border-stone-700"
                    title="Upload Image File"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Variants (Name:Delta, ...)
                </label>
                <input
                  type="text"
                  value={productModal.variantsText}
                  onChange={(e) => setProductModal((p) => ({ ...p, variantsText: e.target.value }))}
                  placeholder="Half:0, Full:30, Kulhad Special:15"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Add-Ons (Name:Price, ...)
                </label>
                <input
                  type="text"
                  value={productModal.addOnsText}
                  onChange={(e) => setProductModal((p) => ({ ...p, addOnsText: e.target.value }))}
                  placeholder="Extra Ginger:10, Amul Butter:15"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Available From (HH:MM)
                </label>
                <input
                  type="text"
                  value={productModal.startTime}
                  onChange={(e) => setProductModal((p) => ({ ...p, startTime: e.target.value }))}
                  placeholder="22:00"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Available Till (HH:MM)
                </label>
                <input
                  type="text"
                  value={productModal.endTime}
                  onChange={(e) => setProductModal((p) => ({ ...p, endTime: e.target.value }))}
                  placeholder="04:00"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={productModal.description}
                  onChange={(e) => setProductModal((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Rich masala aroma, hand-crushed ginger & cardamom brewed slow in clay kulhad..."
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={productModal.isVeg}
                    onChange={(e) => setProductModal((p) => ({ ...p, isVeg: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  Pure Veg
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={productModal.isCombo}
                    onChange={(e) => setProductModal((p) => ({ ...p, isCombo: e.target.checked }))}
                    className="h-4 w-4 accent-purple-700"
                  />
                  Combo Meal
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={productModal.isAvailable}
                    onChange={(e) => setProductModal((p) => ({ ...p, isAvailable: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  In Stock / Available
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={productModal.isBestSeller}
                    onChange={(e) => setProductModal((p) => ({ ...p, isBestSeller: e.target.checked }))}
                    className="h-4 w-4 accent-amber-600"
                  />
                  Best Seller
                </label>
              </div>

              {Array.isArray(data.storeSettings?.slots) && data.storeSettings.slots.length > 0 && (
                <div className="sm:col-span-2">
                  <p className="mb-1 text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                    Active Night Slots
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.storeSettings.slots.map((slot) => {
                      const active = productModal.slotTags.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            setProductModal((p) => ({
                              ...p,
                              slotTags: active
                                ? p.slotTags.filter((s) => s !== slot)
                                : [...p.slotTags, slot]
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold ${active ? "border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300" : "border-stone-200 text-stone-500 dark:border-stone-700"}`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-6 py-3.5 dark:border-stone-800 dark:bg-stone-950">
              <button
                type="button"
                onClick={() => setProductModal((p) => ({ ...p, open: false }))}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {savingProduct
                  ? "Saving..."
                  : productModal.editingId
                    ? "Save Changes"
                    : "Create Food Item"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Menu Item Modal */}
      {confirmDeleteDish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 shadow-2xl dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100">
            <h3 className="font-display text-base font-bold text-red-700 dark:text-red-400">
              Delete Menu Item?
            </h3>
            <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-400">
              Are you sure you want to remove <strong>{confirmDeleteDish.name}</strong> ({confirmDeleteDish.sku}) from the menu? This updates the storefront immediately.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteDish(null)}
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold dark:border-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteDish(confirmDeleteDish)}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>;
}
export {
  AdminDashboardPanel
};

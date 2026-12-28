import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
  X
} from "lucide-react";
import { ChaiProgressBar } from "../components/ChaiProgressBar.jsx";
import { DirectUpiModal } from "../components/DirectUpiModal.jsx";
import { FoodVisual } from "../components/FoodVisual.jsx";
import { LocationAutocompleteInput } from "../components/LocationAutocompleteInput.jsx";
import { OrderPlacedScreen } from "../components/OrderPlacedScreen.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { TapriStoriesSection } from "../components/TapriStoriesSection.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useUserLocation } from "../context/LocationContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import heroKulhadChaiImg from "../assets/images/hero_kulhad_chai_1796997193832.jpg";
import heroBunMaskaComboImg from "../assets/images/hero_bun_maska_combo_1796997193591.jpg";
import heroCharchaHubImg from "../assets/images/hero_charcha_hub_1796997196184.jpg";
const CHECKOUT_STORAGE_KEY = "itn_saved_checkout_v1";
const HERO_SLIDE_FALLBACK_IMAGES = {
  sld_1: heroBunMaskaComboImg,
  sld_2: heroKulhadChaiImg,
  sld_3: heroCharchaHubImg,
  "charcha-combo": heroBunMaskaComboImg,
  "kulhad-chai": heroKulhadChaiImg,
  "flask-chai": heroCharchaHubImg
};
function useAnimatedCount(targetValue, initialDisplay = 0, durationMs = 750) {
  const [displayValue, setDisplayValue] = useState(initialDisplay);
  const currentRef = useRef(initialDisplay);
  useEffect(() => {
    const end = Math.max(0, Number(targetValue) || 0);
    const start = currentRef.current;
    if (start === end) return;
    let rafId = 0;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(start + (end - start) * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targetValue, durationMs]);
  return displayValue;
}
function withMediaSize(url, maxWidth, quality = 78) {
  if (!url || typeof url !== "string") return url;
  if (!/\/api\/media\/(slide|menu|story)\//.test(url)) return url;
  if (/[?&]w=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}w=${maxWidth}&q=${quality}`;
}
function CustomerStorefront({
  cart,
  setCart,
  cartOpen,
  setCartOpen,
  searchQuery,
  setSearchQuery,
  onOpenAuth,
  onOpenReferral,
  onOpenWallet,
  onOpenRewards,
  onOpenOrderSidebar
}) {
  const { user, refreshMe } = useAuth();
  const { location: headerLoc, setLocation: setHeaderLocation } = useUserLocation();
  const {
    storeSettings,
    festivalTheme,
    festivalStyles,
    menuItems,
    heroSlides,
    publicCoupons,
    userStats,
    reloadBootstrap
  } = useStoreBootstrap();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState(() => {
    try {
      const cat = new URLSearchParams(window.location.search).get("category");
      return cat && cat.trim() ? cat.trim() : "All";
    } catch {
      return "All";
    }
  });
  const [priceFilter, setPriceFilter] = useState(() => {
    try {
      const f = (new URLSearchParams(window.location.search).get("filter") || "").toLowerCase();
      return ["under20", "under50", "under100"].includes(f) ? f : "all";
    } catch {
      return "all";
    }
  });
  const [priceSort, setPriceSort] = useState("default");
  const [onlyBestSellers, setOnlyBestSellers] = useState(false);
  const [selectedSlotFilter, setSelectedSlotFilter] = useState("All Slots");
  const [customizingItem, setCustomizingItem] = useState(null);
  const [pickedVariant, setPickedVariant] = useState("");
  const [pickedAddons, setPickedAddons] = useState([]);
  const [itemNotes, setItemNotes] = useState("");
  const [customerName, setCustomerName] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) || "{}");
      return typeof saved.customerName === "string" ? saved.customerName : "";
    } catch {
      return "";
    }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) || "{}");
      return typeof saved.customerPhone === "string" ? saved.customerPhone : "";
    } catch {
      return "";
    }
  });
  const [area, setArea] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) || "{}");
      return typeof saved.area === "string" && saved.area ? saved.area : "Vijay Nagar";
    } catch {
      return "Vijay Nagar";
    }
  });
  const [address, setAddress] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) || "{}");
      return typeof saved.address === "string" ? saved.address : "";
    } catch {
      return "";
    }
  });
  const [landmark, setLandmark] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKOUT_STORAGE_KEY) || "{}");
      return typeof saved.landmark === "string" ? saved.landmark : "";
    } catch {
      return "";
    }
  });
  const [scheduledSlot, setScheduledSlot] = useState("");
  const [tipAmount, setTipAmount] = useState(10);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [applyWalletCredit, setApplyWalletCredit] = useState(false);
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [placedSuccessOrder, setPlacedSuccessOrder] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [editingAddress, setEditingAddress] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [liveSeedBase] = useState(() => 205 + Math.floor(Math.random() * 45));
  const [liveTickBoost, setLiveTickBoost] = useState(0);
  const [countFlash, setCountFlash] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => {
      const step = Math.random() > 0.45 ? 1 : 2;
      setLiveTickBoost((prev) => prev + step);
      setCountFlash(true);
      setTimeout(() => setCountFlash(false), 450);
    }, 3200);
    return () => clearInterval(timer);
  }, []);
  // Keep checkout area/address in sync when user changes location in the top header or GPS
  useEffect(() => {
    if (!headerLoc?.area) return;
    if (headerLoc.source === "manual_search" || headerLoc.source === "browser_permission" || headerLoc.source === "quick_area") {
      if (storeSettings.serviceAreas.includes(headerLoc.area)) {
        setArea(headerLoc.area);
      }
      if (headerLoc.address && (headerLoc.source === "manual_search" || headerLoc.source === "browser_permission")) {
        setAddress((prev) => (prev.trim().length < 6 || headerLoc.source === "browser_permission" ? headerLoc.address : prev));
      }
    }
  }, [headerLoc?.area, headerLoc?.address, headerLoc?.source, storeSettings.serviceAreas]);
  const targetActiveUsers = liveSeedBase + liveTickBoost + (userStats?.activeUsersNow || 1);
  const animatedActiveUsers = useAnimatedCount(targetActiveUsers, 180, 900);
  const animatedTotalUsers = useAnimatedCount(userStats?.totalUsers ?? 0, 0, 700);
  const activeSlides = useMemo(() => {
    const filtered = heroSlides.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder);
    return filtered.length > 0 ? filtered : [
      {
        id: "fallback-slide",
        title: "Kadak Kulhad Chai Delivered Till 4 AM",
        subtitle: "Steaming Indori adrak chai & charcoal bun maska across Vijay Nagar, Bhawarkuan & Sarafa.",
        badgeText: "10 PM \u2013 4 AM LIVE KITCHEN",
        ctaLabel: "Order Chai Now",
        ctaRoute: "#menu-catalog",
        visualTheme: "kulhad-chai",
        sortOrder: 1,
        active: true
      }
    ];
  }, [heroSlides]);
  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const t = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      setSlideIdx((prev) => (prev + 1) % activeSlides.length);
    }, 7500);
    return () => clearInterval(t);
  }, [activeSlides.length]);
  useEffect(() => {
    if (slideIdx >= activeSlides.length) setSlideIdx(0);
  }, [activeSlides.length, slideIdx]);
  const lastSyncedUserIdRef = useRef("");
  useEffect(() => {
    if (user) {
      if (user.fullName) setCustomerName(user.fullName);
      if (user.phone) setCustomerPhone(user.phone);
      const userChanged = lastSyncedUserIdRef.current !== user.id;
      if (userChanged) {
        lastSyncedUserIdRef.current = user.id;
        if (user.savedArea) setArea(user.savedArea);
        if (user.savedAddress) {
          setAddress(user.savedAddress);
          setLandmark(user.savedLandmark || "");
        } else {
          setAddress("");
          setLandmark("");
        }
      }
    } else {
      lastSyncedUserIdRef.current = "";
    }
  }, [user]);
  useEffect(() => {
    try {
      localStorage.setItem(
        CHECKOUT_STORAGE_KEY,
        JSON.stringify({ customerName, customerPhone, area, address, landmark })
      );
    } catch {
    }
  }, [customerName, customerPhone, area, address, landmark]);
  const categories = useMemo(() => {
    const set = new Set(menuItems.map((m) => m.category));
    return ["All", ...Array.from(set)];
  }, [menuItems]);
  useEffect(() => {
    const onHeySipFilter = (e) => {
      const detail = e?.detail || {};
      if (detail.category) {
        setSelectedCategory(detail.category);
        setOnlyBestSellers(false);
        setSelectedSlotFilter("All Slots");
      }
      if (typeof detail.search === "string") {
        setSearchQuery(detail.search);
      }
      const el = document.getElementById("menu-catalog");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("cpc:heysip-filter", onHeySipFilter);
    return () => window.removeEventListener("cpc:heysip-filter", onHeySipFilter);
  }, [setSearchQuery]);
  const filteredMenu = useMemo(() => {
    const list = menuItems.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (onlyBestSellers && !item.isBestSeller) return false;
      if (selectedSlotFilter !== "All Slots" && !item.slotTags.includes(selectedSlotFilter)) return false;
      const p = Number(item.price) || 0;
      if (priceFilter === "under20" && p > 20) return false;
      if (priceFilter === "under50" && p > 50) return false;
      if (priceFilter === "under100" && p > 100) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      }
      return true;
    });
    if (priceSort === "low") return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    if (priceSort === "high") return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    return list;
  }, [menuItems, selectedCategory, onlyBestSellers, selectedSlotFilter, priceFilter, priceSort, searchQuery]);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3e3);
  };
  const addToCartDirect = (item, variantName, addonNames = [], notes = "") => {
    const variantsList = Array.isArray(item.variants) ? item.variants : [];
    const addonsList = Array.isArray(item.addons) ? item.addons : [];
    const variantObj = variantsList.find((v) => v.name === variantName);
    const addonTotal = addonNames.reduce((acc, aName) => {
      const a = addonsList.find((x) => x.name === aName);
      return acc + (a ? a.price : 0);
    }, 0);
    const unitPrice = item.price + (variantObj ? variantObj.priceDelta : 0) + addonTotal;
    const cartKey = `${item.id}::${variantName || ""}::${[...addonNames].sort().join(",")}`;
    setCart((prev) => {
      const existing = prev.find((l) => l.cartKey === cartKey);
      if (existing) {
        return prev.map((l) => l.cartKey === cartKey ? { ...l, qty: l.qty + 1 } : l);
      }
      return [
        ...prev,
        { cartKey, menuItem: item, variantName, addonNames, unitPrice, qty: 1, notes }
      ];
    });
    showToast(`Added ${item.name} to Tapri bag`);
  };
  const openCustomize = (item) => {
    const variantsList = Array.isArray(item.variants) ? item.variants : [];
    const addonsList = Array.isArray(item.addons) ? item.addons : [];
    if (variantsList.length === 0 && addonsList.length === 0) {
      addToCartDirect(item);
      return;
    }
    setCustomizingItem(item);
    setPickedVariant(variantsList[0]?.name || "");
    setPickedAddons([]);
    setItemNotes("");
  };
  const updateCartQty = (cartKey, delta) => {
    setCart(
      (prev) => prev.map((l) => l.cartKey === cartKey ? { ...l, qty: l.qty + delta } : l).filter((l) => l.qty > 0)
    );
  };
  const subtotal = useMemo(() => cart.reduce((acc, l) => acc + l.unitPrice * l.qty, 0), [cart]);
  const hasActiveFirst20 = Boolean(user?.isFirst20Member && !user?.first20CouponUsed);
  const first20MinOrder = Number(user?.first20MinOrder || storeSettings?.first20Promo?.minOrderSubtotal || 99);
  const effectiveMinOrder =
    appliedCoupon?.freeDelivery || (hasActiveFirst20 && !appliedCoupon && !applyWalletCredit)
      ? first20MinOrder
      : storeSettings.minOrderSubtotal;
  const freeDeliveryByFirst20 =
    Boolean(appliedCoupon?.freeDelivery) ||
    (hasActiveFirst20 && !appliedCoupon && !applyWalletCredit && subtotal >= first20MinOrder);
  const deliveryFee =
    subtotal === 0
      ? 0
      : freeDeliveryByFirst20 || subtotal >= storeSettings.freeDeliveryAbove
        ? 0
        : storeSettings.deliveryFee;
  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const maxRedeemableCoins = user && user.walletCoins > 0 ? Math.min(50, user.walletCoins, Math.max(0, subtotal - couponDiscount)) : 0;
  const walletCoinsUsed = applyWalletCredit && user ? maxRedeemableCoins : 0;
  const pendingPenalty = user && user.walletCoins < 0 ? Math.abs(user.walletCoins) : 0;
  const discountAmount = Math.min(subtotal, couponDiscount + walletCoinsUsed);
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee + tipAmount + pendingPenalty);
  const handleApplyCoupon = async (overrideCode) => {
    const codeToUse = (overrideCode || couponCode).trim().toUpperCase();
    if (!codeToUse) return;
    if (applyWalletCredit) {
      setCouponError("Wallet Coins and Coupons cannot be used together. Uncheck Wallet Coins to apply this code.");
      return;
    }
    setCouponError("");
    try {
      const res = await apiRequest("/api/coupons/validate", {
        method: "POST",
        body: JSON.stringify({
          code: codeToUse,
          subtotal,
          phone: customerPhone,
          usingWalletCoins: applyWalletCredit,
          items: cart.map((l) => ({ sku: l.menuItem.sku, lineTotal: l.unitPrice * l.qty }))
        })
      });
      setApplyWalletCredit(false);
      setCouponCode(res.coupon.code);
      setAppliedCoupon({
        code: res.coupon.code,
        discount: res.discountAmount,
        cashbackEarned: res.cashbackCoins ?? res.cashbackEarned ?? 0,
        freeDelivery: Boolean(res.freeDelivery || res.coupon?.freeDelivery),
        termsAndConditions: res.coupon.termsAndConditions
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : "Coupon cannot be applied");
    }
  };
  const kitchenNeedsSchedule = !storeSettings.isKitchenOpen || storeSettings.isPaused;
  const validateCheckout = () => {
    setCheckoutError("");
    if (!user) {
      setCheckoutError("Sign in or create an account first to place your order.");
      showToast("Please Sign In or Sign Up before placing an order.");
      onOpenAuth();
      return false;
    }
    if (subtotal < effectiveMinOrder) {
      setCheckoutError(
        hasActiveFirst20 || appliedCoupon?.freeDelivery
          ? `FIRST20 offer ke liye minimum order \u20B9${effectiveMinOrder} hona zaroori hai. \u20B9${effectiveMinOrder - subtotal} aur add karein.`
          : `Minimum order subtotal is \u20B9${effectiveMinOrder}. Add \u20B9${effectiveMinOrder - subtotal} more.`
      );
      return false;
    }
    if (!customerName.trim() || customerPhone.replace(/\D/g, "").length < 10) {
      setCheckoutError("Enter your full name and 10-digit mobile number.");
      return false;
    }
    if (!address.trim() || address.trim().length < 6) {
      setCheckoutError("Enter your complete Indore hostel, flat, or street address.");
      return false;
    }
    if (kitchenNeedsSchedule && !scheduledSlot) {
      setCheckoutError("Kitchen is paused/closed right now \u2014 select an upcoming delivery slot.");
      return false;
    }
    return true;
  };
  const submitOrder = async (paymentMethod, utrNumber) => {
    const idempotencyKey =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `ord_${crypto.randomUUID()}`
        : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const res = await apiRequest("/api/orders", {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey
      },
      body: JSON.stringify({
        customerName,
        customerPhone,
        area,
        address,
        landmark,
        items: cart.map((l) => ({
          menuItemId: l.menuItem.id,
          variantName: l.variantName,
          addonNames: l.addonNames,
          qty: l.qty,
          notes: l.notes
        })),
        couponCode: appliedCoupon?.code,
        tipAmount,
        paymentMethod,
        utrNumber,
        scheduledSlot: scheduledSlot || void 0,
        applyWalletCoins: applyWalletCredit,
        ippReferralCode: (() => {
          try {
            return window.localStorage.getItem("cpc_ipp_ref") || "";
          } catch {
            return "";
          }
        })()
      })
    });
    setCart([]);
    setAppliedCoupon(null);
    setCouponCode("");
    setCartOpen(false);
    setEditingAddress(false);
    Promise.all([user ? refreshMe() : Promise.resolve(), reloadBootstrap()]).catch(() => void 0);
    showToast(
      res.order.cashbackEarned
        ? `Order placed successfully! (${res.order.orderNumber}) · +${res.order.cashbackEarned} Coins added`
        : `Order placed successfully! (${res.order.orderNumber})`
    );
    return res.order;
  };
  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.qty, 0), [cart]);
  const currentSlide = activeSlides[slideIdx] || activeSlides[0];
  const currentSlidePhoto = currentSlide.imageUrl || HERO_SLIDE_FALLBACK_IMAGES[currentSlide.id] || HERO_SLIDE_FALLBACK_IMAGES[currentSlide.visualTheme] || heroKulhadChaiImg;
  const isChristmasTheme = festivalTheme.presetKey === "christmas" || festivalTheme.accentTone === "christmas";
  const isNewYear2027Theme = festivalTheme.presetKey === "newyear2027" || festivalTheme.accentTone === "newyear2027";
  return <div className={`relative min-h-screen overflow-x-hidden ${festivalStyles.pageCanvas || "bg-[#FAF7F2] text-stone-900 dark:bg-stone-950 dark:text-stone-100"}`}>
      <SeoHead
    title="Chuskify | Late-Night Chai Indore & Collaboration Hub"
    description="Order hot kulhad chai, charcoal bun maska & Indori poha across Indore (10 PM – 4 AM) or collaborate on projects at Charcha Hub. Sirf Charcha Nahi, Ab Kuch Karna Hai!"
    keywords="late night chai indore, chai delivery vijay nagar, bhawarkuan midnight chai, sarafa poha, chuskify"
    canonicalPath="/"
    schema={{
      "@context": "https://schema.org",
      "@type": "FoodEstablishment",
      name: "Chuskify",
      description: "Late-night kulhad chai & Indori snacks delivered 10 PM \u2013 4 AM in Indore, paired with an open idea-to-execution hub.",
      servesCuisine: ["Indian", "Tea", "Indori Street Food", "Late-Night Snacks"],
      priceRange: "\u20B9",
      areaServed: storeSettings.serviceAreas
    }}
  />
      {toastMsg && (
        <div
          className={`fixed top-20 right-4 z-[60] flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg ${
            toastMsg.toLowerCase().includes("order placed successfully")
              ? "bg-emerald-600"
              : "bg-stone-900 dark:bg-amber-500 dark:text-stone-950"
          }`}
        >
          {toastMsg.toLowerCase().includes("order placed successfully") && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
          )}
          <span>{toastMsg}</span>
        </div>
      )}

      {festivalTheme.presetKey !== "default" && (
        <div className={`px-4 py-2 text-center text-xs font-medium ${festivalStyles.bannerBar}`}>
          {festivalTheme.motifLabel ? `${festivalTheme.motifLabel} · ` : ""}
          {festivalTheme.taglineBanner}
        </div>
      )}

      {/* Subtle Festive Snowfall Layer (Christmas Theme Only) */}
      {isChristmasTheme && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {[
            { left: "5%", size: 5, duration: "13s", delay: "0s" },
            { left: "18%", size: 6, duration: "16s", delay: "-5s" },
            { left: "33%", size: 4, duration: "12s", delay: "-2s" },
            { left: "48%", size: 7, duration: "17s", delay: "-8s" },
            { left: "64%", size: 5, duration: "14s", delay: "-3s" },
            { left: "78%", size: 6, duration: "15s", delay: "-7s" },
            { left: "92%", size: 4, duration: "11.5s", delay: "-4s" }
          ].map((f, i) => (
            <span
              key={i}
              className="chuskify-snowflake"
              style={{
                left: f.left,
                width: `${f.size}px`,
                height: `${f.size}px`,
                animationDuration: f.duration,
                animationDelay: f.delay
              }}
            />
          ))}
        </div>
      )}

      {/* Subtle Starlight & Champagne Accent Layer (Happy New Year 2027 Theme Only) */}
      {isNewYear2027Theme && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {[
            { left: "7%", top: "14%", size: 4 },
            { left: "21%", top: "28%", size: 3 },
            { left: "36%", top: "11%", size: 5 },
            { left: "54%", top: "22%", size: 3 },
            { left: "69%", top: "16%", size: 4 },
            { left: "83%", top: "30%", size: 5 },
            { left: "93%", top: "12%", size: 3 },
            { left: "14%", top: "68%", size: 4 },
            { left: "88%", top: "74%", size: 4 }
          ].map((s, i) => (
            <span
              key={i}
              className="absolute animate-pulse rounded-full bg-amber-300/70 shadow-[0_0_12px_rgba(252,211,77,0.75)]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: `${i * 0.35}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Clean Image-Only Hero Slider with Single Compact Left Button */}
      <section className="relative z-10 mx-auto max-w-7xl px-3.5 pt-3.5 sm:px-6 sm:pt-4">
        <div
          className={`relative overflow-hidden rounded-2xl sm:rounded-3xl ${festivalStyles.heroBackdrop}`}
        >
          {isChristmasTheme && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-emerald-500 via-amber-300 to-rose-400"
            />
          )}
          {isNewYear2027Theme && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-amber-300 via-yellow-100 to-emerald-400"
            />
          )}

          <div className={`relative aspect-[16/8] w-full overflow-hidden sm:aspect-[24/9] lg:max-h-[340px] ${isNewYear2027Theme ? "bg-[#090F28]" : "bg-[#0D0D10]"}`}>
            <img
              src={withMediaSize(currentSlidePhoto, 1440, 82)}
              alt={currentSlide.title || "Chuskify featured slide"}
              width={1440}
              height={540}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-opacity duration-500"
            />
            {/* Minimal bottom-left scrim strictly for single CTA button legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/50 via-black/10 to-transparent"
            />

            {/* Single Left-Aligned Compact Primary Button */}
            <div className="absolute bottom-3 left-3 z-10 sm:bottom-5 sm:left-6">
              {String(currentSlide.ctaRoute || "#menu-catalog").startsWith("#") ? (
                <a
                  href={currentSlide.ctaRoute || "#menu-catalog"}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap shadow-lg transition ${festivalStyles.primaryBtn}`}
                >
                  <span>{currentSlide.ctaLabel || "Order Now"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link
                  to={currentSlide.ctaRoute}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap shadow-lg transition ${festivalStyles.primaryBtn}`}
                >
                  <span>{currentSlide.ctaLabel || "Order Now"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {/* Minimal Slide Navigation Arrows (only when multiple slides exist) */}
            {activeSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p - 1 + activeSlides.length) % activeSlides.length)}
                  aria-label="Previous slide"
                  className="absolute top-1/2 left-2.5 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:left-4 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p + 1) % activeSlides.length)}
                  aria-label="Next slide"
                  className="absolute top-1/2 right-2.5 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-[#F5F0E6] backdrop-blur-xs transition hover:bg-[#D4AF37] hover:text-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] sm:right-4 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                <div className="absolute right-4 bottom-4 z-10 flex items-center gap-1.5 sm:right-8 sm:bottom-8">
                  {activeSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setSlideIdx(idx)}
                      className="flex min-h-[28px] items-center px-0.5"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all ${
                          idx === slideIdx
                            ? "w-7 bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.75)]"
                            : "w-2 bg-[#F5F0E6]/45 hover:bg-[#F0CA65]/90"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live Active Users Bar — Directly Below Slider */}
        <div
          className={`mt-3.5 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3.5 sm:mt-4 sm:px-6 sm:py-4 ${
            festivalStyles.activeUsersBar || "border border-[#D4AF37]/25 bg-[#111114] text-[#F5F0E6] shadow-lg"
          }`}
        >
          <div className="flex flex-wrap items-center gap-5 sm:gap-8">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F0CA65] ring-1 ring-[#D4AF37]/35">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-baseline gap-2">
                  <span
                    className={`font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#F0CA65] transition-transform duration-300 sm:text-3xl ${
                      countFlash ? "scale-105 text-[#FFE590]" : "scale-100"
                    }`}
                  >
                    {animatedActiveUsers}+
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Online Now
                  </span>
                </div>
                <p className="text-xs font-medium text-[#C2B89F]">
                  Active Chuskify users browsing right now
                </p>
              </div>
            </div>

            <div className="hidden h-9 w-px bg-current opacity-15 sm:block" />

            <div>
              <p className="font-mono text-xl font-extrabold tabular-nums text-amber-600 sm:text-2xl dark:text-amber-300">
                {animatedTotalUsers}
              </p>
              <p className="text-xs font-medium opacity-75">
                Registered members
              </p>
            </div>
          </div>

          <div className="text-xs font-medium opacity-80">
            <span>Indore · {storeSettings.openTime}–{storeSettings.closeTime}</span>
            {storeSettings.isKitchenOpen && !storeSettings.isPaused && (
              <span className="ml-2 font-semibold text-emerald-600 dark:text-emerald-300">
                Kitchen Open
              </span>
            )}
          </div>
        </div>
      </section>

      {
    /* Menu Catalog with 3D Festival Cards */
  }
      <section id="menu-catalog" className="mx-auto max-w-7xl px-3.5 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-5 md:flex-row md:items-end dark:border-stone-800">
          <div>
            <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
              {festivalTheme.name} · Pure Veg Kitchen
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-stone-900 sm:text-3xl dark:text-stone-100">
              Midnight Tapri Menu
            </h2>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-stone-500" />
              <input
                type="search"
                aria-label="Search menu items"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chai, poha, maggi..."
                className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-xs dark:border-stone-700 dark:bg-stone-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
                aria-label="Filter menu by night delivery slot"
                value={selectedSlotFilter}
                onChange={(e) => setSelectedSlotFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium dark:border-stone-700 dark:bg-stone-900"
              >
                <option value="All Slots">All Night Slots</option>
                {storeSettings.slots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyBestSellers((v) => !v)}
                className={`min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
                  onlyBestSellers ? festivalStyles.primaryBtn : festivalStyles.secondaryBtn
                }`}
              >
                Best Sellers
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Row — Horizontal Swipe on Mobile */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] shrink-0 px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat ? festivalStyles.primaryBtn : festivalStyles.secondaryBtn
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Smart Price Filters & Sort */}
        <div className="no-scrollbar mt-2.5 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          {[
            ["all", "All Prices"],
            ["under20", "Under ₹20"],
            ["under50", "Under ₹50"],
            ["under100", "Under ₹100"]
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPriceFilter(key)}
              title={`Filter items: ${label}`}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition ${
                priceFilter === key
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-stone-700 bg-stone-950/70 text-stone-300 hover:border-amber-500/40"
              }`}
            >
              {label}
            </button>
          ))}
          <select
            aria-label="Sort menu by price"
            value={priceSort}
            onChange={(e) => setPriceSort(e.target.value)}
            className="ml-auto shrink-0 rounded-lg border border-stone-700 bg-stone-950/80 px-2.5 py-1.5 text-[11px] font-semibold text-stone-200"
          >
            <option value="default">Sort: Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>

        {/* Upgraded 3D Dish Grid */}
        <div className="mt-5 grid gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {filteredMenu.map((item) => {
    const inCartQty = cart.filter((c) => c.menuItem.id === item.id).reduce((acc, c) => acc + c.qty, 0);
    return <article
      key={item.id}
      className={`flex flex-col overflow-hidden transition duration-200 ${festivalStyles.dishSurface}`}
    >
                <div className="relative h-44 w-full overflow-hidden">
                  {item.imageUrl ? <img src={withMediaSize(item.imageUrl, 680, 78)} alt={item.name} width={400} height={176} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <FoodVisual visualKey={item.visualKey} className="h-full w-full" />}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    {
      /* Indian Veg / Non-Veg square-dot badge */
    }
                    <span className={`flex h-5 w-5 items-center justify-center rounded border-2 bg-white shadow-xs ${item.isVeg !== false ? "border-emerald-700" : "border-red-600"}`}>
                      <span className={`h-2.5 w-2.5 rounded-full ${item.isVeg !== false ? "bg-emerald-700" : "bg-red-600"}`} />
                    </span>
                    {item.isBestSeller && <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-stone-950 shadow-xs">
                        Best Seller
                      </span>}
                    {item.isCombo && <span className="rounded-lg bg-purple-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        Combo Meal
                      </span>}
                  </div>
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-stone-950/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                    <Clock className="h-3 w-3 text-amber-400" />
                    {item.prepTimeMins}m
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold tracking-wider text-stone-500 uppercase dark:text-stone-400">
                        {item.category}
                        {item.portionSize ? ` · ${item.portionSize}` : ""}
                      </p>
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                        {item.name}
                      </h3>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-block rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-base font-bold tabular-nums text-stone-900 dark:bg-stone-800 dark:text-amber-400">
                        {item.originalPrice && item.originalPrice > item.price && (
                          <span className="mr-1.5 text-xs font-normal text-stone-400 line-through">
                            ₹{item.originalPrice}
                          </span>
                        )}
                        ₹{item.price}
                      </span>
                    </div>
                  </div>

                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                    {item.description}
                  </p>

                  {((item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0 || (item.startTime && item.endTime)) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-medium text-amber-800 dark:text-amber-400">
                      {(item.variants?.length || 0) > 0 && (
                        <span>{item.variants.length} size/prep options</span>
                      )}
                      {(item.addons?.length || 0) > 0 && (
                        <span>· {item.addons.length} add-ons</span>
                      )}
                      {item.startTime && item.endTime && (
                        <span className="text-stone-500 dark:text-stone-400">
                          · {item.startTime}–{item.endTime}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 dark:border-stone-800">
                    <span className="text-[11px] font-medium text-stone-600 dark:text-stone-300">
                      {!item.isAvailable || item.stockQty <= 0 ? "Sold Out" : `${item.stockQty} left tonight`}
                    </span>

                    <button
      type="button"
      disabled={!item.isAvailable || item.stockQty <= 0}
      onClick={() => openCustomize(item)}
      className={`inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-40 ${festivalStyles.primaryBtn}`}
    >
                      <Plus className="h-3.5 w-3.5" />
                      {inCartQty > 0
                        ? `Add (${inCartQty})`
                        : (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0
                          ? "Customize"
                          : "Add"}
                    </button>
                  </div>
                </div>
              </article>;
  })}
        </div>
        <p className="mt-4 text-right text-xs font-medium text-[#C2B89F]">
          * +18% GST Applicable
        </p>
      </section>

      <TapriStoriesSection onOpenReferralModal={onOpenReferral} />

      <StoreFooter onOpenReferralModal={onOpenReferral} />

      {
    /* Customization Modal */
  }
      {customizingItem && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#0E0E12] p-6 text-[#F5F0E6] shadow-2xl">
            <button
    type="button"
    onClick={() => setCustomizingItem(null)}
    className="absolute top-4 right-4 rounded-lg p-1 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
  >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-display text-xl font-bold">{customizingItem.name}</h3>
            <p className="text-xs text-stone-500">Base Price ₹{customizingItem.price}</p>

            {customizingItem.variants.length > 0 && <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                  Choose Size / Preparation
                </p>
                <div className="mt-2 space-y-2">
                  {customizingItem.variants.map((v) => <label
    key={v.name}
    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium ${pickedVariant === v.name ? "border-amber-700 bg-amber-50 dark:bg-amber-950/40" : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"}`}
  >
                      <span className="flex items-center gap-2">
                        <input
    type="radio"
    name="variant"
    checked={pickedVariant === v.name}
    onChange={() => setPickedVariant(v.name)}
  />
                        {v.name}
                      </span>
                      <span className="font-mono tabular-nums">
                        {v.priceDelta > 0 ? `+\u20B9${v.priceDelta}` : "Included"}
                      </span>
                    </label>)}
                </div>
              </div>}

            {customizingItem.addons.length > 0 && <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                  Optional Tapri Add-ons
                </p>
                <div className="mt-2 space-y-2">
                  {customizingItem.addons.map((a) => {
    const checked = pickedAddons.includes(a.name);
    return <label
      key={a.name}
      className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs dark:border-stone-800 dark:bg-stone-950"
    >
                        <span className="flex items-center gap-2">
                          <input
      type="checkbox"
      checked={checked}
      onChange={() => setPickedAddons(
        (prev) => checked ? prev.filter((x) => x !== a.name) : [...prev, a.name]
      )}
    />
                          {a.name}
                        </span>
                        <span className="font-mono tabular-nums">+₹{a.price}</span>
                      </label>;
  })}
                </div>
              </div>}

            <div className="mt-4">
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Kitchen Note (Optional)
              </label>
              <input
    type="text"
    value={itemNotes}
    onChange={(e) => setItemNotes(e.target.value)}
    placeholder="e.g. Less sugar, extra hot"
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
            </div>

            <button
    type="button"
    onClick={() => {
      addToCartDirect(customizingItem, pickedVariant, pickedAddons, itemNotes);
      setCustomizingItem(null);
    }}
    className={`mt-5 w-full py-2.5 text-sm font-semibold ${festivalStyles.primaryBtn}`}
  >
              Add to Tapri Bag
            </button>
          </div>
        </div>}

      {
    /* Slide-Over Cart & Checkout Drawer */
  }
      {cartOpen && <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/60 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#D4AF37]/25 bg-[#0E0E12] text-[#F5F0E6] shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
              <div>
                <h3 className="font-display text-xl font-bold">Your Tapri Bag</h3>
                <p className="text-xs text-[#C2B89F]">
                  {hasActiveFirst20 || appliedCoupon?.freeDelivery
                    ? `${user?.assignedCouponCode || appliedCoupon?.code || "FIRST20"} Active · Min Order ₹${effectiveMinOrder} · FREE Delivery`
                    : `Min Order ₹${effectiveMinOrder} · Free delivery above ₹${storeSettings.freeDeliveryAbove}`}
                </p>
              </div>
              <button
    type="button"
    onClick={() => setCartOpen(false)}
    className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
  >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="space-y-4">
                  <div className="py-6 text-center text-sm text-stone-500">
                    Your bag is empty. Add a kulhad chai or roasted bun maska to begin.
                  </div>
                  <ChaiProgressBar
                    cart={cart}
                    subtotal={0}
                    onOpenRewards={() => {
                      setCartOpen(false);
                      (onOpenRewards || onOpenWallet)?.();
                    }}
                    onOpenAuth={() => {
                      setCartOpen(false);
                      onOpenAuth?.();
                    }}
                  />
                </div>
              ) : <>
                  <div className="space-y-3">
                    {cart.map((line) => <div
    key={line.cartKey}
    className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950"
  >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {line.menuItem.name}
                          </p>
                          {line.variantName && <p className="text-[11px] text-stone-500">{line.variantName}</p>}
                          {line.addonNames.length > 0 && <p className="text-[11px] text-amber-700">+ {line.addonNames.join(", ")}</p>}
                          <p className="mt-1 font-mono text-xs font-semibold tabular-nums">
                            ₹{line.unitPrice * line.qty}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-1.5 py-1 dark:border-stone-800 dark:bg-stone-900">
                          <button
    type="button"
    onClick={() => updateCartQty(line.cartKey, -1)}
    className="p-0.5 text-stone-700 dark:text-stone-200"
  >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                            {line.qty}
                          </span>
                          <button
    type="button"
    onClick={() => updateCartQty(line.cartKey, 1)}
    className="p-0.5 text-stone-700 dark:text-stone-200"
  >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>)}
                  </div>

                  {/* Golden 50-Chai & Mystery Box Offer Progress Bar */}
                  <ChaiProgressBar
                    cart={cart}
                    subtotal={subtotal}
                    onOpenRewards={() => {
                      setCartOpen(false);
                      (onOpenRewards || onOpenWallet)?.();
                    }}
                    onOpenAuth={() => {
                      setCartOpen(false);
                      onOpenAuth?.();
                    }}
                  />

                  {
    /* Coupon & Wallet Section (Mutually Exclusive) */
  }
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
                    <div className="flex gap-2">
                      <input
    type="text"
    value={couponCode}
    disabled={applyWalletCredit}
    onChange={(e) => setCouponCode(e.target.value)}
    placeholder={applyWalletCredit ? "Uncheck Wallet Coins to apply coupon" : "Promo / Cashback code"}
    className="flex-1 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 font-mono text-xs uppercase disabled:opacity-55 dark:border-stone-700 dark:bg-stone-900"
  />
                      <button
    type="button"
    disabled={applyWalletCredit}
    onClick={() => handleApplyCoupon()}
    className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
  >
                        Apply
                      </button>
                    </div>
                    {applyWalletCredit && <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        Wallet Coins and Coupon codes cannot be combined on the same order.
                      </p>}
                    {couponError && <p className="mt-1.5 text-[11px] text-red-600">{couponError}</p>}
                    {appliedCoupon && <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-[11px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1 font-bold">
                            <Check className="h-3.5 w-3.5" />
                            {appliedCoupon.code}:{" "}
                            {appliedCoupon.discount > 0 ? `-\u20B9${appliedCoupon.discount} OFF` : ""}
                            {appliedCoupon.freeDelivery ? "FREE Delivery (Min ₹99)" : ""}
                            {appliedCoupon.cashbackEarned > 0 ? ` +${appliedCoupon.cashbackEarned} Wallet Coins Cashback` : ""}
                          </p>
                          <button
    type="button"
    onClick={() => {
      setAppliedCoupon(null);
      setCouponCode("");
    }}
    className="font-semibold text-red-700 underline"
  >
                            Remove
                          </button>
                        </div>
                        {appliedCoupon.termsAndConditions && <p className="mt-0.5 text-[10px] opacity-85">T&amp;C: {appliedCoupon.termsAndConditions}</p>}
                      </div>}

                    <div className="mt-2 space-y-1.5">
                      {publicCoupons.length === 0 ? (
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          No unused promo coupons available on your account right now.
                        </p>
                      ) : (
                        publicCoupons.map((c) => <button
    key={c.id}
    type="button"
    disabled={applyWalletCredit}
    onClick={() => handleApplyCoupon(c.code)}
    className="flex w-full items-start justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-left hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-900 dark:bg-amber-950/30"
  >
                            <div>
                              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-900 dark:text-amber-300">
                                <Tag className="h-3 w-3" />
                                {c.code}
                                {c.type === "CASHBACK" && <span className="rounded bg-emerald-600 px-1 py-0.5 text-[9px] text-white">CASHBACK</span>}
                              </span>
                              {c.termsAndConditions && <p className="text-[10px] text-stone-600 dark:text-stone-400">{c.termsAndConditions}</p>}
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-amber-800 dark:text-amber-400">Apply</span>
                          </button>)
                      )}
                    </div>

                    {user && user.walletCoins > 0 && <div className="mt-3 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                        <label
    className={`flex items-center justify-between text-xs ${appliedCoupon ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
  >
                          <span className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                            <Coins className="h-3.5 w-3.5 text-amber-600" />
                            Redeem Wallet Coins (Up to 50/order · Avl: {user.walletCoins})
                          </span>
                          <input
    type="checkbox"
    disabled={Boolean(appliedCoupon)}
    checked={applyWalletCredit}
    onChange={(e) => {
      const checked = e.target.checked;
      setApplyWalletCredit(checked);
      if (checked) {
        setAppliedCoupon(null);
        setCouponCode("");
        setCouponError("");
      }
    }}
  />
                        </label>
                        {appliedCoupon && <p className="mt-1 text-[10px] text-stone-500">
                            Remove applied coupon ({appliedCoupon.code}) to redeem Wallet Coins instead.
                          </p>}
                      </div>}
                    {user && user.walletCoins < 0 && <p className="mt-3 border-t border-red-100 pt-2 text-[11px] font-semibold text-red-700 dark:border-red-900 dark:text-red-400">
                        Pending Wallet Penalty (₹{Math.abs(user.walletCoins)}) will be cleared with this order.
                      </p>}
                  </div>

                  {
    /* Rider Tip */
  }
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
                    <p className="text-xs font-semibold">Tip Your Night Rider</p>
                    <div className="mt-2 flex gap-2">
                      {[0, 10, 20, 30, 50].map((t) => <button
    key={t}
    type="button"
    onClick={() => setTipAmount(t)}
    className={`flex-1 rounded-lg py-1.5 font-mono text-xs font-semibold ${tipAmount === t ? "bg-amber-700 text-white" : "border border-stone-200 bg-stone-50 text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"}`}
  >
                          ₹{t}
                        </button>)}
                    </div>
                  </div>

                  {
    /* Delivery Details */
  }
                  <div className="space-y-2.5 rounded-xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold">Delivery Details (Indore)</p>
                      {address.trim().length >= 6 && !editingAddress && (
                        <button
                          type="button"
                          onClick={() => setEditingAddress(true)}
                          className="text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                        >
                          Edit Address
                        </button>
                      )}
                    </div>

                    {user ? (
                      <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-stone-800 dark:bg-stone-900">
                        <div>
                          <p className="font-semibold text-stone-900 dark:text-stone-100">{customerName || user.fullName}</p>
                          <p className="font-mono text-[11px] text-stone-500">{customerPhone || user.phone}</p>
                        </div>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          From Account
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Full Name"
                          className="min-h-[42px] rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                        />
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="10-Digit Phone"
                          className="min-h-[42px] rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                        />
                      </div>
                    )}

                    {address.trim().length >= 6 && !editingAddress ? (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/25">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                          Saved Delivery Address · {area}
                        </p>
                        <p className="mt-0.5 text-stone-800 dark:text-stone-200">{address}</p>
                        {landmark && (
                          <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                            Landmark: {landmark}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <select
                          value={area}
                          onChange={(e) => {
                            const nextArea = e.target.value;
                            setArea(nextArea);
                            setHeaderLocation({ area: nextArea, label: nextArea, source: "quick_area" });
                          }}
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                        >
                          {storeSettings.serviceAreas.map((a) => <option key={a} value={a}>{a}</option>)}
                        </select>
                        <LocationAutocompleteInput
                          multiline
                          rows={2}
                          value={address}
                          onChange={setAddress}
                          onSelectSuggestion={(item) => {
                            const pickedAddr = item.address || item.displayName || item.label;
                            setAddress(pickedAddr);
                            if (item.area) {
                              const matched = storeSettings.serviceAreas.find(
                                (sa) => sa.toLowerCase() === item.area.toLowerCase()
                              );
                              if (matched) setArea(matched);
                              setHeaderLocation({
                                area: matched || item.area,
                                label: item.label || item.area,
                                address: pickedAddr,
                                lat: item.lat ?? 22.7196,
                                lng: item.lng ?? 75.8577,
                                source: item.source === "browser_permission" ? "browser_permission" : "manual_search",
                                geoGranted: item.source === "browser_permission"
                              });
                            }
                          }}
                          placeholder="Search Hostel / Flat / Street address (suggestions auto-appear)"
                        />
                        <input
                          type="text"
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Landmark (optional)"
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                        />
                        {editingAddress && address.trim().length >= 6 && (
                          <button
                            type="button"
                            onClick={() => setEditingAddress(false)}
                            className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            Done Editing Address
                          </button>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-medium text-stone-500">
                        {kitchenNeedsSchedule ? "Required Schedule Slot (Kitchen Paused/Closed)" : "Optional Delivery Slot"}
                      </label>
                      <select
                        value={scheduledSlot}
                        onChange={(e) => setScheduledSlot(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900"
                      >
                        <option value="">Deliver Now (~25 mins)</option>
                        {storeSettings.slots.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </>}
            </div>

            {cart.length > 0 && <div className="border-t border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-950">
                <div className="space-y-1 text-xs text-stone-600 dark:text-stone-400">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">₹{subtotal}</span>
                  </div>
                  {couponDiscount > 0 && <div className="flex justify-between text-emerald-700">
                      <span>Coupon Discount ({appliedCoupon?.code})</span>
                      <span className="font-mono tabular-nums">-₹{couponDiscount}</span>
                    </div>}
                  {walletCoinsUsed > 0 && <div className="flex justify-between text-emerald-700">
                      <span>Wallet Coins ({walletCoinsUsed} Coins, Max 50)</span>
                      <span className="font-mono tabular-nums">-₹{walletCoinsUsed}</span>
                    </div>}
                  {pendingPenalty > 0 && <div className="flex justify-between text-amber-800 dark:text-amber-400">
                      <span>Pending Wallet Penalty Settled</span>
                      <span className="font-mono tabular-nums">+₹{pendingPenalty}</span>
                    </div>}
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className={`font-mono tabular-nums ${freeDeliveryByFirst20 ? "font-bold text-[#F0CA65]" : ""}`}>
                      {deliveryFee === 0 ? (freeDeliveryByFirst20 ? "FREE (FIRST20)" : "FREE") : `\u20B9${deliveryFee}`}
                    </span>
                  </div>
                  {tipAmount > 0 && <div className="flex justify-between">
                      <span>Rider Tip</span>
                      <span className="font-mono tabular-nums">₹{tipAmount}</span>
                    </div>}
                  <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-stone-900 dark:border-stone-800 dark:text-stone-100">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">₹{totalAmount}</span>
                  </div>
                  {appliedCoupon && appliedCoupon.cashbackEarned > 0 && <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-emerald-700">
                      <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Cashback Earned</span>
                      <span>+{appliedCoupon.cashbackEarned} Coins to Wallet</span>
                    </div>}
                </div>

                {checkoutError && <p className="mt-2 rounded bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                    {checkoutError}
                  </p>}

                <button
    type="button"
    onClick={() => {
      if (validateCheckout()) setUpiModalOpen(true);
    }}
    className={`mt-3 w-full py-3 text-sm font-bold ${festivalStyles.primaryBtn}`}
  >
                  {user ? "Proceed to Direct UPI / COD" : "Sign In to Place Order"}
                </button>
              </div>}
          </div>
        </div>}

      {/* Floating View Cart Trigger (Mobile & Desktop whenever cart has items) */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed right-18 bottom-22 left-3.5 z-40 sm:right-auto sm:bottom-6 sm:left-6">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-xs font-bold shadow-2xl sm:w-auto sm:min-w-[260px] ${festivalStyles.primaryBtn}`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="tabular-nums">
                {cartCount} {cartCount === 1 ? "Item" : "Items"} · ₹{totalAmount}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              View Cart
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {
    /* Direct UPI QR Modal */
  }
      <DirectUpiModal
    open={upiModalOpen}
    amount={totalAmount}
    customerName={customerName}
    codBlocked={Boolean(user?.codBlocked)}
    prepaidOrdersSinceCodBlock={user?.prepaidOrdersSinceCodBlock || 0}
    pendingPenalty={pendingPenalty}
    onClose={() => setUpiModalOpen(false)}
    onOrderSuccess={(placedOrder) => {
      setUpiModalOpen(false);
      setPlacedSuccessOrder(placedOrder);
    }}
    onOrderSuccessDone={() => {
      setUpiModalOpen(false);
      setPlacedSuccessOrder(null);
      onOpenOrderSidebar?.();
    }}
    onSubmitUtr={(utr) => submitOrder("UPI", utr)}
    onSwitchCod={() => submitOrder("COD")}
  />

      <OrderPlacedScreen
        order={placedSuccessOrder}
        onTrackLive={() => {
          setPlacedSuccessOrder(null);
          onOpenOrderSidebar?.();
        }}
        onClose={() => setPlacedSuccessOrder(null)}
      />
    </div>;
}
export {
  CustomerStorefront
};

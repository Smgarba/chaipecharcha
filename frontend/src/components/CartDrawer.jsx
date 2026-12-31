import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Coins,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  X
} from "lucide-react";
import { ChaiProgressBar } from "./ChaiProgressBar.jsx";
import { DirectUpiModal } from "./DirectUpiModal.jsx";
import { LocationAutocompleteInput } from "./LocationAutocompleteInput.jsx";
import { OrderPlacedScreen } from "./OrderPlacedScreen.jsx";
import { HoldToConfirmButton } from "./menu/MenuMotionPrimitives.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useUserLocation } from "../context/LocationContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";

const CHECKOUT_STORAGE_KEY = "itn_saved_checkout_v1";

function CartDrawer({
  cart,
  setCart,
  cartOpen,
  setCartOpen,
  onUpdateQty,
  onOpenAuth,
  onOpenWallet,
  onOpenRewards,
  onOpenOrderSidebar,
  onShowToast
}) {
  const { user, refreshMe } = useAuth();
  const { location: headerLoc, setLocation: setHeaderLocation } = useUserLocation();
  const { storeSettings, festivalStyles, publicCoupons, reloadBootstrap } = useStoreBootstrap();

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

  useEffect(() => {
    if (user) {
      if (user.fullName && !customerName) setCustomerName(user.fullName);
      if (user.phone && !customerPhone) setCustomerPhone(user.phone);
    }
  }, [user, customerName, customerPhone]);

  useEffect(() => {
    if (!headerLoc?.area) return;
    if (
      headerLoc.source === "manual_search" ||
      headerLoc.source === "browser_permission" ||
      headerLoc.source === "quick_area"
    ) {
      if (storeSettings.serviceAreas.includes(headerLoc.area)) {
        setArea(headerLoc.area);
      }
      if (
        headerLoc.address &&
        (headerLoc.source === "manual_search" || headerLoc.source === "browser_permission")
      ) {
        setAddress((prev) =>
          prev.trim().length < 6 || headerLoc.source === "browser_permission"
            ? headerLoc.address
            : prev
        );
      }
    }
  }, [headerLoc?.area, headerLoc?.address, headerLoc?.source, storeSettings.serviceAreas]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CHECKOUT_STORAGE_KEY,
        JSON.stringify({ customerName, customerPhone, area, address, landmark })
      );
    } catch {
      // ignore storage errors
    }
  }, [customerName, customerPhone, area, address, landmark]);

  const subtotal = useMemo(() => cart.reduce((acc, l) => acc + l.unitPrice * l.qty, 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.qty, 0), [cart]);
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
  const maxRedeemableCoins =
    user && user.walletCoins > 0
      ? Math.min(50, user.walletCoins, Math.max(0, subtotal - couponDiscount))
      : 0;
  const walletCoinsUsed = applyWalletCredit && user ? maxRedeemableCoins : 0;
  const pendingPenalty = user && user.walletCoins < 0 ? Math.abs(user.walletCoins) : 0;
  const discountAmount = Math.min(subtotal, couponDiscount + walletCoinsUsed);
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee + tipAmount + pendingPenalty);
  const kitchenNeedsSchedule = !storeSettings.isKitchenOpen || storeSettings.isPaused;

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

  const validateCheckout = () => {
    setCheckoutError("");
    if (!user) {
      setCheckoutError("Sign in or create an account first to place your order.");
      onShowToast?.("Please Sign In or Sign Up before placing an order.");
      onOpenAuth?.();
      return false;
    }
    if (subtotal < effectiveMinOrder) {
      setCheckoutError(
        hasActiveFirst20 || appliedCoupon?.freeDelivery
          ? `FIRST20 offer ke liye minimum order ₹${effectiveMinOrder} hona zaroori hai. ₹${effectiveMinOrder - subtotal} aur add karein.`
          : `Minimum order subtotal is ₹${effectiveMinOrder}. Add ₹${effectiveMinOrder - subtotal} more.`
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
      setCheckoutError("Kitchen is paused/closed right now — select an upcoming delivery slot.");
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
          mlSize: l.mlSize || void 0,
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
    onShowToast?.(
      res.order.cashbackEarned
        ? `Order placed successfully! (${res.order.orderNumber}) · +${res.order.cashbackEarned} Coins added`
        : `Order placed successfully! (${res.order.orderNumber})`
    );
    return res.order;
  };

  return (
    <>
      {cartOpen && (
        <div
          onClick={() => setCartOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-[#09090B]/75 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-[#D4AF37]/25 bg-[#0E0E12] text-[#F5F0E6] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F5F0E6]/10 px-5 py-4">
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
                aria-label="Close cart"
                className="cursor-pointer rounded-lg p-1.5 text-[#C2B89F] hover:bg-[#1C1C22] hover:text-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="space-y-4">
                  <div className="py-6 text-center text-sm text-[#C2B89F]">
                    Your bag is empty. Add a kulhad chai or snack to begin.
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
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((line) => (
                      <div
                        key={line.cartKey}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#F5F0E6]/10 bg-[#141418] p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#F5F0E6]">
                            {line.menuItem.name}
                          </p>
                          {(line.mlSize || line.variantName) && (
                            <p className="text-[11px] text-[#C2B89F]">
                              {[line.mlSize, line.variantName].filter(Boolean).join(" · ")}
                            </p>
                          )}
                          {Array.isArray(line.addonNames) && line.addonNames.length > 0 && (
                            <p className="text-[11px] text-[#D4AF37]">+ {line.addonNames.join(", ")}</p>
                          )}
                          <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#F0CA65]">
                            ₹{line.unitPrice * line.qty}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#0E0E12] px-1.5 py-1">
                          <button
                            type="button"
                            aria-label={`Remove one ${line.menuItem.name}`}
                            onClick={() => onUpdateQty?.(line.cartKey, -1)}
                            className="cursor-pointer p-0.5 text-[#F0CA65]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                            {line.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one more ${line.menuItem.name}`}
                            onClick={() => onUpdateQty?.(line.cartKey, 1)}
                            className="cursor-pointer p-0.5 text-[#F0CA65]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Hold to Confirm Clear Bag */}
                  <HoldToConfirmButton
                    variant="danger"
                    label="Hold to Clear Bag"
                    holdingLabel="Clearing bag..."
                    confirmedLabel="Bag Cleared"
                    onConfirm={() => {
                      setCart([]);
                      setAppliedCoupon(null);
                      onShowToast?.("Tapri bag cleared.");
                    }}
                    className="w-full"
                  />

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

                  {/* Coupon & Wallet */}
                  <div className="rounded-xl border border-[#F5F0E6]/10 bg-[#141418] p-3.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        disabled={applyWalletCredit}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder={applyWalletCredit ? "Uncheck Wallet Coins to apply coupon" : "Promo / Cashback code"}
                        className="flex-1 rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-1.5 font-mono text-xs uppercase text-[#F5F0E6] disabled:opacity-55"
                      />
                      <button
                        type="button"
                        disabled={applyWalletCredit}
                        onClick={() => handleApplyCoupon()}
                        className="cursor-pointer rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>
                    {applyWalletCredit && (
                      <p className="mt-1.5 text-[11px] font-medium text-[#D4AF37]">
                        Wallet Coins and Coupon codes cannot be combined on the same order.
                      </p>
                    )}
                    {couponError && <p className="mt-1.5 text-[11px] text-red-400">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="mt-2 rounded-lg bg-emerald-950/50 p-2 text-[11px] text-emerald-200">
                        <div className="flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1 font-bold">
                            <Check className="h-3.5 w-3.5" />
                            {appliedCoupon.code}:{" "}
                            {appliedCoupon.discount > 0 ? `-₹${appliedCoupon.discount} OFF` : ""}
                            {appliedCoupon.freeDelivery ? "FREE Delivery (Min ₹99)" : ""}
                            {appliedCoupon.cashbackEarned > 0 ? ` +${appliedCoupon.cashbackEarned} Wallet Coins Cashback` : ""}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedCoupon(null);
                              setCouponCode("");
                            }}
                            className="cursor-pointer font-semibold text-red-300 underline"
                          >
                            Remove
                          </button>
                        </div>
                        {appliedCoupon.termsAndConditions && (
                          <p className="mt-0.5 text-[10px] opacity-85">T&amp;C: {appliedCoupon.termsAndConditions}</p>
                        )}
                      </div>
                    )}

                    <div className="mt-2 space-y-1.5">
                      {publicCoupons.length === 0 ? (
                        <p className="text-[11px] text-[#C2B89F]">
                          No unused promo coupons available on your account right now.
                        </p>
                      ) : (
                        publicCoupons.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            disabled={applyWalletCredit}
                            onClick={() => handleApplyCoupon(c.code)}
                            className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border border-[#D4AF37]/25 bg-[#0E0E12] px-2.5 py-1.5 text-left hover:border-[#D4AF37]/60 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <div>
                              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#F0CA65]">
                                <Tag className="h-3 w-3" />
                                {c.code}
                              </span>
                              {c.termsAndConditions && (
                                <p className="text-[10px] text-[#C2B89F]">{c.termsAndConditions}</p>
                              )}
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-[#D4AF37]">Apply</span>
                          </button>
                        ))
                      )}
                    </div>

                    {user && user.walletCoins > 0 && (
                      <div className="mt-3 border-t border-[#F5F0E6]/10 pt-2.5">
                        <label
                          className={`flex items-center justify-between text-xs ${appliedCoupon ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                        >
                          <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                            <Coins className="h-3.5 w-3.5 text-[#D4AF37]" />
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
                      </div>
                    )}
                    {user && user.walletCoins < 0 && (
                      <p className="mt-3 border-t border-red-900/50 pt-2 text-[11px] font-semibold text-red-400">
                        Pending Wallet Penalty (₹{Math.abs(user.walletCoins)}) will be cleared with this order.
                      </p>
                    )}
                  </div>

                  {/* Rider Tip */}
                  <div className="rounded-xl border border-[#F5F0E6]/10 bg-[#141418] p-3.5">
                    <p className="text-xs font-semibold">Tip Your Night Rider</p>
                    <div className="mt-2 flex gap-2">
                      {[0, 10, 20, 30, 50].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTipAmount(t)}
                          className={`flex-1 cursor-pointer rounded-lg py-1.5 font-mono text-xs font-semibold ${
                            tipAmount === t
                              ? "bg-[#D4AF37] text-[#09090B]"
                              : "border border-[#F5F0E6]/12 bg-[#0E0E12] text-[#C2B89F]"
                          }`}
                        >
                          ₹{t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Delivery Details */}
                  <div className="space-y-2.5 rounded-xl border border-[#F5F0E6]/10 bg-[#141418] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold">Delivery Details (Indore)</p>
                      {address.trim().length >= 6 && !editingAddress && (
                        <button
                          type="button"
                          onClick={() => setEditingAddress(true)}
                          className="cursor-pointer text-[11px] font-semibold text-[#F0CA65] hover:underline"
                        >
                          Edit Address
                        </button>
                      )}
                    </div>

                    {user ? (
                      <div className="flex items-center justify-between rounded-lg border border-[#F5F0E6]/10 bg-[#0E0E12] px-3 py-2 text-xs">
                        <div>
                          <p className="font-semibold text-[#F5F0E6]">{customerName || user.fullName}</p>
                          <p className="font-mono text-[11px] text-[#C2B89F]">{customerPhone || user.phone}</p>
                        </div>
                        <span className="text-[11px] font-medium text-emerald-300">Account</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Full Name"
                          className="min-h-[42px] rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-2 text-xs text-[#F5F0E6]"
                        />
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="10-Digit Phone"
                          className="min-h-[42px] rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-2 text-xs text-[#F5F0E6]"
                        />
                      </div>
                    )}

                    {address.trim().length >= 6 && !editingAddress ? (
                      <div className="rounded-lg border border-[#D4AF37]/25 bg-[#0E0E12] p-2.5 text-xs">
                        <p className="text-[11px] font-semibold text-[#D4AF37]">Saved Address · {area}</p>
                        <p className="mt-0.5 text-[#F5F0E6]">{address}</p>
                        {landmark && (
                          <p className="mt-0.5 text-[11px] text-[#C2B89F]">Landmark: {landmark}</p>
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
                          className="w-full rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-2 text-xs text-[#F5F0E6]"
                        >
                          {storeSettings.serviceAreas.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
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
                          className="w-full rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-2 text-xs text-[#F5F0E6]"
                        />
                        {editingAddress && address.trim().length >= 6 && (
                          <button
                            type="button"
                            onClick={() => setEditingAddress(false)}
                            className="cursor-pointer text-[11px] font-semibold text-emerald-300 hover:underline"
                          >
                            Done Editing Address
                          </button>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-medium text-[#C2B89F]">
                        {kitchenNeedsSchedule ? "Required Schedule Slot (Kitchen Paused/Closed)" : "Optional Delivery Slot"}
                      </label>
                      <select
                        value={scheduledSlot}
                        onChange={(e) => setScheduledSlot(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#F5F0E6]/15 bg-[#0E0E12] px-3 py-2 text-xs text-[#F5F0E6]"
                      >
                        <option value="">Deliver Now (~25 mins)</option>
                        {storeSettings.slots.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#F5F0E6]/10 bg-[#0A0A0D] p-5">
                <div className="space-y-1 text-xs text-[#C2B89F]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">₹{subtotal}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Coupon Discount ({appliedCoupon?.code})</span>
                      <span className="font-mono tabular-nums">-₹{couponDiscount}</span>
                    </div>
                  )}
                  {walletCoinsUsed > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Wallet Coins ({walletCoinsUsed} Coins, Max 50)</span>
                      <span className="font-mono tabular-nums">-₹{walletCoinsUsed}</span>
                    </div>
                  )}
                  {pendingPenalty > 0 && (
                    <div className="flex justify-between text-amber-400">
                      <span>Pending Wallet Penalty Settled</span>
                      <span className="font-mono tabular-nums">+₹{pendingPenalty}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className={`font-mono tabular-nums ${freeDeliveryByFirst20 ? "font-bold text-[#F0CA65]" : ""}`}>
                      {deliveryFee === 0 ? (freeDeliveryByFirst20 ? "FREE (FIRST20)" : "FREE") : `₹${deliveryFee}`}
                    </span>
                  </div>
                  {tipAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Rider Tip</span>
                      <span className="font-mono tabular-nums">₹{tipAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#F5F0E6]/10 pt-2 text-sm font-bold text-[#F5F0E6]">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums text-[#F0CA65]">₹{totalAmount}</span>
                  </div>
                  {appliedCoupon && appliedCoupon.cashbackEarned > 0 && (
                    <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-emerald-300">
                      <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> Cashback Earned</span>
                      <span>+{appliedCoupon.cashbackEarned} Coins to Wallet</span>
                    </div>
                  )}
                </div>

                {checkoutError && (
                  <p className="mt-2 rounded-lg bg-red-950/60 px-2.5 py-1.5 text-[11px] font-medium text-red-200">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (validateCheckout()) setUpiModalOpen(true);
                  }}
                  className={`mt-3 w-full cursor-pointer py-3 text-sm font-bold ${festivalStyles.primaryBtn}`}
                >
                  {user ? "Proceed to Direct UPI / COD" : "Sign In to Place Order"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating View Cart Pill */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed right-18 bottom-22 left-3.5 z-40 sm:right-auto sm:bottom-6 sm:left-6">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-xs font-bold shadow-2xl sm:w-auto sm:min-w-[260px] ${festivalStyles.primaryBtn}`}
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
    </>
  );
}

export { CartDrawer };

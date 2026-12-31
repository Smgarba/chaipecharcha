import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Clock, X } from "lucide-react";
import { FoodVisual } from "../FoodVisual.jsx";
import {
  buildCartKey,
  computeMenuUnitPrice,
  getMlOptionsForItem,
  withMediaSize
} from "../../utils/menuHelpers.js";
import {
  ButtonToProgress,
  HoldToConfirmButton,
  LiquidHeartButton,
  TabPillGlide
} from "./MenuMotionPrimitives.jsx";

function DishDetailDrawer({
  item,
  cart = [],
  initialMlSize = null,
  favorite = false,
  onToggleFavorite,
  onClose,
  onAddLine,
  onUpdateQty
}) {
  const prefersReduced = useReducedMotion();
  const mlOptions = useMemo(() => (item ? getMlOptionsForItem(item) : []), [item]);
  const variants = useMemo(() => (Array.isArray(item?.variants) ? item.variants : []), [item]);
  const addons = useMemo(() => (Array.isArray(item?.addons) ? item.addons : []), [item]);

  const [pickedMl, setPickedMl] = useState("100ml");
  const [pickedVariant, setPickedVariant] = useState("");
  const [pickedAddons, setPickedAddons] = useState([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!item) return;
    setPickedMl(initialMlSize && mlOptions.some((o) => o.size === initialMlSize) ? initialMlSize : (mlOptions[0]?.size || ""));
    setPickedVariant(variants[0]?.name || "");
    setPickedAddons([]);
    setNotes("");
  }, [item, initialMlSize, mlOptions, variants]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  const pricing = useMemo(() => {
    if (!item) return { unitPrice: 0, mlSize: null };
    return computeMenuUnitPrice(item, {
      mlSize: mlOptions.length > 0 ? pickedMl : null,
      variantName: pickedVariant,
      addonNames: pickedAddons
    });
  }, [item, mlOptions, pickedMl, pickedVariant, pickedAddons]);

  const currentCartKey = item
    ? buildCartKey(item.id, {
        mlSize: pricing.mlSize,
        variantName: pickedVariant,
        addonNames: pickedAddons
      })
    : "";
  const existingQty = cart.find((l) => l.cartKey === currentCartKey)?.qty || 0;
  const soldOut = !item?.isAvailable || Number(item?.stockQty ?? 0) <= 0;
  const flaskOption = mlOptions.find((o) => o.size === "500ml");

  const handleAdd = (overrideMl = null) => {
    if (!item || soldOut) return;
    const targetMl = overrideMl || (mlOptions.length > 0 ? pickedMl : null);
    onAddLine?.(item, {
      mlSize: targetMl,
      variantName: pickedVariant,
      addonNames: pickedAddons,
      notes: notes.trim()
    });
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="dish-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#09090B]/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
        >
          <motion.div
            key="dish-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#D4AF37]/25 bg-[#0E0E12] text-[#F5F0E6] shadow-[0_28px_90px_rgba(0,0,0,0.75)] sm:rounded-3xl"
          >
            {/* Shared-Element Media Hero */}
            <div className="relative h-56 w-full shrink-0 overflow-hidden bg-[#09090B] sm:h-64">
              <motion.div
                layoutId={`dish-media-${item.id}`}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
                className="h-full w-full"
              >
                {item.imageUrl ? (
                  <img
                    src={withMediaSize(item.imageUrl, 960, 84)}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FoodVisual visualKey={item.visualKey} className="h-full w-full" />
                )}
              </motion.div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0E12] via-[#0E0E12]/25 to-black/30"
              />
              <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                <LiquidHeartButton
                  active={favorite}
                  onToggle={() => onToggleFavorite?.(item.id)}
                  label={item.name}
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dish details"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F5F0E6]/20 bg-[#09090B]/70 text-[#F5F0E6] backdrop-blur-md transition hover:border-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="absolute right-5 bottom-3 left-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#C2B89F]">
                    {item.category}
                    <span aria-hidden="true"> · </span>
                    {item.isVeg !== false ? "Pure Veg" : "Non-Veg"}
                    <span aria-hidden="true"> · </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3 text-[#D4AF37]" />
                      {item.prepTimeMins} min
                    </span>
                  </p>
                  <motion.h3
                    layoutId={`dish-title-${item.id}`}
                    className="mt-0.5 font-display text-2xl font-bold text-[#F5F0E6]"
                  >
                    {item.name}
                  </motion.h3>
                </div>
                <p className="shrink-0 font-mono text-2xl font-bold tabular-nums text-[#F0CA65]">
                  ₹{pricing.unitPrice}
                </p>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6">
              <p className="text-sm leading-relaxed text-[#C2B89F]">{item.description}</p>

              {/* ML Volume Selector (100ml / 250ml / 500ml) */}
              {mlOptions.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#F5F0E6]">Choose Pour Volume</p>
                    <p className="text-xs text-[#C2B89F]">
                      {mlOptions.find((o) => o.size === pickedMl)?.subtitle || ""}
                    </p>
                  </div>
                  <TabPillGlide
                    layoutGroupId={`drawer-ml-${item.id}`}
                    variant="ml"
                    ariaLabel="Select beverage volume in ml"
                    value={pickedMl}
                    onChange={setPickedMl}
                    options={mlOptions.map((o) => ({
                      value: o.size,
                      label: o.shortLabel,
                      sub: `₹${o.totalPrice}`
                    }))}
                    className="w-full justify-between"
                  />
                </div>
              )}

              {/* Variants */}
              {variants.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#F5F0E6]">Preparation & Sugar</p>
                  <div className="space-y-2">
                    {variants.map((v) => {
                      const active = pickedVariant === v.name;
                      return (
                        <button
                          key={v.name}
                          type="button"
                          onClick={() => setPickedVariant(v.name)}
                          className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/12 text-[#F5F0E6]"
                              : "border-[#F5F0E6]/10 bg-[#141418] text-[#C2B89F] hover:border-[#D4AF37]/40"
                          }`}
                        >
                          <span>{v.name}</span>
                          <span className="font-mono tabular-nums text-[#F0CA65]">
                            {Number(v.priceDelta) > 0 ? `+₹${v.priceDelta}` : "Included"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              {addons.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#F5F0E6]">Optional Add-ons</p>
                  <div className="space-y-2">
                    {addons.map((a) => {
                      const checked = pickedAddons.includes(a.name);
                      return (
                        <button
                          key={a.name}
                          type="button"
                          onClick={() =>
                            setPickedAddons((prev) =>
                              checked ? prev.filter((x) => x !== a.name) : [...prev, a.name]
                            )
                          }
                          className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition ${
                            checked
                              ? "border-[#D4AF37] bg-[#D4AF37]/12 text-[#F5F0E6]"
                              : "border-[#F5F0E6]/10 bg-[#141418] text-[#C2B89F] hover:border-[#D4AF37]/40"
                          }`}
                        >
                          <span>{a.name}</span>
                          <span className="font-mono tabular-nums text-[#F0CA65]">+₹{a.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Kitchen Note */}
              <div>
                <label htmlFor="dish-kitchen-note" className="block text-xs font-semibold text-[#F5F0E6]">
                  Kitchen Note (optional)
                </label>
                <input
                  id="dish-kitchen-note"
                  type="text"
                  maxLength={120}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less sugar, extra ginger, well toasted..."
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#F5F0E6]/12 bg-[#141418] px-3.5 py-2 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/45 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Footer Purchase Module */}
            <div className="shrink-0 space-y-2.5 border-t border-[#D4AF37]/18 bg-[#0A0A0D] px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#C2B89F]">
                  <span className="font-mono text-base font-bold tabular-nums text-[#F5F0E6]">
                    ₹{pricing.unitPrice}
                  </span>
                  {pricing.mlSize && (
                    <span className="ml-2 text-[#D4AF37]">{pricing.mlSize}</span>
                  )}
                  <span className="ml-2">
                    {soldOut ? "· Sold out" : `· ${item.stockQty} left`}
                  </span>
                </div>
                <ButtonToProgress
                  qty={existingQty}
                  disabled={soldOut}
                  label="Add to Cart"
                  onAdd={() => handleAdd()}
                  onIncrement={() => onUpdateQty?.(currentCartKey, 1)}
                  onDecrement={() => onUpdateQty?.(currentCartKey, -1)}
                  className="min-w-[148px]"
                />
              </div>

              {flaskOption && !soldOut && (
                <HoldToConfirmButton
                  label={`Hold to Quick Add 500ml Flask · ₹${flaskOption.totalPrice}`}
                  holdingLabel="Filling 500ml Flask..."
                  confirmedLabel="500ml Flask Added"
                  onConfirm={() => handleAdd("500ml")}
                  className="w-full"
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { DishDetailDrawer };

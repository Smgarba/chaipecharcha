import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  SlidersHorizontal
} from "lucide-react";
import { FoodVisual } from "../FoodVisual.jsx";
import {
  buildCartKey,
  computeMenuUnitPrice,
  getMenuCategories,
  getMlOptionsForItem,
  withMediaSize
} from "../../utils/menuHelpers.js";
import {
  ButtonToProgress,
  HoldToConfirmButton,
  LiquidHeartButton,
  SETTLE_EASE,
  SkeletonHandoff,
  TabPillGlide,
  VelocityTiltStage
} from "./MenuMotionPrimitives.jsx";

const AUTO_SLIDE_MS = 4500;

function MenuCarouselSkeleton() {
  return (
    <div className="mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-[1.08fr_1fr]">
      <div className="aspect-[4/3] w-full animate-pulse rounded-3xl bg-[#16161B]" />
      <div className="space-y-4 px-1">
        <div className="h-3 w-28 animate-pulse rounded bg-[#1B1B22]" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-[#1B1B22]" />
        <div className="h-4 w-full animate-pulse rounded bg-[#16161B]" />
        <div className="h-11 w-full animate-pulse rounded-xl bg-[#1B1B22]" />
        <div className="h-11 w-44 animate-pulse rounded-xl bg-[#222019]" />
      </div>
    </div>
  );
}

/**
 * Clean single-dish spotlight carousel on Home (/).
 * Full menu catalog & filters open on the dedicated /menu page via "All Menu".
 */
function MenuCinematicShowcase({
  menuItems = [],
  loading = false,
  cart = [],
  favoriteIds = [],
  onToggleFavorite,
  onAddLine,
  onUpdateQty,
  onOpenDetail
}) {
  const prefersReduced = useReducedMotion();
  const categories = useMemo(() => getMenuCategories(menuItems), [menuItems]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedMlByItem, setSelectedMlByItem] = useState({});
  const [autoPlay, setAutoPlay] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const swipeHandledRef = useRef(false);

  const filteredItems = useMemo(() => {
    const base = Array.isArray(menuItems) ? menuItems : [];
    return selectedCategory === "All"
      ? base
      : base.filter((m) => m.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  useEffect(() => {
    setActiveIndex(0);
    setDirection(1);
  }, [selectedCategory, filteredItems.length]);

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const count = filteredItems.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const currentItem = count > 0 ? filteredItems[safeIndex] : null;
  const prevItem = count > 1 ? filteredItems[(safeIndex - 1 + count) % count] : null;
  const nextItem = count > 1 ? filteredItems[(safeIndex + 1) % count] : null;

  const goStep = useCallback(
    (delta) => {
      if (count <= 1) return;
      setDirection(delta > 0 ? 1 : -1);
      setActiveIndex((idx) => (idx + delta + count) % count);
    },
    [count]
  );

  const shouldAutoAdvance =
    autoPlay && !isPaused && !isTabHidden && !prefersReduced && count > 1;

  useEffect(() => {
    if (!shouldAutoAdvance) return;
    const timer = setInterval(() => {
      goStep(1);
    }, AUTO_SLIDE_MS);
    return () => clearInterval(timer);
  }, [shouldAutoAdvance, safeIndex, goStep]);

  const handleCarouselKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goStep(-1);
    }
  };

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    swipeHandledRef.current = false;
    setIsPaused(true);
  };

  const handleTouchEnd = (e) => {
    const touch = e.changedTouches?.[0];
    if (touch && !swipeHandledRef.current) {
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swipeHandledRef.current = true;
        goStep(dx < 0 ? 1 : -1);
      }
    }
    setIsPaused(false);
  };

  const mlOptions = currentItem ? getMlOptionsForItem(currentItem) : [];
  const activeMl = currentItem
    ? selectedMlByItem[currentItem.id] || mlOptions[0]?.size || null
    : null;
  const currentDefaultVariant = currentItem?.variants?.[0]?.name || "";
  const pricing = currentItem
    ? computeMenuUnitPrice(currentItem, {
        mlSize: mlOptions.length > 0 ? activeMl : null,
        variantName: currentDefaultVariant,
        addonNames: []
      })
    : { unitPrice: 0, mlSize: null };

  const currentCartKey = currentItem
    ? buildCartKey(currentItem.id, {
        mlSize: pricing.mlSize,
        variantName: currentDefaultVariant,
        addonNames: []
      })
    : "";
  const currentCartQty = cart.find((l) => l.cartKey === currentCartKey)?.qty || 0;
  const totalItemQty = currentItem
    ? cart.filter((l) => l.menuItem.id === currentItem.id).reduce((acc, l) => acc + l.qty, 0)
    : 0;
  const soldOut = !currentItem?.isAvailable || Number(currentItem?.stockQty ?? 0) <= 0;
  const flaskOption = mlOptions.find((o) => o.size === "500ml");

  const visibleDotIndices = useMemo(() => {
    if (count <= 7) return Array.from({ length: count }, (_, i) => i);
    const start = Math.max(0, Math.min(count - 7, safeIndex - 3));
    return Array.from({ length: 7 }, (_, i) => start + i);
  }, [count, safeIndex]);

  return (
    <section
      id="signature-carousel"
      tabIndex={0}
      onKeyDown={handleCarouselKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      aria-label="Featured single dish carousel"
      className="relative overflow-hidden bg-[#09090B] py-8 text-[#F5F0E6] focus:outline-none sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-3.5 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#F5F0E6]/10 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              One dish at a time
              {count > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {String(safeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  </span>
                </>
              )}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F0E6] sm:text-3xl lg:text-4xl">
              Midnight Tasting Lineup
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              aria-label={autoPlay ? "Pause auto slide" : "Play auto slide"}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#F5F0E6]/18 bg-[#121216] px-3 py-2 text-xs font-semibold text-[#C2B89F] transition hover:border-[#D4AF37]/60 hover:text-[#F0CA65]"
            >
              {autoPlay ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">Auto On</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">Paused</span>
                </>
              )}
            </button>
            <Link
              to="/menu"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F0CA65] to-[#D4AF37] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#09090B] shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CA65]"
            >
              <span>All Menu ({menuItems.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="no-scrollbar mt-4 flex overflow-x-auto pb-1">
          <TabPillGlide
            layoutGroupId="showcase-category-pill"
            ariaLabel="Filter spotlight carousel by category"
            value={selectedCategory}
            onChange={setSelectedCategory}
            options={categories.map((c) => ({ value: c, label: c }))}
          />
        </div>

        <SkeletonHandoff
          loading={loading || menuItems.length === 0}
          skeleton={<MenuCarouselSkeleton />}
          className="mt-6 sm:mt-8"
        >
          {currentItem ? (
            <div className="relative">
              <div className="relative mx-auto flex max-w-6xl items-center justify-center">
                {prevItem && (
                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    aria-label={`Previous dish: ${prevItem.name}`}
                    className="hidden cursor-pointer lg:block lg:w-[230px] lg:shrink-0 lg:translate-x-8 lg:scale-[0.84] lg:opacity-40 lg:blur-[2px] lg:transition-all lg:duration-300 lg:hover:opacity-70 lg:hover:blur-0"
                  >
                    <div className="overflow-hidden rounded-2xl border border-[#F5F0E6]/10 bg-[#111115]">
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {prevItem.imageUrl ? (
                          <img
                            src={withMediaSize(prevItem.imageUrl, 480, 72)}
                            alt={prevItem.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FoodVisual visualKey={prevItem.visualKey} className="h-full w-full" />
                        )}
                      </div>
                      <div className="p-3 text-left">
                        <p className="truncate text-xs font-semibold text-[#F5F0E6]">{prevItem.name}</p>
                        <p className="font-mono text-xs tabular-nums text-[#D4AF37]">₹{prevItem.price}</p>
                      </div>
                    </div>
                  </button>
                )}

                <div
                  className="relative z-10 w-full max-w-3xl touch-pan-y"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  <AnimatePresence mode="wait" custom={direction}>
                    <motion.article
                      key={currentItem.id}
                      custom={direction}
                      drag={prefersReduced || count <= 1 ? false : "x"}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.18}
                      dragDirectionLock
                      onDragStart={() => setIsPaused(true)}
                      onDragEnd={(_e, info) => {
                        if (info.offset.x < -38 || info.velocity.x < -280) {
                          swipeHandledRef.current = true;
                          goStep(1);
                        } else if (info.offset.x > 38 || info.velocity.x > 280) {
                          swipeHandledRef.current = true;
                          goStep(-1);
                        }
                        setIsPaused(false);
                      }}
                      initial={
                        prefersReduced
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction > 0 ? 44 : -44, scale: 0.96, filter: "blur(3px)" }
                      }
                      animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }}
                      exit={
                        prefersReduced
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction > 0 ? -44 : 44, scale: 0.96, filter: "blur(3px)" }
                      }
                      transition={{ duration: prefersReduced ? 0.12 : 0.34, ease: SETTLE_EASE }}
                      className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#101014] shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:rounded-3xl"
                    >
                      {count > 1 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] bg-[#F5F0E6]/10"
                        >
                          {shouldAutoAdvance ? (
                            <motion.div
                              key={`progress-${safeIndex}-${selectedCategory}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: AUTO_SLIDE_MS / 1000, ease: "linear" }}
                              className="h-full origin-left bg-gradient-to-r from-[#D4AF37] via-[#F0CA65] to-[#D4AF37]"
                            />
                          ) : (
                            <div className="h-full w-0 bg-[#D4AF37]" />
                          )}
                        </div>
                      )}

                      <div className="grid items-stretch md:grid-cols-[1.06fr_1fr]">
                        <VelocityTiltStage
                          maxTilt={5}
                          className="relative aspect-[4/3] w-full bg-[#0B0B0E] md:aspect-auto md:min-h-[380px]"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenDetail?.(currentItem, activeMl)}
                            aria-label={`Inspect ${currentItem.name}`}
                            className="group relative block h-full w-full cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                          >
                            <motion.div
                              layoutId={`dish-media-${currentItem.id}`}
                              className="h-full w-full"
                            >
                              {currentItem.imageUrl ? (
                                <img
                                  src={withMediaSize(currentItem.imageUrl, 960, 82)}
                                  alt={currentItem.name}
                                  loading="eager"
                                  decoding="async"
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                                />
                              ) : (
                                <FoodVisual visualKey={currentItem.visualKey} className="h-full w-full" />
                              )}
                            </motion.div>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-black/25"
                            />
                            <span className="absolute right-3 bottom-3 text-[11px] font-medium text-[#F5F0E6]/90 sm:right-3.5 sm:bottom-3.5 sm:text-xs">
                              Tap for details
                            </span>
                          </button>

                          {count > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  goStep(-1);
                                }}
                                aria-label="Previous dish"
                                className="absolute top-1/2 left-2.5 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#F5F0E6]/18 bg-[#09090B]/65 text-[#F5F0E6] backdrop-blur-md active:scale-95 lg:hidden"
                              >
                                <ChevronLeft className="h-5 w-5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  goStep(1);
                                }}
                                aria-label="Next dish"
                                className="absolute top-1/2 right-2.5 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#F5F0E6]/18 bg-[#09090B]/65 text-[#F5F0E6] backdrop-blur-md active:scale-95 lg:hidden"
                              >
                                <ChevronRight className="h-5 w-5" />
                              </button>
                            </>
                          )}

                          <div className="absolute top-3 right-3 z-10 sm:top-3.5 sm:right-3.5">
                            <LiquidHeartButton
                              active={favoriteIds.includes(currentItem.id)}
                              onToggle={() => onToggleFavorite?.(currentItem.id)}
                              label={currentItem.name}
                            />
                          </div>
                        </VelocityTiltStage>

                        <div className="flex flex-col justify-between p-4 sm:p-6 md:p-7">
                          <div>
                            <p className="text-xs font-medium text-[#C2B89F]">
                              {currentItem.category}
                              <span aria-hidden="true"> · </span>
                              {currentItem.isVeg !== false ? "Veg" : "Non-Veg"}
                              <span aria-hidden="true"> · </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3 text-[#D4AF37]" />
                                {currentItem.prepTimeMins}m
                              </span>
                            </p>
                            <motion.h3
                              layoutId={`dish-title-${currentItem.id}`}
                              className="mt-1.5 font-display text-2xl font-bold text-[#F5F0E6] sm:text-3xl"
                            >
                              {currentItem.name}
                            </motion.h3>
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#C2B89F] sm:line-clamp-none sm:text-sm">
                              {currentItem.description}
                            </p>

                            <div className="mt-3.5 flex items-baseline gap-2.5 sm:mt-4">
                              <span className="font-mono text-2xl font-bold tabular-nums text-[#F0CA65] sm:text-3xl">
                                ₹{pricing.unitPrice}
                              </span>
                              {currentItem.originalPrice &&
                                currentItem.originalPrice > currentItem.price &&
                                (!pricing.mlSize || pricing.mlSize === "100ml") && (
                                  <span className="font-mono text-xs tabular-nums text-[#C2B89F]/60 line-through sm:text-sm">
                                    ₹{currentItem.originalPrice}
                                  </span>
                                )}
                              <span className="text-xs text-[#C2B89F]">
                                {pricing.mlSize || currentItem.portionSize || "Per serving"}
                              </span>
                            </div>

                            {mlOptions.length > 0 && (
                              <div className="mt-4 sm:mt-5">
                                <p className="mb-1.5 text-xs font-medium text-[#C2B89F]">
                                  Select volume
                                </p>
                                <TabPillGlide
                                  layoutGroupId={`carousel-ml-${currentItem.id}`}
                                  variant="ml"
                                  ariaLabel={`Select volume for ${currentItem.name}`}
                                  value={activeMl}
                                  onChange={(size) =>
                                    setSelectedMlByItem((prev) => ({ ...prev, [currentItem.id]: size }))
                                  }
                                  options={mlOptions.map((o) => ({
                                    value: o.size,
                                    label: o.shortLabel,
                                    sub: `₹${o.totalPrice}`
                                  }))}
                                  className="w-full"
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-5 space-y-2.5 border-t border-[#F5F0E6]/10 pt-4 sm:mt-6 sm:pt-5">
                            <div className="flex items-center gap-2.5">
                              <ButtonToProgress
                                qty={currentCartQty}
                                disabled={soldOut}
                                label={soldOut ? "Sold Out" : "Add to Cart"}
                                onAdd={() =>
                                  onAddLine?.(currentItem, {
                                    mlSize: mlOptions.length > 0 ? activeMl : null,
                                    variantName: currentDefaultVariant,
                                    addonNames: []
                                  })
                                }
                                onIncrement={() => onUpdateQty?.(currentCartKey, 1)}
                                onDecrement={() => onUpdateQty?.(currentCartKey, -1)}
                                className="flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => onOpenDetail?.(currentItem, activeMl)}
                                aria-label={`Customize ${currentItem.name}`}
                                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#F5F0E6]/18 bg-[#141418] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[#F5F0E6] transition hover:border-[#D4AF37]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5 text-[#D4AF37]" />
                                <span>Customize</span>
                              </button>
                            </div>

                            {flaskOption && !soldOut ? (
                              <HoldToConfirmButton
                                label={`Hold to Add 500ml Flask · ₹${flaskOption.totalPrice}`}
                                holdingLabel="Adding 500ml Flask..."
                                confirmedLabel="Flask Added"
                                onConfirm={() =>
                                  onAddLine?.(currentItem, {
                                    mlSize: "500ml",
                                    variantName: currentDefaultVariant,
                                    addonNames: []
                                  })
                                }
                                className="w-full"
                              />
                            ) : (
                              <p className="text-xs text-[#C2B89F]">
                                {soldOut
                                  ? "Restocking soon"
                                  : `${currentItem.stockQty} available tonight${totalItemQty > 0 ? ` · ${totalItemQty} in bag` : ""}`}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  </AnimatePresence>
                </div>

                {nextItem && (
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    aria-label={`Next dish: ${nextItem.name}`}
                    className="hidden cursor-pointer lg:block lg:w-[230px] lg:shrink-0 lg:-translate-x-8 lg:scale-[0.84] lg:opacity-40 lg:blur-[2px] lg:transition-all lg:duration-300 lg:hover:opacity-70 lg:hover:blur-0"
                  >
                    <div className="overflow-hidden rounded-2xl border border-[#F5F0E6]/10 bg-[#111115]">
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {nextItem.imageUrl ? (
                          <img
                            src={withMediaSize(nextItem.imageUrl, 480, 72)}
                            alt={nextItem.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FoodVisual visualKey={nextItem.visualKey} className="h-full w-full" />
                        )}
                      </div>
                      <div className="p-3 text-left">
                        <p className="truncate text-xs font-semibold text-[#F5F0E6]">{nextItem.name}</p>
                        <p className="font-mono text-xs tabular-nums text-[#D4AF37]">₹{nextItem.price}</p>
                      </div>
                    </div>
                  </button>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 sm:mt-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    disabled={count <= 1}
                    aria-label="Previous dish"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#121216] text-[#F5F0E6] transition hover:border-[#D4AF37] hover:text-[#F0CA65] disabled:opacity-35"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    disabled={count <= 1}
                    aria-label="Next dish"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#121216] text-[#F5F0E6] transition hover:border-[#D4AF37] hover:text-[#F0CA65] disabled:opacity-35"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="ml-1 hidden font-mono text-xs tabular-nums text-[#C2B89F] sm:inline">
                    Swipe or auto-playing · {safeIndex + 1}/{count}
                  </span>
                </div>

                {count > 1 && (
                  <div className="flex items-center gap-1.5" aria-label="Carousel slide indicators">
                    {visibleDotIndices.map((dotIdx) => (
                      <button
                        key={dotIdx}
                        type="button"
                        onClick={() => {
                          setDirection(dotIdx > safeIndex ? 1 : -1);
                          setActiveIndex(dotIdx);
                        }}
                        aria-label={`Show dish ${dotIdx + 1}`}
                        className="flex min-h-[28px] cursor-pointer items-center px-0.5"
                      >
                        <span
                          className={`block h-2 rounded-full transition-all duration-300 ${
                            dotIdx === safeIndex
                              ? "w-6 bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.65)]"
                              : "w-2 bg-[#F5F0E6]/30 hover:bg-[#F0CA65]/75"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#F5F0E6]/10 bg-[#101014] py-16 text-center text-sm text-[#C2B89F]">
              No dishes found in this category right now.
            </div>
          )}
        </SkeletonHandoff>
      </div>
    </section>
  );
}

export { MenuCinematicShowcase };

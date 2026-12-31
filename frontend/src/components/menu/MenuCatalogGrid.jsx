import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Clock, Search, SlidersHorizontal } from "lucide-react";
import { FoodVisual } from "../FoodVisual.jsx";
import {
  buildCartKey,
  computeMenuUnitPrice,
  filterAndSortMenu,
  getMenuCategories,
  getMlOptionsForItem,
  withMediaSize
} from "../../utils/menuHelpers.js";
import {
  ButtonToProgress,
  LiquidHeartButton,
  SkeletonHandoff,
  TabPillGlide,
  VelocityTiltStage
} from "./MenuMotionPrimitives.jsx";

function MenuGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="overflow-hidden rounded-2xl border border-[#F5F0E6]/8 bg-[#101014]">
          <div className="aspect-[4/3] w-full animate-pulse bg-[#17171D]" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="h-3 w-24 animate-pulse rounded bg-[#1B1B22]" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-[#1F1F27]" />
            <div className="h-3 w-full animate-pulse rounded bg-[#17171D]" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-[#1C1B15]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Shared filter toolbar + responsive dish catalog grid used by both Home (/)
 * and the dedicated All Menu (/menu) page to keep menu logic and UI unified.
 */
function MenuCatalogGrid({
  menuItems = [],
  loading = false,
  cart = [],
  searchQuery = "",
  setSearchQuery,
  favoriteIds = [],
  onToggleFavorite,
  onAddLine,
  onUpdateQty,
  onOpenDetail,
  storeSettings,
  layoutPrefix = "grid",
  globalMl = "100ml",
  selectedCategory,
  onSelectedCategoryChange,
  priceFilter,
  onPriceFilterChange,
  selectedMlByItem: controlledMlByItem,
  onSelectedMlByItemChange,
  enableSharedElement = false
}) {
  const [localCategory, setLocalCategory] = useState("All");
  const [localPriceFilter, setLocalPriceFilter] = useState("all");
  const [localMlByItem, setLocalMlByItem] = useState({});
  const [priceSort, setPriceSort] = useState("default");
  const [onlyBestSellers, setOnlyBestSellers] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [slotFilter, setSlotFilter] = useState("All Slots");

  const activeCategory = selectedCategory ?? localCategory;
  const setActiveCategory = onSelectedCategoryChange ?? setLocalCategory;
  const activePriceFilter = priceFilter ?? localPriceFilter;
  const setActivePriceFilter = onPriceFilterChange ?? setLocalPriceFilter;
  const activeMlByItem = controlledMlByItem ?? localMlByItem;
  const setActiveMlByItem = onSelectedMlByItemChange ?? setLocalMlByItem;

  const categories = useMemo(() => getMenuCategories(menuItems), [menuItems]);

  const filteredItems = useMemo(
    () =>
      filterAndSortMenu(menuItems, {
        category: activeCategory,
        onlyBestSellers,
        onlyFavorites,
        favoriteIds,
        slotFilter,
        priceFilter: activePriceFilter,
        priceSort,
        searchQuery
      }),
    [
      menuItems,
      activeCategory,
      onlyBestSellers,
      onlyFavorites,
      favoriteIds,
      slotFilter,
      activePriceFilter,
      priceSort,
      searchQuery
    ]
  );

  const handleReset = () => {
    setActiveCategory("All");
    setActivePriceFilter("all");
    setOnlyBestSellers(false);
    setOnlyFavorites(false);
    setSlotFilter("All Slots");
    setPriceSort("default");
    setSearchQuery?.("");
  };

  return (
    <div>
      {/* Search + Slot + Sort + Quick Toggles */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#C2B89F]" />
          <input
            type="search"
            aria-label="Search menu items"
            value={searchQuery}
            onChange={(e) => setSearchQuery?.(e.target.value)}
            placeholder="Search chai, sandwich, biscuits..."
            className="min-h-[42px] w-full rounded-xl border border-[#F5F0E6]/15 bg-[#121216] py-2 pr-4 pl-10 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by delivery slot"
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value)}
            className="min-h-[40px] flex-1 rounded-xl border border-[#F5F0E6]/15 bg-[#121216] px-3 py-2 text-xs font-medium text-[#F5F0E6] focus:border-[#D4AF37] focus:outline-none sm:flex-none"
          >
            <option value="All Slots">All Night Slots</option>
            {(storeSettings?.slots || []).map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort menu by price"
            value={priceSort}
            onChange={(e) => setPriceSort(e.target.value)}
            className="min-h-[40px] flex-1 rounded-xl border border-[#F5F0E6]/15 bg-[#121216] px-3 py-2 text-xs font-medium text-[#F5F0E6] focus:border-[#D4AF37] focus:outline-none sm:flex-none"
          >
            <option value="default">Sort: Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyBestSellers((v) => !v)}
            className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
              onlyBestSellers
                ? "border-[#D4AF37] bg-[#D4AF37] text-[#09090B]"
                : "border-[#F5F0E6]/15 bg-[#121216] text-[#C2B89F] hover:text-[#F5F0E6]"
            }`}
          >
            Best Sellers
          </button>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
              onlyFavorites
                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                : "border-[#F5F0E6]/15 bg-[#121216] text-[#C2B89F] hover:text-[#F5F0E6]"
            }`}
          >
            Saved ({favoriteIds.length})
          </button>
        </div>
      </div>

      {/* Category Tab Pill Glide */}
      <div className="no-scrollbar mt-5 flex overflow-x-auto pb-1">
        <TabPillGlide
          layoutGroupId={`${layoutPrefix}-category-pill`}
          ariaLabel="Filter dishes by category"
          value={activeCategory}
          onChange={setActiveCategory}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
      </div>

      {/* Price Filter Row */}
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        {[
          ["all", "All Prices"],
          ["under20", "Under ₹20"],
          ["under50", "Under ₹50"],
          ["under100", "Under ₹100"]
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActivePriceFilter(key)}
            className={`min-h-[36px] shrink-0 cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
              activePriceFilter === key
                ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F0CA65]"
                : "border-[#F5F0E6]/12 bg-[#101014] text-[#C2B89F] hover:border-[#D4AF37]/40"
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto shrink-0 pl-2 font-mono text-xs tabular-nums text-[#C2B89F]">
          {filteredItems.length} shown
        </span>
      </div>

      {/* Skeleton Handoff -> Uniform Responsive 3-Column Grid */}
      <SkeletonHandoff
        loading={loading && menuItems.length === 0}
        skeleton={<MenuGridSkeleton />}
        className="mt-7 sm:mt-8"
      >
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-[#F5F0E6]/10 bg-[#101014] py-16 text-center">
            <p className="text-sm text-[#C2B89F]">No dishes match your current filters.</p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 min-h-[40px] cursor-pointer rounded-xl border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-[#F0CA65] transition hover:bg-[#D4AF37]/10"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const mlOptions = getMlOptionsForItem(item);
              const activeMl =
                mlOptions.length > 0 ? activeMlByItem[item.id] || globalMl : null;
              const defaultVariant = item.variants?.[0]?.name || "";
              const pricing = computeMenuUnitPrice(item, {
                mlSize: activeMl,
                variantName: defaultVariant,
                addonNames: []
              });
              const cartKey = buildCartKey(item.id, {
                mlSize: pricing.mlSize,
                variantName: defaultVariant,
                addonNames: []
              });
              const lineQty = cart.find((l) => l.cartKey === cartKey)?.qty || 0;
              const soldOut = !item.isAvailable || Number(item.stockQty ?? 0) <= 0;

              return (
                <VelocityTiltStage key={item.id} maxTilt={4} className="h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#F5F0E6]/10 bg-[#101014] transition-colors hover:border-[#D4AF37]/40">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#09090B]">
                      <button
                        type="button"
                        onClick={() => onOpenDetail?.(item, activeMl)}
                        className="group block h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                      >
                        <motion.div
                          layoutId={enableSharedElement ? `dish-media-${item.id}` : undefined}
                          className="h-full w-full"
                        >
                          {item.imageUrl ? (
                            <img
                              src={withMediaSize(item.imageUrl, 680, 80)}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <FoodVisual visualKey={item.visualKey} className="h-full w-full" />
                          )}
                        </motion.div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101014]/70 via-transparent to-transparent"
                        />
                      </button>

                      <div className="absolute top-3 right-3 z-10">
                        <LiquidHeartButton
                          active={favoriteIds.includes(item.id)}
                          onToggle={() => onToggleFavorite?.(item.id)}
                          label={item.name}
                        />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <p className="text-xs font-medium text-[#C2B89F]">
                        {item.category}
                        <span aria-hidden="true"> · </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 text-[#D4AF37]" />
                          {item.prepTimeMins}m
                        </span>
                        {item.isBestSeller && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#F0CA65]">Best Seller</span>
                          </>
                        )}
                      </p>

                      <div className="mt-1.5 flex items-baseline justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.(item, activeMl)}
                          className="cursor-pointer text-left"
                        >
                          <motion.h3
                            layoutId={enableSharedElement ? `dish-title-${item.id}` : undefined}
                            className="text-base font-bold text-[#F5F0E6] transition hover:text-[#F0CA65]"
                          >
                            {item.name}
                          </motion.h3>
                        </button>
                        <span className="shrink-0 font-mono text-base font-bold tabular-nums text-[#F0CA65]">
                          {item.originalPrice &&
                            item.originalPrice > item.price &&
                            (!pricing.mlSize || pricing.mlSize === "100ml") && (
                              <span className="mr-1.5 text-xs font-normal text-[#C2B89F]/55 line-through">
                                ₹{item.originalPrice}
                              </span>
                            )}
                          ₹{pricing.unitPrice}
                        </span>
                      </div>

                      <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-[#C2B89F]">
                        {item.description}
                      </p>

                      {mlOptions.length > 0 && (
                        <div className="mt-4">
                          <TabPillGlide
                            layoutGroupId={`${layoutPrefix}-card-ml-${item.id}`}
                            variant="ml"
                            ariaLabel={`Select ml size for ${item.name}`}
                            value={activeMl}
                            onChange={(size) =>
                              setActiveMlByItem((prev) => ({ ...prev, [item.id]: size }))
                            }
                            options={mlOptions.map((o) => ({
                              value: o.size,
                              label: o.shortLabel
                            }))}
                            className="w-full"
                          />
                        </div>
                      )}

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F5F0E6]/10 pt-4">
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.(item, activeMl)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-xs font-medium text-[#C2B89F] transition hover:text-[#F0CA65]"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>

                        <ButtonToProgress
                          qty={lineQty}
                          disabled={soldOut}
                          label={soldOut ? "Sold Out" : "Add"}
                          onAdd={() =>
                            onAddLine?.(item, {
                              mlSize: pricing.mlSize,
                              variantName: defaultVariant,
                              addonNames: []
                            })
                          }
                          onIncrement={() => onUpdateQty?.(cartKey, 1)}
                          onDecrement={() => onUpdateQty?.(cartKey, -1)}
                        />
                      </div>
                    </div>
                  </article>
                </VelocityTiltStage>
              );
            })}
          </div>
        )}
      </SkeletonHandoff>

      <p className="mt-6 text-right text-xs text-[#C2B89F]/80">* +18% GST Applicable</p>
    </div>
  );
}

export { MenuCatalogGrid };

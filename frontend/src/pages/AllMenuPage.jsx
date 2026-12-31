import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { MenuCatalogGrid } from "../components/menu/MenuCatalogGrid.jsx";
import { TabPillGlide } from "../components/menu/MenuMotionPrimitives.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { ML_SIZE_LIST, buildMenuJsonLdSchema } from "../utils/menuHelpers.js";

function AllMenuPage({
  cart = [],
  searchQuery = "",
  setSearchQuery,
  favoriteIds = [],
  onToggleFavorite,
  onAddLine,
  onUpdateQty,
  onOpenDetail,
  onOpenReferral
}) {
  const { loading, menuItems, storeSettings } = useStoreBootstrap();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("category") || "All"
  );
  const [globalMl, setGlobalMl] = useState(() => {
    const ml = (searchParams.get("ml") || "100ml").toLowerCase();
    return ML_SIZE_LIST.some((m) => m.size === ml) ? ml : "100ml";
  });
  const [selectedMlByItem, setSelectedMlByItem] = useState({});
  const [priceFilter, setPriceFilter] = useState(() => {
    const f = (searchParams.get("filter") || "all").toLowerCase();
    return ["under20", "under50", "under100"].includes(f) ? f : "all";
  });

  const menuSchema = useMemo(() => buildMenuJsonLdSchema(menuItems), [menuItems]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q && q.trim() && setSearchQuery && !searchQuery) {
      setSearchQuery(q.trim());
    }
    // run on initial mount for SearchAction deep-links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const next = new URLSearchParams();
    if (selectedCategory !== "All") next.set("category", selectedCategory);
    if (globalMl !== "100ml") next.set("ml", globalMl);
    if (priceFilter !== "all") next.set("filter", priceFilter);
    if (searchQuery && searchQuery.trim()) next.set("q", searchQuery.trim());
    setSearchParams(next, { replace: true });
  }, [selectedCategory, globalMl, priceFilter, searchQuery, setSearchParams]);

  const handleGlobalMlChange = (ml) => {
    setGlobalMl(ml);
    setSelectedMlByItem({});
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F5F0E6]">
      <SeoHead
        title="Midnight Chai & Snacks Menu (100ml–500ml) | Chuskify"
        description="Browse Chuskify's complete late-night Indore menu: kulhad chai in 100ml, 250ml & 500ml flasks, sandwiches, and snacks delivered hot 10 PM–4 AM."
        keywords="chuskify menu, late night chai menu indore, 500ml chai flask indore, adrak chai price, Midnight snacks indore"
        canonicalPath="/menu"
        schema={menuSchema}
      />

      {/* Low-key Header Band */}
      <section className="relative overflow-hidden border-b border-[#D4AF37]/15 bg-[#09090B]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[10%] h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-[110px]"
        />
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C2B89F] transition hover:text-[#F0CA65]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">
                Pure Veg Kitchen
                <span aria-hidden="true"> · </span>
                {storeSettings?.openTime || "10 PM"}–{storeSettings?.closeTime || "4 AM"}
                <span aria-hidden="true"> · </span>
                {menuItems.length} Dishes
              </p>
              <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.25rem)] leading-tight font-bold text-[#F5F0E6]">
                All Midnight Menu
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[#C2B89F]">
                Select 100ml solo kulhads, 250ml tall mugs, or 500ml midnight flasks on chai and hot beverages. Prices update instantly and are verified on the server at checkout.
              </p>
            </div>

            <div className="w-full shrink-0 sm:w-auto">
              <p className="mb-1.5 text-xs font-medium text-[#C2B89F]">Default beverage pour</p>
              <TabPillGlide
                layoutGroupId="all-menu-global-ml"
                variant="ml"
                ariaLabel="Default beverage pour volume"
                value={globalMl}
                onChange={handleGlobalMlChange}
                options={ML_SIZE_LIST.map((m) => ({
                  value: m.size,
                  label: m.label
                }))}
                className="w-full sm:w-auto"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <MenuCatalogGrid
          menuItems={menuItems}
          loading={loading}
          cart={cart}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          favoriteIds={favoriteIds}
          onToggleFavorite={onToggleFavorite}
          onAddLine={onAddLine}
          onUpdateQty={onUpdateQty}
          onOpenDetail={onOpenDetail}
          storeSettings={storeSettings}
          layoutPrefix="all-menu"
          globalMl={globalMl}
          selectedCategory={selectedCategory}
          onSelectedCategoryChange={setSelectedCategory}
          priceFilter={priceFilter}
          onPriceFilterChange={setPriceFilter}
          selectedMlByItem={selectedMlByItem}
          onSelectedMlByItemChange={setSelectedMlByItem}
          enableSharedElement
        />
      </section>

      <StoreFooter onOpenReferralModal={onOpenReferral} />
    </div>
  );
}

export { AllMenuPage };

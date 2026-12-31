const FAVORITES_STORAGE_KEY = "chuskify_menu_favorites_v1";

const ML_SIZE_LIST = [
  { size: "100ml", label: "100 ml", shortLabel: "100ml", subtitle: "Solo Kulhad" },
  { size: "250ml", label: "250 ml", shortLabel: "250ml", subtitle: "Tall Mug" },
  { size: "500ml", label: "500 ml", shortLabel: "500ml", subtitle: "Midnight Flask" }
];

const NON_ML_ITEM_IDS = new Set([
  "item_itn_extra_sugar",
  "item_itn_boil_water",
  "item_itn_water_bottle"
]);

function roundTo5(value) {
  return Math.round(value / 5) * 5;
}

function normalizeMlSize(rawSize) {
  if (typeof rawSize !== "string") return null;
  const cleaned = rawSize.trim().toLowerCase().replace(/\s+/g, "");
  return ML_SIZE_LIST.some((m) => m.size === cleaned) ? cleaned : null;
}

function isMlEligibleItem(item) {
  if (!item || typeof item !== "object") return false;
  if (NON_ML_ITEM_IDS.has(String(item.id || ""))) return false;
  const cat = String(item.category || "").toLowerCase();
  const name = String(item.name || "").toLowerCase();
  if (!cat.includes("chai") && !cat.includes("beverage") && !cat.includes("drink") && !cat.includes("tea") && !cat.includes("coffee")) {
    return false;
  }
  if (name.includes("sugar") || name.includes("water") || name.includes("bottle") || name.includes("sachet")) {
    return false;
  }
  return true;
}

function getMlOptionsForItem(item) {
  if (!isMlEligibleItem(item)) return [];
  const base = Math.max(1, Number(item.price) || 0);
  const delta250 = Math.max(15, roundTo5(base * 2) - base);
  const delta500 = Math.max(35, roundTo5(base * 3.6) - base);
  return [
    { size: "100ml", label: "100 ml", shortLabel: "100ml", subtitle: "Solo Kulhad", priceDelta: 0, totalPrice: base },
    { size: "250ml", label: "250 ml", shortLabel: "250ml", subtitle: "Tall Mug", priceDelta: delta250, totalPrice: base + delta250 },
    { size: "500ml", label: "500 ml", shortLabel: "500ml", subtitle: "Midnight Flask", priceDelta: delta500, totalPrice: base + delta500 }
  ];
}

function getMlPriceDelta(item, rawSize) {
  const size = normalizeMlSize(rawSize);
  if (!size || !isMlEligibleItem(item)) {
    return { mlSize: null, priceDelta: 0 };
  }
  const matched = getMlOptionsForItem(item).find((opt) => opt.size === size);
  return matched
    ? { mlSize: matched.size, priceDelta: matched.priceDelta }
    : { mlSize: null, priceDelta: 0 };
}

function computeMenuUnitPrice(item, { mlSize = null, variantName = "", addonNames = [] } = {}) {
  const base = Number(item?.price) || 0;
  const variants = Array.isArray(item?.variants) ? item.variants : [];
  const addons = Array.isArray(item?.addons) ? item.addons : [];
  const mlInfo = getMlPriceDelta(item, mlSize);
  const variantObj = variants.find((v) => v.name === variantName);
  const addonTotal = (Array.isArray(addonNames) ? addonNames : []).reduce((acc, aName) => {
    const found = addons.find((a) => a.name === aName);
    return acc + (found ? Number(found.price) || 0 : 0);
  }, 0);
  return {
    mlSize: mlInfo.mlSize,
    mlDelta: mlInfo.priceDelta,
    variantDelta: variantObj ? Number(variantObj.priceDelta) || 0 : 0,
    addonTotal,
    unitPrice: base + mlInfo.priceDelta + (variantObj ? Number(variantObj.priceDelta) || 0 : 0) + addonTotal
  };
}

function buildCartKey(itemId, { mlSize = null, variantName = "", addonNames = [] } = {}) {
  const sortedAddons = Array.isArray(addonNames) ? [...addonNames].sort().join(",") : "";
  return `${itemId}::${mlSize || ""}::${variantName || ""}::${sortedAddons}`;
}

function withMediaSize(url, maxWidth, quality = 78) {
  if (!url || typeof url !== "string") return url;
  if (!/\/api\/media\/(slide|menu|story)\//.test(url)) return url;
  if (/[?&]w=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}w=${maxWidth}&q=${quality}`;
}

function readFavoriteIds() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeFavoriteIds(ids) {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // ignore storage errors
  }
}

function filterAndSortMenu(
  items,
  {
    category = "All",
    onlyBestSellers = false,
    onlyFavorites = false,
    favoriteIds = [],
    slotFilter = "All Slots",
    priceFilter = "all",
    priceSort = "default",
    searchQuery = ""
  } = {}
) {
  const safeItems = Array.isArray(items) ? items : [];
  const favSet = new Set(favoriteIds);
  const q = String(searchQuery || "").trim().toLowerCase();

  const filtered = safeItems.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (onlyBestSellers && !item.isBestSeller) return false;
    if (onlyFavorites && !favSet.has(item.id)) return false;
    if (
      slotFilter !== "All Slots" &&
      Array.isArray(item.slotTags) &&
      item.slotTags.length > 0 &&
      !item.slotTags.includes(slotFilter)
    ) {
      return false;
    }
    const p = Number(item.price) || 0;
    if (priceFilter === "under20" && p > 20) return false;
    if (priceFilter === "under50" && p > 50) return false;
    if (priceFilter === "under100" && p > 100) return false;
    if (q) {
      const hay = `${item.name || ""} ${item.description || ""} ${item.category || ""} ${item.sku || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (priceSort === "low") return [...filtered].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  if (priceSort === "high") return [...filtered].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  return filtered;
}

function getMenuCategories(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const cats = new Set(safeItems.map((m) => m.category).filter(Boolean));
  return ["All", ...cats];
}

function buildMenuJsonLdSchema(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const sectionMap = new Map();
  for (const item of safeItems) {
    const sectionName = item.category || "Midnight Specials";
    if (!sectionMap.has(sectionName)) sectionMap.set(sectionName, []);
    const mlOptions = getMlOptionsForItem(item);
    const offers = mlOptions.length > 0
      ? mlOptions.map((opt) => ({
          "@type": "Offer",
          name: opt.label,
          price: String(opt.totalPrice),
          priceCurrency: "INR",
          availability: item.isAvailable && item.stockQty > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock"
        }))
      : [
          {
            "@type": "Offer",
            price: String(Number(item.price) || 0),
            priceCurrency: "INR",
            availability: item.isAvailable && item.stockQty > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock"
          }
        ];
    sectionMap.get(sectionName).push({
      "@type": "MenuItem",
      name: item.name,
      description: item.description || "Freshly prepared at Chuskify Indore kitchen.",
      suitableForDiet: item.isVeg !== false ? "https://schema.org/VegetarianDiet" : undefined,
      offers: offers.length === 1 ? offers[0] : offers
    });
  }

  return {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: "Chuskify Midnight Chai & Snacks Menu",
    url: "https://www.chuskify.live/menu",
    inLanguage: "en-IN",
    hasMenuSection: [...sectionMap.entries()].map(([name, menuItems]) => ({
      "@type": "MenuSection",
      name,
      hasMenuItem: menuItems
    }))
  };
}

export {
  ML_SIZE_LIST,
  buildCartKey,
  buildMenuJsonLdSchema,
  computeMenuUnitPrice,
  filterAndSortMenu,
  getMenuCategories,
  getMlOptionsForItem,
  getMlPriceDelta,
  isMlEligibleItem,
  normalizeMlSize,
  readFavoriteIds,
  withMediaSize,
  writeFavoriteIds
};

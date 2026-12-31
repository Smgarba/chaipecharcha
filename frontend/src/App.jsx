import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { AuthModal, readSavedAuthFlow } from "./components/AuthModal.jsx";
import { BrandedLoader } from "./components/BrandLogo.jsx";
import { CartDrawer } from "./components/CartDrawer.jsx";
import { FloatingSupportChat } from "./components/FloatingSupportChat.jsx";
import { HeySipAssistant } from "./components/HeySipAssistant.jsx";
import { DishDetailDrawer } from "./components/menu/DishDetailDrawer.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { OrderStatusSidebar } from "./components/OrderStatusSidebar.jsx";
import { PushPermissionPrompt } from "./components/PushPermissionPrompt.jsx";
import { ReferralModal } from "./components/ReferralModal.jsx";
import { SeoHead } from "./components/SeoHead.jsx";
import { StoryCreatorModal } from "./components/StoryCreatorModal.jsx";
import { WalletModal } from "./components/WalletModal.jsx";
import { CommandPalette } from "./components/CommandPalette.jsx";
import { OnboardingTour, isOnboardingDone } from "./components/OnboardingTour.jsx";
import { LocationPickerModal } from "./components/LocationPickerModal.jsx";
import { VisitorTracker } from "./components/VisitorTracker.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { LocationProvider } from "./context/LocationContext.jsx";
import { ThemeProvider, useStoreBootstrap } from "./context/ThemeContext.jsx";
import { AdminDashboardPanel } from "./pages/admin/AdminDashboardPanel.jsx";
import { AdminLogin } from "./pages/AdminLogin.jsx";
import { AllMenuPage } from "./pages/AllMenuPage.jsx";
import { AreaSeoLandingPage } from "./pages/AreaSeoLandingPage.jsx";
import { CommunityAndIdeasHub } from "./pages/CommunityAndIdeasHub.jsx";
import { CustomerStorefront } from "./pages/CustomerStorefront.jsx";
import { DeliveryPartnerDashboard } from "./pages/DeliveryPartnerDashboard.jsx";
import { IppApplyPage } from "./pages/IppApplyPage.jsx";
import { IppDashboardPage } from "./pages/IppDashboardPage.jsx";
import { IppLandingPage } from "./pages/IppLandingPage.jsx";
import { IppLoginPage } from "./pages/IppLoginPage.jsx";
import { IppTermsPage } from "./pages/IppTermsPage.jsx";
import { OrderHistoryPage } from "./pages/OrderHistoryPage.jsx";
import { RefundPolicyPage } from "./pages/RefundPolicyPage.jsx";
import { RegistrationsPage } from "./pages/RegistrationsPage.jsx";
import { TermsAndConditionsPage } from "./pages/TermsAndConditionsPage.jsx";
import {
  buildCartKey,
  computeMenuUnitPrice,
  readFavoriteIds,
  writeFavoriteIds
} from "./utils/menuHelpers.js";
function AppShell() {
  const location = useLocation();
  const isStandalonePartnerRoute =
    location.pathname.startsWith("/delivery-partner") || location.pathname === "/delivery";
  const { user, refreshMe, loading: authLoading } = useAuth();
  const { loading: bootstrapLoading, menuItems } = useStoreBootstrap();
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderSidebarOpen, setOrderSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(() => {
    const saved = readSavedAuthFlow();
    return Boolean(saved?.open);
  });
  const [initialReferralCode, setInitialReferralCode] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletInitialTab, setWalletInitialTab] = useState("wallet");
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(() => readFavoriteIds());
  const [detailDish, setDetailDish] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isStandaloneShell = isStandalonePartnerRoute || isAdminRoute;

  const showToast = useCallback((msg) => {
    setToastMsg(String(msg || ""));
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(""), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleToggleFavorite = useCallback((itemId) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      writeFavoriteIds(next);
      return next;
    });
  }, []);

  const handleAddLine = useCallback((item, opts = {}) => {
    if (!item || !item.isAvailable) return;
    const variantName = opts.variantName || undefined;
    const addonNames = Array.isArray(opts.addonNames) ? opts.addonNames : [];
    const notes = opts.notes ? String(opts.notes).slice(0, 120) : undefined;
    const pricing = computeMenuUnitPrice(item, {
      mlSize: opts.mlSize || null,
      variantName,
      addonNames
    });
    const cartKey = buildCartKey(item.id, {
      mlSize: pricing.mlSize,
      variantName,
      addonNames
    });
    setCart((prev) => {
      const existing = prev.find((l) => l.cartKey === cartKey);
      if (existing) {
        return prev.map((l) =>
          l.cartKey === cartKey
            ? { ...l, qty: Math.min(25, l.qty + 1), unitPrice: pricing.unitPrice, notes: notes || l.notes }
            : l
        );
      }
      return [
        ...prev,
        {
          cartKey,
          menuItem: item,
          mlSize: pricing.mlSize || undefined,
          variantName,
          addonNames,
          unitPrice: pricing.unitPrice,
          qty: 1,
          notes
        }
      ];
    });
    const mlLabel = pricing.mlSize ? ` · ${pricing.mlSize}` : "";
    showToast(`${item.name}${mlLabel} added to bag`);
  }, [showToast]);

  const handleUpdateQty = useCallback((cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((l) => (l.cartKey === cartKey ? { ...l, qty: Math.min(25, l.qty + delta) } : l))
        .filter((l) => l.qty > 0)
    );
  }, []);

  const handleOpenDetail = useCallback((item, mlSize = null) => {
    if (!item) return;
    setDetailDish({ item, mlSize });
  }, []);
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") === "1") {
      setTourOpen(true);
    } else if (!isStandalonePartnerRoute && !location.pathname.startsWith("/admin") && !isOnboardingDone()) {
      const t = setTimeout(() => setTourOpen(true), 1800);
      return () => clearTimeout(t);
    }
    if (params.get("cmd") === "1") setCommandOpen(true);
  }, [isStandalonePartnerRoute, location.pathname]);
  useEffect(() => {
    if (user) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref && ref.trim()) {
      setInitialReferralCode(ref.trim().toUpperCase());
      setAuthModalOpen(true);
    }
  }, [user]);
  useEffect(() => {
    if (user) {
      setAuthModalOpen(false);
    }
  }, [user]);
  if (authLoading && bootstrapLoading) {
    return <BrandedLoader label="Opening Chuskify..." />;
  }
  const cartCount = cart.reduce((acc, item) => acc + item.qty, 0);
  const handleRepeatOrder = (linesOrOrder) => {
    if (Array.isArray(linesOrOrder)) {
      setCart(linesOrOrder);
      setCartOpen(true);
      return;
    }
    const order = linesOrOrder;
    const newLines = [];
    for (const item of order?.items || []) {
      const menuItem = menuItems.find((m) => m.id === item.menuItemId);
      if (!menuItem || !menuItem.isAvailable) continue;
      const addons = Array.isArray(item.addonNames) ? [...item.addonNames].sort() : [];
      const pricing = computeMenuUnitPrice(menuItem, {
        mlSize: item.mlSize || null,
        variantName: item.variantName,
        addonNames: addons
      });
      const cartKey = buildCartKey(menuItem.id, {
        mlSize: pricing.mlSize,
        variantName: item.variantName,
        addonNames: addons
      });
      newLines.push({
        cartKey,
        menuItem,
        mlSize: pricing.mlSize || undefined,
        variantName: item.variantName,
        addonNames: item.addonNames || [],
        unitPrice: pricing.unitPrice,
        qty: item.qty,
        notes: item.notes
      });
    }
    if (newLines.length > 0) {
      setCart(newLines);
      setCartOpen(true);
    }
  };
  const handleOpenStoryCreator = () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setStoryCreatorOpen(true);
  };
  return <div className={isStandaloneShell ? "min-h-screen bg-[#09090B] text-[#F5F0E6]" : "min-h-screen bg-[#09090B] pb-24 text-[#F5F0E6] lg:pb-0"}>
      <SeoHead />
      {!isStandaloneShell && <VisitorTracker />}
      {!isStandaloneShell && <Navbar
    cartCount={cartCount}
    searchQuery={searchQuery}
    onSearchChange={setSearchQuery}
    onOpenCart={() => setCartOpen(true)}
    onOpenAuth={() => setAuthModalOpen(true)}
    onOpenWallet={() => {
      setWalletInitialTab("wallet");
      setWalletOpen(true);
    }}
    onOpenStoryCreator={handleOpenStoryCreator}
    onOpenReferral={() => setReferralModalOpen(true)}
  />}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 right-4 z-[70] flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl ${
            toastMsg.toLowerCase().includes("order placed successfully")
              ? "border-emerald-400/30 bg-emerald-600 text-white"
              : "border-[#D4AF37]/35 bg-[#121216] text-[#F5F0E6]"
          }`}
        >
          {toastMsg.toLowerCase().includes("order placed successfully") && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
          )}
          <span>{toastMsg}</span>
        </div>
      )}

      <main id="main-content">
      <Routes>
        <Route
          path="/"
          element={<CustomerStorefront
            cart={cart}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onAddLine={handleAddLine}
            onUpdateQty={handleUpdateQty}
            onOpenDetail={handleOpenDetail}
            onOpenReferral={() => setReferralModalOpen(true)}
          />}
        />
        <Route
          path="/menu"
          element={<AllMenuPage
            cart={cart}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onAddLine={handleAddLine}
            onUpdateQty={handleUpdateQty}
            onOpenDetail={handleOpenDetail}
            onOpenReferral={() => setReferralModalOpen(true)}
          />}
        />
        <Route
    path="/community"
    element={<CommunityAndIdeasHub
      onOpenAuth={() => setAuthModalOpen(true)}
      onOpenStoryCreator={handleOpenStoryCreator}
    />}
  />
        <Route path="/charcha" element={<Navigate to="/community" replace />} />
        <Route path="/ideas" element={<Navigate to="/community?tab=ideas" replace />} />
        <Route path="/projects" element={<Navigate to="/community?tab=projects" replace />} />
        <Route
    path="/orders"
    element={<OrderHistoryPage
      onRepeatOrder={handleRepeatOrder}
      onOpenAuth={() => setAuthModalOpen(true)}
      onOpenRewards={() => {
        setWalletInitialTab("rewards");
        setWalletOpen(true);
      }}
    />}
  />
        <Route path="/delivery" element={<Navigate to="/delivery-partner" replace />} />
        <Route path="/delivery-partner" element={<DeliveryPartnerDashboard />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboardPanel />} />
        <Route path="/indore/vijay-nagar" element={<AreaSeoLandingPage areaKey="vijay-nagar" />} />
        <Route path="/indore/bhawarkuan" element={<AreaSeoLandingPage areaKey="bhawarkuan" />} />
        <Route path="/indore/sarafa" element={<AreaSeoLandingPage areaKey="sarafa" />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/terms" element={<TermsAndConditionsPage />} />
        <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />
        <Route path="/registrations" element={<RegistrationsPage />} />
        <Route path="/influencer-partnership" element={<IppLandingPage />} />
        <Route path="/ipptermsandcondition" element={<IppTermsPage />} />
        <Route path="/ipp/apply" element={<IppApplyPage />} />
        <Route path="/ipp/login" element={<IppLoginPage />} />
        <Route path="/ipp/dashboard" element={<IppDashboardPage initialTab="overview" />} />
        <Route path="/ipp/orders" element={<IppDashboardPage initialTab="orders" />} />
        <Route path="/ipp/earnings" element={<IppDashboardPage initialTab="earnings" />} />
        <Route path="/ipp/payouts" element={<IppDashboardPage initialTab="payouts" />} />
        <Route path="/ipp/marketing-kit" element={<IppDashboardPage initialTab="marketing-kit" />} />
        <Route path="/ipp/profile" element={<IppDashboardPage initialTab="profile" />} />
        <Route path="/admin/ipp" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </main>

      {!isStandalonePartnerRoute && (
        <>
          <OrderStatusSidebar
            open={orderSidebarOpen}
            onOpenChange={setOrderSidebarOpen}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenRewards={() => {
              setWalletInitialTab("rewards");
              setWalletOpen(true);
            }}
            onRepeatOrder={handleRepeatOrder}
            onOrderUpdated={refreshMe}
          />
          <AuthModal
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            initialReferralCode={initialReferralCode}
          />
          <WalletModal
            open={walletOpen}
            initialTab={walletInitialTab}
            onClose={() => setWalletOpen(false)}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
          <StoryCreatorModal
            open={storyCreatorOpen}
            onClose={() => setStoryCreatorOpen(false)}
          />
          <ReferralModal
            open={referralModalOpen}
            onClose={() => setReferralModalOpen(false)}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
          <DishDetailDrawer
            item={detailDish?.item || null}
            cart={cart}
            initialMlSize={detailDish?.mlSize || null}
            favorite={Boolean(detailDish?.item && favoriteIds.includes(detailDish.item.id))}
            onToggleFavorite={handleToggleFavorite}
            onClose={() => setDetailDish(null)}
            onAddLine={handleAddLine}
            onUpdateQty={handleUpdateQty}
          />
          {!isAdminRoute && (
            <CartDrawer
              cart={cart}
              setCart={setCart}
              cartOpen={cartOpen}
              setCartOpen={setCartOpen}
              onUpdateQty={handleUpdateQty}
              onOpenAuth={() => setAuthModalOpen(true)}
              onOpenWallet={() => {
                setWalletInitialTab("wallet");
                setWalletOpen(true);
              }}
              onOpenRewards={() => {
                setWalletInitialTab("rewards");
                setWalletOpen(true);
              }}
              onOpenOrderSidebar={() => setOrderSidebarOpen(true)}
              onShowToast={showToast}
            />
          )}
          {!isAdminRoute && <PushPermissionPrompt />}
          {!isAdminRoute && <FloatingSupportChat />}
          <LocationPickerModal />
        </>
      )}
      {!isStandaloneShell && (
        <HeySipAssistant
          cart={cart}
          setCart={setCart}
          setCartOpen={setCartOpen}
          setSearchQuery={setSearchQuery}
          setOrderSidebarOpen={setOrderSidebarOpen}
          onOpenWallet={(tab = "wallet") => {
            setWalletInitialTab(tab);
            setWalletOpen(true);
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        menuItems={menuItems}
        onOpenCart={() => setCartOpen(true)}
        onOpenWallet={() => {
          setWalletInitialTab("wallet");
          setWalletOpen(true);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onStartTour={() => setTourOpen(true)}
        onSelectMenuSearch={(q) => setSearchQuery(q)}
      />
      <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>;
}
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}
function App() {
  return <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <LanguageProvider>
          <AuthProvider>
            <LocationProvider>
              <ThemeProvider>
                <AppShell />
              </ThemeProvider>
            </LocationProvider>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </MotionConfig>;
}
export {
  App as default
};

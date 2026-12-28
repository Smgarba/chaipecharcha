import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthModal, readSavedAuthFlow } from "./components/AuthModal.jsx";
import { BrandedLoader } from "./components/BrandLogo.jsx";
import { FloatingSupportChat } from "./components/FloatingSupportChat.jsx";
import { HeySipAssistant } from "./components/HeySipAssistant.jsx";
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
      const variantObj = Array.isArray(menuItem.variants)
        ? menuItem.variants.find((v) => v.name === item.variantName)
        : null;
      const addonTotal = addons.reduce((acc, aName) => {
        const found = Array.isArray(menuItem.addons)
          ? menuItem.addons.find((a) => a.name === aName)
          : null;
        return acc + (found ? Number(found.price) || 0 : 0);
      }, 0);
      const liveUnitPrice =
        (Number(menuItem.price) || 0) +
        (variantObj ? Number(variantObj.priceDelta) || 0 : 0) +
        addonTotal;
      const cartKey = `${menuItem.id}::${item.variantName || ""}::${addons.join(",")}`;
      newLines.push({
        cartKey,
        menuItem,
        variantName: item.variantName,
        addonNames: item.addonNames || [],
        unitPrice: liveUnitPrice,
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
  const storefrontElement = (
    <CustomerStorefront
      cart={cart}
      setCart={setCart}
      cartOpen={cartOpen}
      setCartOpen={setCartOpen}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      onOpenAuth={() => setAuthModalOpen(true)}
      onOpenReferral={() => setReferralModalOpen(true)}
      onOpenWallet={() => {
        setWalletInitialTab("wallet");
        setWalletOpen(true);
      }}
      onOpenRewards={() => {
        setWalletInitialTab("rewards");
        setWalletOpen(true);
      }}
      onOpenOrderSidebar={() => setOrderSidebarOpen(true)}
    />
  );
  return <div className={isStandalonePartnerRoute ? "min-h-screen bg-[#09090B] text-[#F5F0E6]" : "min-h-screen bg-[#09090B] pb-24 text-[#F5F0E6] lg:pb-0"}>
      <SeoHead />
      {!isStandalonePartnerRoute && <VisitorTracker />}
      {!isStandalonePartnerRoute && <Navbar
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

      <main id="main-content">
      <Routes>
        <Route path="/" element={storefrontElement} />
        <Route path="/menu" element={storefrontElement} />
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
          <PushPermissionPrompt />
          <FloatingSupportChat />
          <LocationPickerModal />
        </>
      )}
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
  return <BrowserRouter>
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
    </BrowserRouter>;
}
export {
  App as default
};

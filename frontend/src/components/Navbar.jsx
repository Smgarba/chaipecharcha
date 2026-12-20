import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bike,
  ChevronDown,
  ChevronRight,
  Coffee,
  Coins,
  Gift,
  LogOut,
  MapPin,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useUserLocation } from "../context/LocationContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { BrandLogo } from "./BrandLogo.jsx";
import { LanguageSelector } from "./LanguageSelector.jsx";
import { NotificationBell } from "./NotificationBell.jsx";

function Navbar({
  cartCount = 0,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenAuth,
  onOpenWallet,
  onOpenStoryCreator,
  onOpenReferral,
}) {
  const { user, isAdmin, logout } = useAuth();
  const { location: userLoc, openPicker: openLocationPicker } = useUserLocation();
  const { festivalStyles } = useStoreBootstrap();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const navItems = [
    { label: "Menu", to: "/" },
    { label: "Charcha Hub", to: "/community" },
    { label: "Orders", to: "/orders" },
    { label: "Rider", to: "/delivery-partner" },
  ];

  const isActive = (to) => {
    if (to === "/") return location.pathname === "/";
    return location.pathname.startsWith(to);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (location.pathname !== "/") {
      navigate("/");
    }
    setMobileSearchOpen(false);
    const el = document.getElementById("menu-catalog");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleBagTap = () => {
    if (location.pathname !== "/") {
      navigate("/");
    }
    if (onOpenCart) {
      setTimeout(() => onOpenCart(), 30);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF7F2]/95 backdrop-blur-md dark:border-stone-800 dark:bg-stone-950/95">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3.5 sm:px-6 lg:h-16 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark + Location Pill */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="flex min-w-0 shrink-0 items-center gap-2 text-stone-900 dark:text-stone-100"
            >
              <BrandLogo className="h-7 w-7 shrink-0 text-amber-700 lg:h-8 lg:w-8 dark:text-amber-400" />
              <span className="font-display text-base font-bold tracking-tight whitespace-nowrap sm:text-lg">
                Chai Pe Charcha
              </span>
            </Link>
            <button
              type="button"
              onClick={openLocationPicker}
              title={`Delivering to ${userLoc.address || userLoc.label || userLoc.area}`}
              aria-label="Change delivery location"
              className="hidden min-w-0 max-w-[165px] items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-left text-xs font-semibold text-stone-800 transition hover:border-amber-500 sm:inline-flex dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
              <span className="truncate">{userLoc.label || userLoc.area}</span>
              <ChevronDown className="h-3 w-3 shrink-0 text-stone-400" />
            </button>
          </div>

          {/* Zone 2 (Desktop): Clean Single-Line Nav Links */}
          <nav
            className="hidden items-center gap-6 lg:flex"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "border-amber-700 text-stone-950 dark:border-amber-400 dark:text-white"
                      : "border-transparent text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1 border-b-2 py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive("/admin")
                    ? "border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-300"
                    : "border-transparent text-amber-800 hover:border-amber-400 dark:text-amber-300"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            )}
          </nav>

          {/* Zone 3: Compact Desktop Actions + Clean Mobile Quick Triggers */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop Inline Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden w-48 xl:block 2xl:w-56"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (location.pathname !== "/" && e.target.value.trim()) {
                      navigate("/");
                    }
                  }}
                  placeholder="Search chai, poha..."
                  className="w-full rounded-xl border border-stone-300/90 bg-white py-2 pr-3 pl-9 text-xs text-stone-900 transition focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
            </form>

            {/* Mobile + Tablet Search Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Search menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-stone-700 transition hover:bg-stone-200/70 xl:hidden dark:text-stone-200 dark:hover:bg-stone-800"
            >
              {mobileSearchOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Search className="h-5 w-5" />
              )}
            </button>

            {/* Wallet Coins */}
            <button
              type="button"
              onClick={onOpenWallet}
              title="Open Tapri Wallet & UPI"
              aria-label="Tapri Wallet"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 font-mono text-xs font-bold text-stone-900 transition hover:border-amber-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="tabular-nums">{user ? user.walletCoins : 0}</span>
            </button>

            {/* Live Notifications Bell */}
            <NotificationBell onOpenAuth={onOpenAuth} />

            {/* + Chai Story (Desktop header — mobile uses center bottom-nav + Story button) */}
            <button
              type="button"
              onClick={onOpenStoryCreator}
              title="Add Chai Story"
              aria-label="Create Chai Story"
              className="hidden h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-rose-500 text-white shadow-xs transition active:scale-95 lg:inline-flex"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
            </button>

            {/* Desktop Bag (mobile uses bottom nav Bag tab) */}
            {onOpenCart && (
              <button
                type="button"
                onClick={handleBagTap}
                aria-label="Open Bag"
                className="hidden h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-900 transition hover:border-amber-600 lg:inline-flex dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              >
                <ShoppingBag className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span className="tabular-nums">{cartCount}</span>
              </button>
            )}

            {/* Desktop Auth / Profile */}
            {user ? (
              <div className="hidden items-center gap-1.5 lg:flex">
                <Link
                  to="/community?tab=footprint"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-800 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                >
                  <User className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                  <span className="max-w-[110px] truncate">{user.username}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className={`hidden h-10 items-center px-4 text-xs font-semibold whitespace-nowrap shrink-0 lg:inline-flex ${festivalStyles.primaryBtn}`}
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Mobile compact location bar (below main row only on phones <640px) */}
        <button
          type="button"
          onClick={openLocationPicker}
          className="flex w-full items-center justify-between gap-2 border-t border-stone-200/70 bg-white/80 px-3.5 py-1.5 text-left text-[11px] font-semibold text-stone-800 sm:hidden dark:border-stone-800 dark:bg-stone-900/80 dark:text-stone-100"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="text-stone-500 dark:text-stone-400">Location:</span>
            <span className="truncate">{userLoc.label || userLoc.area}</span>
          </span>
          <span className="shrink-0 font-bold text-amber-800 dark:text-amber-400">Change</span>
        </button>

        {/* Slide-down Mobile / Tablet Search Bar */}
        {mobileSearchOpen && (
          <div className="border-t border-stone-200/80 bg-[#FAF7F2] px-3.5 py-2.5 xl:hidden dark:border-stone-800 dark:bg-stone-950">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-stone-400" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (location.pathname !== "/" && e.target.value.trim()) {
                      navigate("/");
                    }
                  }}
                  placeholder="Search kulhad chai, bun maska, poha..."
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-9 text-sm text-stone-900 focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>
              <button
                type="submit"
                className="h-10 rounded-xl bg-stone-900 px-4 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
              >
                Go
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-stone-200/90 bg-[#FAF7F2]/95 backdrop-blur-md pb-safe lg:hidden dark:border-stone-800 dark:bg-stone-950/95"
      >
        <div className="mx-auto grid h-15 max-w-lg grid-cols-5 items-center">
          <Link
            to="/"
            onClick={() => setMoreSheetOpen(false)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive("/")
                ? "text-amber-800 dark:text-amber-400"
                : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            <Coffee className={`h-5 w-5 ${isActive("/") ? "stroke-[2.4]" : ""}`} />
            <span>Menu</span>
          </Link>

          <Link
            to="/community"
            onClick={() => setMoreSheetOpen(false)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive("/community")
                ? "text-amber-800 dark:text-amber-400"
                : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            <Sparkles
              className={`h-5 w-5 ${isActive("/community") ? "stroke-[2.4]" : ""}`}
            />
            <span>Charcha</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setMoreSheetOpen(false);
              if (onOpenStoryCreator) onOpenStoryCreator();
            }}
            aria-label="Add Chai Story"
            className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-amber-800 transition-transform active:scale-95 dark:text-amber-400"
          >
            <span className="-mt-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-600 via-orange-500 to-rose-500 text-white shadow-lg ring-4 ring-[#FAF7F2] dark:ring-stone-950">
              <Plus className="h-6 w-6 stroke-[2.6]" />
            </span>
            <span className="leading-none">Story</span>
          </button>

          <Link
            to="/orders"
            onClick={() => setMoreSheetOpen(false)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isActive("/orders")
                ? "text-amber-800 dark:text-amber-400"
                : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            <ReceiptText
              className={`h-5 w-5 ${isActive("/orders") ? "stroke-[2.4]" : ""}`}
            />
            <span>Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              moreSheetOpen
                ? "text-amber-800 dark:text-amber-400"
                : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Action Sheet (Profile, Referrals, Rider, Admin) */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-stone-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-stone-200 bg-[#FAF7F2] px-4 pt-2 pb-6 shadow-2xl pb-safe dark:border-stone-800 dark:bg-stone-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto my-2 h-1.5 w-10 rounded-full bg-stone-300 dark:bg-stone-700" />

            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
                  {user ? user.fullName : "Chai Pe Charcha"}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {user ? user.email : "Sign in for Wallet Coins & Charcha Hub"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-950">
              {user ? (
                <Link
                  to="/community?tab=footprint"
                  onClick={() => setMoreSheetOpen(false)}
                  className="flex min-h-[48px] items-center justify-between px-4 py-3 text-sm font-medium text-stone-900 dark:text-stone-100"
                >
                  <span className="flex items-center gap-3">
                    <User className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                    My Profile &amp; Activity
                  </span>
                  <ChevronRight className="h-4 w-4 text-stone-400" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMoreSheetOpen(false);
                    onOpenAuth();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-amber-800 dark:text-amber-300"
                >
                  <span className="flex items-center gap-3">
                    <User className="h-4 w-4" />
                    Sign In / Create @chaipecharcha.in ID
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}

              {onOpenCart && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreSheetOpen(false);
                    handleBagTap();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-stone-900 dark:text-stone-100"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingBag className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                    Your Tapri Bag ({cartCount} {cartCount === 1 ? "item" : "items"})
                  </span>
                  <ChevronRight className="h-4 w-4 text-stone-400" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  onOpenWallet();
                }}
                className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-stone-900 dark:text-stone-100"
              >
                <span className="flex items-center gap-3">
                  <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Tapri Wallet ({user ? user.walletCoins : 0} Coins)
                </span>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  onOpenReferral();
                }}
                className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-stone-900 dark:text-stone-100"
              >
                <span className="flex items-center gap-3">
                  <Gift className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  Refer Friends (Earn 40 Coins)
                </span>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>

              <Link
                to="/influencer-partnership"
                onClick={() => setMoreSheetOpen(false)}
                className="flex min-h-[48px] items-center justify-between px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-300"
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  Influencer Partnership (IPP)
                </span>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </Link>

              <Link
                to="/delivery-partner"
                onClick={() => setMoreSheetOpen(false)}
                className="flex min-h-[48px] items-center justify-between px-4 py-3 text-sm font-medium text-stone-900 dark:text-stone-100"
              >
                <span className="flex items-center gap-3">
                  <Bike className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  Delivery Partner Portal
                </span>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </Link>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-medium text-stone-900 dark:text-stone-100">Language</span>
                <LanguageSelector />
              </div>

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMoreSheetOpen(false)}
                  className="flex min-h-[48px] items-center justify-between px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-300"
                >
                  <span className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4" />
                    Admin Operations Dashboard
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {user && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMoreSheetOpen(false);
                }}
                className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-red-700 dark:border-stone-700 dark:bg-stone-950 dark:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export { Navbar };

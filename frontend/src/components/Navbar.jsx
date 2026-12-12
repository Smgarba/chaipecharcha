import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Coins,
  Gift,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { BrandLogo } from "./BrandLogo.jsx";
function Navbar({
  cartCount = 0,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenAuth,
  onOpenWallet,
  onOpenStoryCreator,
  onOpenReferral
}) {
  const { user, isAdmin, logout } = useAuth();
  const { festivalTheme, festivalStyles } = useStoreBootstrap();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = [
    { label: "Menu", to: "/" },
    { label: "Charcha Hub", to: "/community" },
    { label: "Orders", to: "/orders" },
    { label: "Rider", to: "/delivery-partner" }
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
    const el = document.getElementById("menu-catalog");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };
  return <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF7F2]/95 backdrop-blur-md dark:border-stone-800 dark:bg-stone-950/95">
      {festivalTheme.presetKey !== "default" && <div className={`px-4 py-1.5 text-center text-xs font-medium ${festivalStyles.bannerBar}`}>
          {festivalTheme.motifLabel ? `${festivalTheme.motifLabel} \xB7 ` : ""}
          {festivalTheme.taglineBanner}
        </div>}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {
    /* Left: Brand */
  }
        <Link to="/" className="flex shrink-0 items-center gap-2 text-stone-900 dark:text-stone-100">
          <BrandLogo className="h-8 w-8 text-amber-700 dark:text-amber-400" />
          <div className="leading-tight">
            <span className="block font-display text-sm font-bold tracking-tight whitespace-nowrap sm:text-base">
              CHAI PE CHARCHA
            </span>
            <span className="block font-mono text-[9px] tracking-widest text-stone-500 uppercase dark:text-stone-400">
              Powered by ITN
            </span>
          </div>
        </Link>

        {
    /* Center: Global Dish Search */
  }
        <form onSubmit={handleSearchSubmit} className="hidden max-w-xs flex-1 md:flex lg:max-w-sm">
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
    placeholder="Search chai, poha, bun maska..."
    className="w-full rounded-xl border border-stone-300/90 bg-white py-2 pr-3 pl-9 text-xs text-stone-900 shadow-2xs transition focus:border-amber-600 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
  />
          </div>
        </form>

        {
    /* Nav Links */
  }
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => <Link
    key={item.to}
    to={item.to}
    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${isActive(item.to) ? "bg-stone-900 text-stone-50 dark:bg-amber-500 dark:text-stone-950" : "text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800"}`}
  >
              {item.label}
            </Link>)}
          {isAdmin && <Link
    to="/admin"
    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${isActive("/admin") ? "bg-amber-700 text-white" : "text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-stone-800"}`}
  >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>}
        </nav>

        {
    /* Right Utility Icons: Wallet, IG + Story, Free Referral, Bag, Auth */
  }
        <div className="flex shrink-0 items-center gap-1.5">
          {
    /* Free Referral Gift Trigger */
  }
          <button
    type="button"
    onClick={onOpenReferral}
    title="Free Chai Referral (2 Friends = 40 Coins)"
    aria-label="Free Chai Referral"
    className="hidden items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 sm:inline-flex dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
  >
            <Gift className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Refer</span>
          </button>

          {
    /* Real-Time Wallet Coins Pill */
  }
          <button
    type="button"
    onClick={onOpenWallet}
    title="Open Tapri Wallet & UPI"
    aria-label="Tapri Wallet"
    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
  >
            <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span className="tabular-nums">{user ? user.walletCoins : 0}</span>
          </button>

          {
    /* Instagram-style + Create Story Icon (Top Right) */
  }
          <button
    type="button"
    onClick={onOpenStoryCreator}
    title="Add Chai Story (+)"
    aria-label="Create Chai Story"
    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-300 bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white shadow-xs transition hover:scale-105"
  >
            <Plus className="h-4 w-4 stroke-[2.6]" />
          </button>

          {onOpenCart && <button
    type="button"
    onClick={onOpenCart}
    aria-label="Open Bag"
    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 shadow-2xs transition hover:border-amber-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
  >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span className="tabular-nums">{cartCount}</span>
            </button>}

          {user ? <div className="hidden items-center gap-1.5 sm:flex">
              <Link
    to="/community?tab=footprint"
    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200"
  >
                <User className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                <span className="max-w-[115px] truncate">{user.username}</span>
              </Link>
              <button
    type="button"
    onClick={() => logout()}
    title="Sign Out"
    className="rounded-xl border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
  >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div> : <button
    type="button"
    onClick={onOpenAuth}
    className={`hidden px-3 py-1.5 text-xs font-semibold whitespace-nowrap sm:inline-flex ${festivalStyles.primaryBtn}`}
  >
              Sign In
            </button>}

          <button
    type="button"
    onClick={() => setMobileOpen((v) => !v)}
    className="rounded-xl border border-stone-200 p-1.5 text-stone-700 lg:hidden dark:border-stone-800 dark:text-stone-200"
    aria-label="Toggle Menu"
  >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && <div className="border-t border-stone-200 bg-[#FAF7F2] px-4 py-3 lg:hidden dark:border-stone-800 dark:bg-stone-950">
          <form onSubmit={handleSearchSubmit} className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
              <input
    type="search"
    value={searchQuery}
    onChange={(e) => {
      onSearchChange(e.target.value);
      if (location.pathname !== "/" && e.target.value.trim()) navigate("/");
    }}
    placeholder="Search dishes..."
    className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-xs dark:border-stone-700 dark:bg-stone-900"
  />
            </div>
          </form>

          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => <Link
    key={item.to}
    to={item.to}
    onClick={() => setMobileOpen(false)}
    className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive(item.to) ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "text-stone-800 dark:text-stone-200"}`}
  >
                {item.label}
              </Link>)}
            <button
    type="button"
    onClick={() => {
      setMobileOpen(false);
      onOpenReferral();
    }}
    className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-amber-800 dark:text-amber-300"
  >
              <Gift className="h-4 w-4" />
              Free Chai Referral (Earn 40 Coins)
            </button>
            {isAdmin && <Link
    to="/admin"
    onClick={() => setMobileOpen(false)}
    className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-300"
  >
                Admin Ops Dashboard
              </Link>}
            <div className="mt-2 border-t border-stone-200 pt-2 dark:border-stone-800">
              {user ? <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-stone-700 dark:text-stone-300">{user.email}</span>
                  <button
    type="button"
    onClick={() => {
      logout();
      setMobileOpen(false);
    }}
    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
  >
                    Sign Out
                  </button>
                </div> : <button
    type="button"
    onClick={() => {
      setMobileOpen(false);
      onOpenAuth();
    }}
    className="w-full rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
                  Sign In / Create @chaipecharcha.in ID
                </button>}
            </div>
          </div>
        </div>}
    </header>;
}
export {
  Navbar
};

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bike,
  Compass,
  Globe,
  Home,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  Wallet,
  X
} from "lucide-react";
import { SUPPORTED_CURRENCY_LOCALES, useDisplayLocale } from "../utils/localeFormat.js";

export function CommandPalette({
  open,
  onClose,
  menuItems = [],
  onOpenCart,
  onOpenWallet,
  onOpenAuth,
  onStartTour,
  onSelectMenuSearch
}) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { currencyCode, setCurrency, formatMoney } = useDisplayLocale();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const actions = useMemo(() => {
    const base = [
      { id: "nav-home", group: "Navigate", label: "Home / Storefront", hint: "/", icon: Home, run: () => navigate("/") },
      { id: "nav-menu", group: "Navigate", label: "Browse Full Menu", hint: "/menu", icon: UtensilsCrossed, run: () => navigate("/menu") },
      { id: "nav-orders", group: "Navigate", label: "My Orders & Tracking", hint: "/orders", icon: ShoppingBag, run: () => navigate("/orders") },
      { id: "nav-community", group: "Navigate", label: "Community & Ideas Hub", hint: "/community", icon: Sparkles, run: () => navigate("/community") },
      { id: "nav-partner", group: "Navigate", label: "Delivery Partner Portal", hint: "/delivery-partner", icon: Bike, run: () => navigate("/delivery-partner") },
      { id: "nav-admin", group: "Navigate", label: "Admin Dashboard", hint: "/admin", icon: ShieldCheck, run: () => navigate("/admin") },
      { id: "nav-prod", group: "Navigate", label: "Production & Security Center (30 Features)", hint: "/admin?tab=production", icon: ShieldCheck, run: () => navigate("/admin?tab=production") },
      { id: "act-cart", group: "Quick Actions", label: "Open Bag / Checkout", hint: "Cart", icon: ShoppingBag, run: () => onOpenCart?.() },
      { id: "act-wallet", group: "Quick Actions", label: "Open Wallet & Logged-In Devices", hint: "Security", icon: Wallet, run: () => onOpenWallet?.() },
      { id: "act-auth", group: "Quick Actions", label: "Sign In / Register", hint: "Account", icon: ShieldCheck, run: () => onOpenAuth?.() },
      { id: "act-tour", group: "Quick Actions", label: "Start Guided App Tour", hint: "Onboarding", icon: Compass, run: () => onStartTour?.() }
    ];
    const currencies = SUPPORTED_CURRENCY_LOCALES.map((loc) => ({
      id: `cur-${loc.code}`,
      group: "Currency & Date Format",
      label: `${loc.label}${currencyCode === loc.code ? " (Active)" : ""}`,
      hint: loc.code,
      icon: Globe,
      run: () => setCurrency(loc.code)
    }));
    const dishes = (menuItems || []).slice(0, 40).map((item) => ({
      id: `dish-${item.id}`,
      group: "Menu Items",
      label: item.name,
      hint: formatMoney(item.price),
      icon: UtensilsCrossed,
      run: () => {
        onSelectMenuSearch?.(item.name);
        navigate("/menu");
      }
    }));
    return [...base, ...currencies, ...dishes];
  }, [menuItems, currencyCode, navigate, onOpenCart, onOpenWallet, onOpenAuth, onStartTour, onSelectMenuSearch, setCurrency, formatMoney]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        String(a.hint || "").toLowerCase().includes(q)
    ).slice(0, 18);
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/75 px-3 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-amber-500/40 bg-[#0D0D10] text-[#F5F0E6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-amber-500/20 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-amber-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search menu, pages, currency, tour, security..."
            className="w-full bg-transparent text-sm text-[#F5F0E6] placeholder-stone-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-amber-300"
            aria-label="Close Command Palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-stone-400">No matching commands or dishes found.</p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                    active
                      ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                      : "text-stone-300 hover:bg-stone-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-amber-300" : "text-stone-500"}`} />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-stone-400">{item.hint}</span>
                </button>
              );
            })
          )}
        </div>
        <div className="flex items-center justify-between border-t border-amber-500/15 bg-black/40 px-4 py-2 text-[10px] text-stone-400">
          <span>Use ↑ ↓ to navigate · Enter to open · Esc to close</span>
          <span className="font-semibold text-amber-300">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}

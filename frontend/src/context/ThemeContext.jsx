import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest, getSocket } from "../services/api.js";
import { useAuth } from "./AuthContext.jsx";
function getFestivalStyleTokens(theme) {
  const variant = theme.buttonVariant || "tapri-3d";
  const tone = theme.accentTone || "amber";
  if (tone === "christmas" || theme.presetKey === "christmas") {
    return {
      pageCanvas: "bg-[#041812] text-emerald-50",
      primaryBtn:
        "chuskify-btn-3d rounded-xl border border-emerald-300/35 bg-gradient-to-b from-emerald-500 to-emerald-700 text-white hover:from-emerald-400 hover:to-emerald-600",
      secondaryBtn:
        "rounded-xl border border-emerald-400/25 bg-[#0B231C]/90 text-emerald-50 shadow-[0_4px_14px_-4px_rgba(0,0,0,0.45)] transition hover:border-amber-300/50 hover:bg-[#113128]",
      cardFrame:
        "card-3d-surface rounded-2xl border border-emerald-500/25 bg-[#0B1F1A]/95 text-emerald-50 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)]",
      heroBackdrop:
        "bg-[#06231C] text-white ring-1 ring-amber-200/25 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.68)]",
      bannerBar:
        "border-b border-amber-300/25 bg-gradient-to-r from-[#041812] via-[#0B3227] to-[#041812] text-amber-100",
      badgeChip:
        "border border-amber-300/35 bg-[#102C24] text-amber-200",
      activeUsersBar:
        "border border-amber-200/20 bg-gradient-to-r from-[#06231C] via-[#0B241D] to-[#06231C] text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)]",
      dishSurface:
        "card-3d-surface rounded-2xl border border-emerald-500/20 bg-[#0B1F1A] text-emerald-50 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)] hover:border-amber-300/40"
    };
  }
  if (tone === "newyear2027" || theme.presetKey === "newyear2027") {
    return {
      pageCanvas: "bg-[#06091A] text-amber-50",
      primaryBtn:
        "btn-3d-bevel rounded-xl border border-amber-200/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 font-bold text-[#090D24] hover:from-amber-200 hover:to-amber-500",
      secondaryBtn:
        "rounded-xl border border-amber-300/30 bg-[#0D1330]/90 text-amber-50 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.55)] transition hover:border-emerald-300/50 hover:bg-[#141C44]",
      cardFrame:
        "card-3d-surface rounded-2xl border border-amber-300/25 bg-[#0C122B]/95 text-amber-50 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.65)]",
      heroBackdrop:
        "bg-[#090F28] text-white ring-1 ring-amber-300/35 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.72)]",
      bannerBar:
        "border-b border-amber-300/30 bg-gradient-to-r from-[#070B1E] via-[#1B2250] to-[#070B1E] text-amber-100",
      badgeChip:
        "border border-amber-300/40 bg-[#141B40] text-amber-200",
      activeUsersBar:
        "border border-amber-300/25 bg-gradient-to-r from-[#0A0F26] via-[#131B42] to-[#0A0F26] text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)]",
      dishSurface:
        "card-3d-surface rounded-2xl border border-amber-300/20 bg-[#0C122B] text-amber-50 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.6)] hover:border-amber-300/50"
    };
  }
  if (variant === "royal-bevel" || tone === "saffron") {
    return {
      pageCanvas: "bg-[#120D08] text-amber-50",
      primaryBtn:
        "btn-3d-bevel rounded-xl border border-amber-200/60 bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 font-bold text-stone-950",
      secondaryBtn:
        "rounded-xl border border-amber-500/30 bg-stone-900/90 text-amber-100 transition hover:border-amber-400/60 hover:bg-stone-800",
      cardFrame:
        "card-3d-surface rounded-2xl border border-amber-500/25 bg-[#1C140C] text-amber-50 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.5)]",
      heroBackdrop:
        "bg-[#1C1208] text-amber-50 ring-1 ring-amber-400/30 shadow-[0_24px_52px_-16px_rgba(0,0,0,0.6)]",
      bannerBar:
        "border-b border-amber-400/25 bg-gradient-to-r from-[#231507] via-[#78350F] to-[#231507] text-amber-100",
      badgeChip:
        "border border-amber-400/35 bg-amber-950/70 text-amber-200",
      activeUsersBar:
        "border border-amber-500/25 bg-gradient-to-r from-[#1A120A] via-[#26190C] to-[#1A120A] text-amber-50 shadow-[0_14px_32px_-12px_rgba(0,0,0,0.45)]",
      dishSurface:
        "card-3d-surface rounded-2xl border border-amber-500/20 bg-[#1B130C] text-amber-50 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] hover:border-amber-400/45"
    };
  }
  if (variant === "festive-pill" || tone === "magenta") {
    return {
      pageCanvas: "bg-[#FAF6FB] text-stone-900 dark:bg-stone-950 dark:text-stone-100",
      primaryBtn:
        "btn-3d-bevel rounded-xl border border-pink-300/40 bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-500 text-white",
      secondaryBtn:
        "rounded-xl border border-fuchsia-300/80 bg-white text-fuchsia-900 transition hover:bg-fuchsia-50 dark:border-fuchsia-800 dark:bg-stone-900 dark:text-fuchsia-100",
      cardFrame:
        "card-3d-surface rounded-2xl border border-fuchsia-200/80 bg-white shadow-[0_14px_30px_-12px_rgba(192,38,211,0.16)] dark:border-fuchsia-900/60 dark:bg-stone-900",
      heroBackdrop:
        "bg-[#2D0F38] text-white ring-1 ring-fuchsia-400/25 shadow-[0_24px_48px_-16px_rgba(112,26,117,0.4)]",
      bannerBar:
        "border-b border-fuchsia-300/30 bg-gradient-to-r from-fuchsia-800 via-pink-700 to-orange-600 text-white",
      badgeChip:
        "border border-fuchsia-300 bg-fuchsia-50 text-fuchsia-900 dark:border-fuchsia-800 dark:bg-fuchsia-950 dark:text-fuchsia-200",
      activeUsersBar:
        "border border-fuchsia-200/80 bg-white text-stone-900 shadow-[0_12px_28px_-12px_rgba(192,38,211,0.16)] dark:border-fuchsia-900/60 dark:bg-stone-900 dark:text-white",
      dishSurface:
        "card-3d-surface rounded-2xl border border-fuchsia-200/75 bg-white shadow-[0_14px_28px_-14px_rgba(192,38,211,0.18)] hover:border-fuchsia-400 dark:border-fuchsia-900/60 dark:bg-stone-900"
    };
  }
  if (variant === "frost-glass" || tone === "teal") {
    return {
      pageCanvas: "bg-[#06141A] text-cyan-50",
      primaryBtn:
        "btn-3d-bevel rounded-xl border border-cyan-300/35 bg-gradient-to-b from-teal-500 to-cyan-700 text-white",
      secondaryBtn:
        "rounded-xl border border-cyan-400/25 bg-[#0C252E]/90 text-cyan-50 transition hover:border-cyan-300/50 hover:bg-[#10323E]",
      cardFrame:
        "card-3d-surface rounded-2xl border border-cyan-500/20 bg-[#0A1E26] text-cyan-50 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.5)]",
      heroBackdrop:
        "bg-[#071D26] text-cyan-50 ring-1 ring-cyan-400/25 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.55)]",
      bannerBar:
        "border-b border-cyan-400/25 bg-gradient-to-r from-[#061C24] via-teal-800 to-[#061C24] text-cyan-100",
      badgeChip:
        "border border-cyan-400/30 bg-cyan-950/70 text-cyan-200",
      activeUsersBar:
        "border border-cyan-400/20 bg-gradient-to-r from-[#071E26] via-[#0B2A35] to-[#071E26] text-white shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)]",
      dishSurface:
        "card-3d-surface rounded-2xl border border-cyan-500/20 bg-[#0A1E26] text-cyan-50 shadow-[0_14px_28px_-14px_rgba(0,0,0,0.5)] hover:border-cyan-300/40"
    };
  }
  if (tone === "crimson") {
    return {
      pageCanvas: "bg-[#FAF6F4] text-stone-900 dark:bg-stone-950 dark:text-stone-100",
      primaryBtn:
        "btn-3d-bevel rounded-xl border border-rose-300/40 bg-gradient-to-b from-rose-700 to-rose-900 text-white",
      secondaryBtn:
        "rounded-xl border border-stone-300 bg-white text-stone-900 transition hover:border-rose-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100",
      cardFrame:
        "card-3d-surface rounded-2xl border border-rose-200/75 bg-white shadow-[0_14px_28px_-14px_rgba(136,19,55,0.16)] dark:border-rose-900/50 dark:bg-stone-900",
      heroBackdrop:
        "bg-[#260E14] text-rose-50 ring-1 ring-rose-400/20 shadow-[0_24px_48px_-16px_rgba(76,5,25,0.45)]",
      bannerBar:
        "border-b border-rose-400/25 bg-gradient-to-r from-[#3B0D18] via-[#6B1A2A] to-[#3B0D18] text-rose-100",
      badgeChip:
        "border border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200",
      activeUsersBar:
        "border border-rose-200/70 bg-white text-stone-900 shadow-[0_12px_26px_-12px_rgba(136,19,55,0.14)] dark:border-rose-900/50 dark:bg-stone-900 dark:text-white",
      dishSurface:
        "card-3d-surface rounded-2xl border border-stone-200 bg-white shadow-[0_14px_28px_-14px_rgba(28,25,23,0.16)] hover:border-rose-400 dark:border-stone-800 dark:bg-stone-900"
    };
  }
  if (tone === "emerald") {
    return {
      pageCanvas: "bg-[#F5FAF7] text-slate-900 dark:bg-[#041812] dark:text-emerald-50",
      primaryBtn:
        "chuskify-btn-3d rounded-xl border border-emerald-300/35 bg-gradient-to-b from-emerald-600 to-emerald-800 text-white",
      secondaryBtn:
        "rounded-xl border border-emerald-300/80 bg-white text-emerald-950 transition hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#0B231C] dark:text-emerald-100",
      cardFrame:
        "card-3d-surface rounded-2xl border border-emerald-200/80 bg-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.16)] dark:border-emerald-800/60 dark:bg-[#0B1F1A]",
      heroBackdrop:
        "bg-[#06231C] text-white ring-1 ring-emerald-400/25 shadow-[0_24px_48px_-16px_rgba(6,35,28,0.45)]",
      bannerBar:
        "border-b border-emerald-400/25 bg-gradient-to-r from-[#06231C] via-[#0E3F31] to-[#06231C] text-emerald-100",
      badgeChip:
        "border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
      activeUsersBar:
        "border border-emerald-200/80 bg-white text-slate-900 shadow-[0_12px_28px_-12px_rgba(5,150,105,0.14)] dark:border-emerald-800/50 dark:bg-[#0B1F1A] dark:text-white",
      dishSurface:
        "card-3d-surface rounded-2xl border border-emerald-200/75 bg-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.15)] hover:border-emerald-400 dark:border-emerald-800/50 dark:bg-[#0B1F1A]"
    };
  }
  return {
    pageCanvas: "bg-[#09090B] text-[#F5F0E6]",
    primaryBtn:
      "chuskify-btn-3d rounded-xl border border-[#F0CA65]/55 bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] font-bold text-[#09090B] hover:from-[#F6D782] hover:to-[#C99B28]",
    secondaryBtn:
      "rounded-xl border border-[#D4AF37]/28 bg-[#121216] text-[#F5F0E6] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.6)] transition hover:border-[#D4AF37]/65 hover:bg-[#19191F]",
    cardFrame:
      "card-3d-surface rounded-2xl border border-[#D4AF37]/22 bg-[#111114] text-[#F5F0E6] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.72)]",
    heroBackdrop:
      "bg-[#0D0D10] text-[#F5F0E6] ring-1 ring-[#D4AF37]/30 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.8)]",
    bannerBar:
      "border-b border-[#D4AF37]/25 bg-gradient-to-r from-[#09090B] via-[#1B170D] to-[#09090B] text-[#F0CA65]",
    badgeChip:
      "border border-[#D4AF37]/35 bg-[#1B170D] text-[#F0CA65]",
    activeUsersBar:
      "border border-[#D4AF37]/22 bg-gradient-to-r from-[#0F0F13] via-[#161410] to-[#0F0F13] text-[#F5F0E6] shadow-[0_16px_34px_-14px_rgba(0,0,0,0.72)]",
    dishSurface:
      "card-3d-surface rounded-2xl border border-[#D4AF37]/18 bg-[#111114] text-[#F5F0E6] shadow-[0_16px_32px_-14px_rgba(0,0,0,0.68)] hover:border-[#D4AF37]/50"
  };
}
const DEFAULT_SETTINGS = {
  isKitchenOpen: true,
  isPaused: false,
  pauseReason: "",
  openTime: "22:00",
  closeTime: "04:00",
  minOrderSubtotal: 120,
  deliveryFee: 20,
  freeDeliveryAbove: 299,
  upiVpa: "indori.teanight@upi",
  upiPayeeName: "chuskify",
  serviceAreas: ["Vijay Nagar", "Bhawarkuan", "Sarafa", "Palasia", "LIG", "Geeta Bhawan"],
  slots: ["22:00 - 23:00", "23:00 - 00:00", "00:00 - 01:00", "01:00 - 02:00", "02:00 - 03:00", "03:00 - 04:00"],
  socialLinks: []
};
const DEFAULT_THEME = {
  presetKey: "default",
  name: "Obsidian Black & Premium Gold",
  taglineBanner: "Hot Kulhad Chai & Late-Night Snacks across Indore (10 PM \u2013 4 AM)",
  greetingText: "Sirf Charcha Nahi, Ab Kuch Karna Hai!",
  accentTone: "gold",
  surfaceMode: "night-tapri",
  buttonVariant: "royal-bevel",
  motifLabel: "Obsidian Black \xB7 Champagne Gold"
};
const ThemeContext = createContext(null);
function ThemeProvider({ children }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [storeSettings, setStoreSettings] = useState(DEFAULT_SETTINGS);
  const [festivalTheme, setFestivalTheme] = useState(DEFAULT_THEME);
  const [festivalPresets, setFestivalPresets] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [stories, setStories] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]);
  const [musicLibrary, setMusicLibrary] = useState([]);
  const [banners, setBanners] = useState([]);
  const [publicCoupons, setPublicCoupons] = useState([]);
  const [professionalFields, setProfessionalFields] = useState([]);
  const [userStats, setUserStats] = useState({ totalUsers: 0, activeUsersNow: 1 });
  const bootstrapInFlightRef = useRef(null);
  const lastBootstrapAtRef = useRef(0);
  const lastUserIdRef = useRef(undefined);
  const reloadBootstrap = useCallback(async (force = false) => {
    if (bootstrapInFlightRef.current) {
      return bootstrapInFlightRef.current;
    }
    if (!force && lastBootstrapAtRef.current > 0 && Date.now() - lastBootstrapAtRef.current < 8e3) {
      return;
    }
    const reqPromise = (async () => {
      try {
        const data = await apiRequest("/api/bootstrap");
        lastBootstrapAtRef.current = Date.now();
        if (data?.storeSettings) setStoreSettings(data.storeSettings);
        if (data?.festivalTheme) setFestivalTheme(data.festivalTheme);
        if (Array.isArray(data?.festivalPresets)) setFestivalPresets(data.festivalPresets);
        if (Array.isArray(data?.menuItems)) setMenuItems(data.menuItems);
        if (Array.isArray(data?.stories)) setStories(data.stories);
        if (Array.isArray(data?.heroSlides)) setHeroSlides(data.heroSlides);
        if (Array.isArray(data?.musicLibrary)) setMusicLibrary(data.musicLibrary);
        if (Array.isArray(data?.banners)) setBanners(data.banners);
        if (Array.isArray(data?.publicCoupons)) setPublicCoupons(data.publicCoupons);
        if (Array.isArray(data?.professionalFields)) setProfessionalFields(data.professionalFields);
        if (data?.userStats) setUserStats(data.userStats);
      } catch (err) {
        console.warn("Store bootstrap skipped/failed:", err instanceof Error ? err.message : err);
      } finally {
        bootstrapInFlightRef.current = null;
        setLoading(false);
      }
    })();
    bootstrapInFlightRef.current = reqPromise;
    return reqPromise;
  }, []);
  useEffect(() => {
    const isInitial = lastUserIdRef.current === undefined;
    const userChanged = lastUserIdRef.current !== user?.id;
    lastUserIdRef.current = user?.id;
    if (isInitial) {
      reloadBootstrap(true);
    } else if (userChanged && user?.id) {
      reloadBootstrap(false);
    }
  }, [user?.id, reloadBootstrap]);
  useEffect(() => {
    let disposed = false;
    let socket = null;
    const onTheme = (payload) => {
      if (payload?.festivalTheme) setFestivalTheme(payload.festivalTheme);
    };
    const onStore = (payload) => {
      if (payload?.storeSettings) setStoreSettings(payload.storeSettings);
    };
    const onMenu = (payload) => {
      if (Array.isArray(payload?.menuItems)) setMenuItems(payload.menuItems);
    };
    const onStories = (payload) => {
      if (Array.isArray(payload?.stories)) setStories(payload.stories);
    };
    const onSlides = (payload) => {
      if (Array.isArray(payload?.heroSlides)) setHeroSlides(payload.heroSlides);
    };
    const onMusic = (payload) => {
      if (Array.isArray(payload?.musicLibrary)) setMusicLibrary(payload.musicLibrary);
    };
    const onUserStats = (payload) => {
      if (payload && typeof payload.totalUsers === "number") {
        setUserStats(payload);
      }
    };
    const onConnect = () => {
      if (Date.now() - lastBootstrapAtRef.current > 15e3) {
        reloadBootstrap(true);
      }
    };
    const initSocket = () => {
      if (disposed) return;
      socket = getSocket();
      socket.on("theme:updated", onTheme);
      socket.on("store:updated", onStore);
      socket.on("menu:updated", onMenu);
      socket.on("stories:updated", onStories);
      socket.on("slides:updated", onSlides);
      socket.on("music:updated", onMusic);
      socket.on("stats:users", onUserStats);
      socket.on("connect", onConnect);
    };
    const socketTimer = setTimeout(initSocket, 2500);
    let lastFocusSync = Date.now();
    const onFocusOrVisible = () => {
      if (document.visibilityState && document.visibilityState !== "visible") return;
      if (Date.now() - lastFocusSync < 15e3) return;
      lastFocusSync = Date.now();
      reloadBootstrap(false);
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      disposed = true;
      clearTimeout(socketTimer);
      if (socket) {
        socket.off("theme:updated", onTheme);
        socket.off("store:updated", onStore);
        socket.off("menu:updated", onMenu);
        socket.off("stories:updated", onStories);
        socket.off("slides:updated", onSlides);
        socket.off("music:updated", onMusic);
        socket.off("stats:users", onUserStats);
        socket.off("connect", onConnect);
      }
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [reloadBootstrap]);
  const safeTheme = festivalTheme || DEFAULT_THEME;
  useEffect(() => {
    const root = document.documentElement;
    const isObsidianGold =
      !safeTheme.presetKey ||
      safeTheme.presetKey === "default" ||
      safeTheme.accentTone === "gold" ||
      safeTheme.accentTone === "amber";
    if (safeTheme.surfaceMode === "night-tapri" || isObsidianGold) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    if (isObsidianGold) {
      root.classList.add("theme-obsidian-gold");
    } else {
      root.classList.remove("theme-obsidian-gold");
    }
    if (safeTheme.presetKey === "christmas" || safeTheme.accentTone === "christmas") {
      root.classList.add("theme-christmas");
    } else {
      root.classList.remove("theme-christmas");
    }
  }, [safeTheme.surfaceMode, safeTheme.presetKey, safeTheme.accentTone]);
  const festivalStyles = getFestivalStyleTokens(safeTheme);
  return <ThemeContext.Provider
    value={{
      loading,
      storeSettings,
      setStoreSettings,
      festivalTheme,
      festivalStyles,
      festivalPresets,
      menuItems,
      stories,
      heroSlides,
      musicLibrary,
      banners,
      publicCoupons,
      professionalFields,
      userStats,
      reloadBootstrap
    }}
  >
      {children}
    </ThemeContext.Provider>;
}
function useStoreBootstrap() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useStoreBootstrap must be used inside ThemeProvider");
  return ctx;
}
export {
  ThemeProvider,
  getFestivalStyleTokens,
  useStoreBootstrap
};

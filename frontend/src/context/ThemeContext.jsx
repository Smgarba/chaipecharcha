import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest, getSocket } from "../services/api.js";
import { useAuth } from "./AuthContext.jsx";
function getFestivalStyleTokens(theme) {
  const variant = theme.buttonVariant || "tapri-3d";
  const tone = theme.accentTone || "amber";
  if (tone === "christmas" || theme.presetKey === "christmas") {
    return {
      primaryBtn: "btn-3d-bevel bg-gradient-to-b from-red-500 via-red-600 to-red-700 text-white border border-red-400/50 border-b-4 border-b-red-950 rounded-2xl",
      secondaryBtn: "btn-3d-bevel bg-gradient-to-b from-emerald-600 to-emerald-800 text-white border border-emerald-400/40 border-b-4 border-b-emerald-950 hover:from-emerald-500 rounded-2xl",
      cardFrame: "card-3d-surface border-2 border-emerald-200/90 bg-gradient-to-b from-white to-red-50/30 shadow-[0_14px_30px_-10px_rgba(6,78,59,0.2)] ring-1 ring-red-100 dark:border-emerald-800 dark:from-stone-900 dark:to-emerald-950/30",
      heroBackdrop: "bg-gradient-to-br from-emerald-950 via-red-950 to-stone-950 text-white ring-2 ring-emerald-400/30 shadow-[0_24px_48px_-16px_rgba(6,78,59,0.5)]",
      bannerBar: "border-b border-red-400/30 bg-gradient-to-r from-red-800 via-emerald-800 to-red-800 text-white",
      badgeChip: "bg-red-100 text-red-800 border border-red-300 shadow-xs dark:bg-red-950 dark:text-red-200",
      dishSurface: "card-3d-surface rounded-3xl border-2 border-emerald-200/90 border-b-4 border-b-emerald-300 bg-gradient-to-b from-white via-white to-emerald-50/50 shadow-[0_16px_32px_-12px_rgba(16,185,129,0.24)] dark:border-emerald-900 dark:border-b-emerald-950 dark:from-stone-900 dark:to-emerald-950/25"
    };
  }
  if (variant === "royal-bevel" || tone === "saffron") {
    return {
      primaryBtn: "btn-3d-bevel bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 text-stone-950 font-bold border border-amber-200/70 border-b-4 border-b-amber-900 rounded-xl",
      secondaryBtn: "btn-3d-bevel bg-gradient-to-b from-stone-800 to-stone-950 text-amber-300 border border-amber-500/30 border-b-4 border-b-black hover:from-stone-700 rounded-xl",
      cardFrame: "card-3d-surface border-2 border-amber-300/80 bg-gradient-to-b from-white to-amber-50/40 shadow-[0_16px_32px_-12px_rgba(217,119,6,0.24)] dark:border-amber-700 dark:from-stone-900 dark:to-stone-950",
      heroBackdrop: "bg-gradient-to-br from-amber-950 via-stone-900 to-orange-950 text-amber-50 ring-2 ring-amber-400/30 shadow-[0_24px_48px_-16px_rgba(180,83,9,0.45)]",
      bannerBar: "border-b border-amber-400/30 bg-gradient-to-r from-amber-700 via-orange-600 to-amber-700 text-white",
      badgeChip: "bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-200",
      dishSurface: "card-3d-surface rounded-2xl border-2 border-amber-200 border-b-4 border-b-amber-400 bg-gradient-to-b from-white to-amber-50/60 shadow-[0_14px_28px_-10px_rgba(180,83,9,0.22)] dark:border-amber-800 dark:border-b-amber-950 dark:from-stone-900 dark:to-stone-950"
    };
  }
  if (variant === "festive-pill" || tone === "magenta") {
    return {
      primaryBtn: "btn-3d-bevel bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 text-white border border-pink-300/40 border-b-4 border-b-fuchsia-950 rounded-full",
      secondaryBtn: "btn-3d-bevel bg-white text-fuchsia-800 border-2 border-fuchsia-400 border-b-4 border-b-fuchsia-600 hover:bg-fuchsia-50 rounded-full dark:bg-stone-900 dark:text-fuchsia-200",
      cardFrame: "card-3d-surface border-2 border-fuchsia-200 bg-gradient-to-b from-white to-fuchsia-50/30 shadow-[0_14px_30px_-10px_rgba(192,38,211,0.2)] dark:border-fuchsia-900 dark:from-stone-900 dark:to-fuchsia-950/20",
      heroBackdrop: "bg-gradient-to-br from-fuchsia-900 via-purple-950 to-amber-900 text-white ring-2 ring-fuchsia-400/30 shadow-[0_24px_48px_-16px_rgba(192,38,211,0.45)]",
      bannerBar: "border-b border-fuchsia-300/30 bg-gradient-to-r from-fuchsia-700 via-pink-600 to-orange-500 text-white",
      badgeChip: "bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300 dark:bg-fuchsia-950 dark:text-fuchsia-200",
      dishSurface: "card-3d-surface rounded-3xl border-2 border-fuchsia-200/80 border-b-4 border-b-fuchsia-300 bg-white shadow-[0_14px_26px_-10px_rgba(217,70,239,0.2)] dark:border-fuchsia-900 dark:border-b-fuchsia-950 dark:bg-stone-900"
    };
  }
  if (variant === "frost-glass" || tone === "teal") {
    return {
      primaryBtn: "btn-3d-bevel bg-gradient-to-b from-teal-500 to-cyan-700 text-white border border-cyan-300/40 border-b-4 border-b-cyan-950 backdrop-blur-md rounded-2xl",
      secondaryBtn: "btn-3d-bevel bg-cyan-50/90 text-cyan-900 border-2 border-cyan-300 border-b-4 border-b-cyan-500 hover:bg-cyan-100 rounded-2xl dark:bg-cyan-950 dark:text-cyan-100",
      cardFrame: "card-3d-surface border border-cyan-200/80 bg-white/95 backdrop-blur-md shadow-[0_14px_28px_-10px_rgba(8,145,178,0.2)] dark:border-cyan-800 dark:bg-stone-900",
      heroBackdrop: "bg-gradient-to-br from-slate-900 via-cyan-950 to-teal-900 text-cyan-50 ring-2 ring-cyan-400/30 shadow-[0_24px_48px_-16px_rgba(8,145,178,0.45)]",
      bannerBar: "border-b border-cyan-400/30 bg-gradient-to-r from-cyan-800 via-teal-700 to-slate-800 text-white",
      badgeChip: "bg-cyan-100 text-cyan-900 border border-cyan-300 dark:bg-cyan-950 dark:text-cyan-200",
      dishSurface: "card-3d-surface rounded-2xl border border-cyan-200 border-b-4 border-b-cyan-400 bg-white/95 shadow-[0_14px_26px_-10px_rgba(14,116,144,0.2)] dark:border-cyan-900 dark:border-b-cyan-950 dark:bg-stone-900"
    };
  }
  return {
    primaryBtn: "btn-3d-bevel bg-gradient-to-b from-stone-800 to-stone-950 text-white border border-stone-600/40 border-b-4 border-b-black hover:from-amber-700 hover:to-amber-800 hover:border-b-amber-950 rounded-xl dark:from-amber-400 dark:to-amber-500 dark:text-stone-950 dark:border-amber-300 dark:border-b-amber-700",
    secondaryBtn: "btn-3d-bevel bg-white text-stone-900 border-2 border-stone-300 border-b-4 border-b-stone-400 hover:border-amber-700 rounded-xl dark:bg-stone-900 dark:text-stone-100 dark:border-stone-700 dark:border-b-stone-950",
    cardFrame: "card-3d-surface border border-stone-200 bg-white shadow-[0_12px_26px_-12px_rgba(28,25,23,0.18)] dark:border-stone-800 dark:bg-stone-900",
    heroBackdrop: "bg-gradient-to-br from-stone-900 via-amber-950 to-stone-950 text-amber-50 shadow-[0_24px_48px_-16px_rgba(28,25,23,0.45)]",
    bannerBar: "border-b border-amber-500/20 bg-amber-950 text-amber-100",
    badgeChip: "bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300",
    dishSurface: "card-3d-surface rounded-2xl border border-stone-200/90 border-b-4 border-b-stone-300 bg-white shadow-[0_14px_28px_-14px_rgba(28,25,23,0.2)] dark:border-stone-800 dark:border-b-stone-950 dark:bg-stone-900"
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
  upiPayeeName: "Chai Pe Charcha ITN",
  serviceAreas: ["Vijay Nagar", "Bhawarkuan", "Sarafa", "Palasia", "LIG", "Geeta Bhawan"],
  slots: ["22:00 - 23:00", "23:00 - 00:00", "00:00 - 01:00", "01:00 - 02:00", "02:00 - 03:00", "03:00 - 04:00"],
  socialLinks: []
};
const DEFAULT_THEME = {
  presetKey: "default",
  name: "Indori Tapri Signature",
  taglineBanner: "Hot Kulhad Chai & Late-Night Snacks across Indore (10 PM \u2013 4 AM)",
  greetingText: "Sirf Charcha Nahi, Ab Kuch Karna Hai!",
  accentTone: "amber",
  surfaceMode: "warm-paper",
  buttonVariant: "tapri-3d",
  motifLabel: "Classic Kulhad"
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
    if (safeTheme.surfaceMode === "night-tapri") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [safeTheme.surfaceMode]);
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

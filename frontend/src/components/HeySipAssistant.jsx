import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  HelpCircle,
  Maximize2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Tag,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import {
  extractCommandAfterWake,
  getSiriGreeting,
  HEY_SIP_COMMAND_GROUPS,
  HEY_SIP_QUICK_CHIPS,
  isWakePhrase,
  parseHeySipCommand
} from "../utils/heySipEngine.js";

const POS_STORAGE_KEY = "cpc_heysip_orb_pos_v1";
const ACTIVE_SESSION_MS = 8000; // Auto-close active command session after 8 seconds of silence
const HUD_AUTO_HIDE_MS = 400;
const ORB_SIZE = 54;

const STATE_META = {
  idle: { label: "'Hey Sip' boliye", badge: "Ready", dot: "bg-sky-400" },
  standby: { label: "'Hey Sip' sun raha hoon...", badge: "Listening", dot: "bg-emerald-400 animate-pulse" },
  activated: { label: "Sun raha hoon...", badge: "Hey Sip", dot: "bg-fuchsia-400 animate-ping" },
  listening: { label: "Boliye, kya chahiye?", badge: "Listening", dot: "bg-emerald-400 animate-pulse" },
  processing: { label: "Samajh raha hoon...", badge: "Thinking", dot: "bg-amber-400 animate-pulse" },
  executing: { label: "Kar raha hoon...", badge: "Working", dot: "bg-cyan-400 animate-pulse" },
  speaking: { label: "Jawab de raha hoon...", badge: "Speaking", dot: "bg-violet-400 animate-pulse" }
};

function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function getPreferredVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => /en-in/i.test(v.lang)) ||
    voices.find((v) => /hi-in/i.test(v.lang)) ||
    voices.find((v) => /en-gb/i.test(v.lang)) ||
    voices.find((v) => /en-us/i.test(v.lang)) ||
    voices[0] ||
    null
  );
}

function playWakeChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Soft Siri-inspired two-tone chime
    [523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.0001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.085 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.24);
    });
    setTimeout(() => ctx.close?.().catch(() => {}), 500);
  } catch {
    // ignore autoplay blocks
  }
}

function getEffectiveUnitPrice(item) {
  const firstVariant = Array.isArray(item?.variants) && item.variants[0];
  return Number(item?.price || 0) + Number(firstVariant?.priceDelta || 0);
}

function loadSavedPos() {
  try {
    const raw = JSON.parse(localStorage.getItem(POS_STORAGE_KEY) || "null");
    if (raw && typeof raw.x === "number" && typeof raw.y === "number") {
      return clampPos(raw.x, raw.y);
    }
  } catch {
    // ignore
  }
  return null;
}

function clampPos(x, y) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 390;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const minX = 8;
  const minY = 64; // keep below sticky header
  const maxX = Math.max(minX, vw - ORB_SIZE - 8);
  const maxY = Math.max(minY, vh - ORB_SIZE - 12);
  return {
    x: Math.min(Math.max(x, minX), maxX),
    y: Math.min(Math.max(y, minY), maxY)
  };
}

function SiriOrbVisual({ active, speaking, size = "md" }) {
  const dim = size === "sm" ? "h-8 w-8" : "h-[54px] w-[54px]";
  return (
    <span className={`relative flex ${dim} shrink-0 items-center justify-center rounded-full`}>
      {/* Soft outer iridescent glow */}
      <span
        className={`absolute inset-[-4px] rounded-full blur-md transition-opacity duration-300 ${
          active || speaking ? "opacity-90 animate-pulse" : "opacity-55"
        }`}
        style={{
          background:
            "conic-gradient(from 0deg, #38bdf8, #818cf8, #e879f9, #fb7185, #fbbf24, #34d399, #38bdf8)"
        }}
      />
      {/* Rotating iridescent sphere */}
      <span
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/60 shadow-[0_6px_24px_rgba(99,102,241,0.45)]"
        style={{
          background:
            "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.95) 0%, rgba(165,243,252,0.55) 18%, rgba(129,140,248,0.85) 45%, rgba(232,121,249,0.9) 70%, rgba(15,23,42,0.95) 100%)"
        }}
      >
        {/* Inner glowing ribbons */}
        <span
          className={`absolute inset-1 rounded-full opacity-80 ${
            speaking ? "animate-spin" : active ? "animate-pulse" : ""
          }`}
          style={{
            animationDuration: speaking ? "2.6s" : "3.5s",
            background:
              "conic-gradient(from 120deg, rgba(56,189,248,0.85), rgba(168,85,247,0.2), rgba(244,114,182,0.9), rgba(251,191,36,0.6), rgba(56,189,248,0.85))"
          }}
        />
        {/* Crisp glass specular dot */}
        <span className="absolute top-1.5 left-2 h-2 w-4 rotate-[-28deg] rounded-full bg-white/70 blur-[1px]" />
        <Sparkles className={`relative ${size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5"} text-white drop-shadow`} />
      </span>
    </span>
  );
}

export function HeySipAssistant({
  cart,
  setCart,
  setCartOpen,
  setSearchQuery,
  setOrderSidebarOpen,
  onOpenWallet,
  onOpenAuth
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { menuItems, publicCoupons, storeSettings } = useStoreBootstrap();

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const ttsSupported = useMemo(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    []
  );

  // Drag position state (null = automatic safe position above View Cart bar)
  const [customPos, setCustomPos] = useState(loadSavedPos);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);
  const [sipState, setSipState] = useState("idle");
  const [wakeMode, setWakeMode] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [micError, setMicError] = useState("");
  const [messages, setMessages] = useState(() => [
    {
      id: "welcome",
      role: "assistant",
      text: getSiriGreeting(user)
    }
  ]);

  const [lastProduct, setLastProduct] = useState(null);
  const [lastMatchedProducts, setLastMatchedProducts] = useState([]);
  const [lastProductIdx, setLastProductIdx] = useState(0);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [lastResponse, setLastResponse] = useState("");
  const [featuredCoupons, setFeaturedCoupons] = useState([]);

  const recRef = useRef(null);
  const isRecognizingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const wakeModeRef = useRef(true);
  const sessionModeRef = useRef("standby"); // "standby" | "active"
  const activeTimerRef = useRef(null);
  const hudHideTimerRef = useRef(null);
  const restartTimerRef = useRef(null);
  const speakFallbackTimerRef = useRef(null);
  const rollingBufferRef = useRef({ text: "", at: 0 });
  const lastHandledRef = useRef({ text: "", at: 0 });
  const permDeniedRef = useRef(false);
  const retryAttemptsRef = useRef(0);
  const listEndRef = useRef(null);
  const startEngineRef = useRef(null);
  const handleCommandRef = useRef(null);
  const userRef = useRef(user);
  userRef.current = user;

  const contextRef = useRef({});
  contextRef.current = {
    menuItems,
    cart,
    publicCoupons,
    storeSettings,
    lastProduct,
    lastMatchedProducts,
    lastProductIdx,
    pendingConfirmation,
    lastResponse,
    user
  };

  useEffect(() => {
    wakeModeRef.current = wakeMode;
  }, [wakeMode]);

  // Preload TTS voices early so replies use natural Indian-English/Hindi voice
  useEffect(() => {
    if (!ttsSupported) return;
    try {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", onVoices);
      return () => window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
    } catch {
      return undefined;
    }
  }, [ttsSupported]);

  // Re-clamp dragged position on window resize
  useEffect(() => {
    const onResize = () => {
      setCustomPos((prev) => (prev ? clampPos(prev.x, prev.y) : null));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, messages, pendingConfirmation, lastProduct, featuredCoupons]);

  const isHiddenRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/delivery-partner");

  const hasCartItems = Array.isArray(cart) && cart.some((i) => i.qty > 0);

  const clearTimers = useCallback(() => {
    if (activeTimerRef.current) {
      clearTimeout(activeTimerRef.current);
      activeTimerRef.current = null;
    }
    if (hudHideTimerRef.current) {
      clearTimeout(hudHideTimerRef.current);
      hudHideTimerRef.current = null;
    }
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (speakFallbackTimerRef.current) {
      clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    isSpeakingRef.current = false;
    if (speakFallbackTimerRef.current) {
      clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = null;
    }
    if (ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, [ttsSupported]);

  const stopRecognition = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    isRecognizingRef.current = false;
    setMicActive(false);
    if (recRef.current) {
      try {
        recRef.current.onstart = null;
        recRef.current.onresult = null;
        recRef.current.onerror = null;
        recRef.current.onend = null;
        recRef.current.abort();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
  }, []);

  const scheduleRestart = useCallback(
    (delayMs) => {
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      // Controlled retry backoff: 260ms -> 600ms -> 1200ms -> 2400ms (capped)
      const attempt = retryAttemptsRef.current;
      const computedDelay =
        typeof delayMs === "number"
          ? delayMs
          : Math.min(2400, Math.round(260 * Math.pow(1.8, attempt)));
      restartTimerRef.current = setTimeout(() => {
        if (
          wakeModeRef.current &&
          !permDeniedRef.current &&
          !isSpeakingRef.current &&
          !document.hidden &&
          !isHiddenRoute
        ) {
          startEngineRef.current?.();
        }
      }, computedDelay);
    },
    [isHiddenRoute]
  );

  const armActiveSession = useCallback(() => {
    sessionModeRef.current = "active";
    if (hudHideTimerRef.current) {
      clearTimeout(hudHideTimerRef.current);
      hudHideTimerRef.current = null;
    }
    if (activeTimerRef.current) clearTimeout(activeTimerRef.current);
    activeTimerRef.current = setTimeout(() => {
      if (!contextRef.current.pendingConfirmation && !isSpeakingRef.current) {
        sessionModeRef.current = "standby";
        setTranscript("");
        setSipState(wakeModeRef.current ? "standby" : "idle");
        hudHideTimerRef.current = setTimeout(() => {
          setHudVisible(false);
        }, HUD_AUTO_HIDE_MS);
      }
    }, ACTIVE_SESSION_MS);
  }, []);

  const closeEverything = useCallback(() => {
    clearTimers();
    stopSpeaking();
    stopRecognition();
    wakeModeRef.current = false;
    sessionModeRef.current = "standby";
    setWakeMode(false);
    setOpen(false);
    setHudVisible(false);
    setTranscript("");
    setMicError("");
    setPendingConfirmation(null);
    setLastProduct(null);
    setFeaturedCoupons([]);
    setSipState("idle");
    window.dispatchEvent(new CustomEvent("cpc:close-support"));
    setCartOpen?.(false);
    setOrderSidebarOpen?.(false);
  }, [clearTimers, setCartOpen, setOrderSidebarOpen, stopRecognition, stopSpeaking]);

  const speak = useCallback(
    (text, { keepListening = true, onDone } = {}) => {
      if (!text) {
        onDone?.();
        return;
      }
      if (muted || !ttsSupported) {
        isSpeakingRef.current = false;
        setSipState(
          keepListening && wakeModeRef.current
            ? sessionModeRef.current === "active"
              ? "listening"
              : "standby"
            : "idle"
        );
        onDone?.();
        return;
      }

      try {
        stopSpeaking();
        stopRecognition();
        isSpeakingRef.current = true;
        setSipState("speaking");

        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-IN";
        utter.rate = 1.03;
        utter.pitch = 1.02;
        const voice = getPreferredVoice();
        if (voice) utter.voice = voice;

        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          isSpeakingRef.current = false;
          if (speakFallbackTimerRef.current) {
            clearTimeout(speakFallbackTimerRef.current);
            speakFallbackTimerRef.current = null;
          }
          onDone?.();
          if (keepListening && wakeModeRef.current && !permDeniedRef.current) {
            setSipState(sessionModeRef.current === "active" ? "listening" : "standby");
            scheduleRestart(220);
          } else {
            setSipState("idle");
          }
        };

        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);

        const estMs = Math.min(9000, Math.max(2200, text.length * 72));
        speakFallbackTimerRef.current = setTimeout(finish, estMs);
      } catch {
        isSpeakingRef.current = false;
        onDone?.();
        if (keepListening && wakeModeRef.current && !permDeniedRef.current) scheduleRestart(240);
      }
    },
    [muted, scheduleRestart, stopRecognition, stopSpeaking, ttsSupported]
  );

  const dispatchStoreFilter = useCallback(
    (category, search = "") => {
      const goFilter = () => {
        window.dispatchEvent(
          new CustomEvent("cpc:heysip-filter", { detail: { category, search } })
        );
      };
      if (location.pathname !== "/" && location.pathname !== "/menu") {
        navigate("/");
        setTimeout(goFilter, 180);
      } else {
        goFilter();
      }
    },
    [location.pathname, navigate]
  );

  const addProductToCart = useCallback(
    (product, qty = 1) => {
      if (!product || !product.isAvailable) return;
      const firstVariant = Array.isArray(product.variants) && product.variants[0];
      const variantName = firstVariant?.name || "";
      const unitPrice = getEffectiveUnitPrice(product);
      const cartKey = `${product.id}::${variantName}::`;
      setCart((prev) => {
        const existing = prev.find((l) => l.cartKey === cartKey);
        if (existing) {
          return prev.map((l) =>
            l.cartKey === cartKey ? { ...l, qty: l.qty + qty } : l
          );
        }
        return [
          ...prev,
          {
            cartKey,
            menuItem: product,
            variantName,
            addonNames: [],
            unitPrice,
            qty,
            notes: ""
          }
        ];
      });
    },
    [setCart]
  );

  const appendMessage = useCallback((role, text) => {
    setMessages((prev) => [
      ...prev.slice(-18),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role, text }
    ]);
  }, []);

  const executeAction = useCallback(
    (action) => {
      if (!action) return;
      switch (action.type) {
        case "close_all":
          closeEverything();
          break;
        case "open_panel":
          setHudVisible(false);
          setOpen(true);
          break;
        case "stop":
          stopSpeaking();
          sessionModeRef.current = "standby";
          setHudVisible(false);
          setTranscript("");
          setSipState(wakeModeRef.current ? "standby" : "idle");
          break;
        case "go_back":
          navigate(-1);
          break;
        case "go_home":
          navigate("/");
          window.scrollTo({ top: 0, behavior: "smooth" });
          break;
        case "navigate_ipp":
          navigate("/influencer-partnership");
          break;
        case "show_help":
          setOpen(true);
          setShowGuide(true);
          break;
        case "open_menu":
          setSearchQuery("");
          dispatchStoreFilter(action.category || "All", "");
          break;
        case "filter_category":
          setSearchQuery("");
          dispatchStoreFilter(action.category, "");
          break;
        case "search_menu":
          setSearchQuery(action.query || "");
          dispatchStoreFilter("All", action.query || "");
          break;
        case "search_and_highlight":
          setSearchQuery(action.query || "");
          dispatchStoreFilter("All", action.query || "");
          break;
        case "highlight_product":
          if (action.product?.name) {
            setSearchQuery(action.product.name);
            dispatchStoreFilter("All", action.product.name);
          }
          break;
        case "add_to_cart":
          addProductToCart(action.product, action.qty || 1);
          break;
        case "remove_from_cart":
          setCart((prev) => prev.filter((l) => l.cartKey !== action.cartKey));
          break;
        case "adjust_qty":
          setCart((prev) =>
            prev
              .map((l) =>
                l.cartKey === action.cartKey
                  ? { ...l, qty: l.qty + (action.delta || 0) }
                  : l
              )
              .filter((l) => l.qty > 0)
          );
          break;
        case "clear_cart":
          setCart([]);
          break;
        case "open_cart":
        case "open_checkout":
          setCartOpen(true);
          break;
        case "open_order_sidebar":
          if (!userRef.current) onOpenAuth?.();
          else setOrderSidebarOpen?.(true);
          break;
        case "open_orders_page":
          if (!userRef.current) onOpenAuth?.();
          else navigate("/orders");
          break;
        case "open_rewards":
          onOpenWallet?.("rewards");
          break;
        case "show_offers":
          setFeaturedCoupons(action.coupons || []);
          break;
        default:
          break;
      }
    },
    [
      addProductToCart,
      closeEverything,
      dispatchStoreFilter,
      navigate,
      onOpenAuth,
      onOpenWallet,
      setCart,
      setCartOpen,
      setOrderSidebarOpen,
      setSearchQuery,
      stopSpeaking
    ]
  );

  const handleCommand = useCallback(
    (rawText, { fromVoice = false } = {}) => {
      const text = String(rawText || "").trim();
      if (!text) return;

      setMicError("");
      setTranscript("");
      setSipState("processing");
      appendMessage("user", text);

      const res = parseHeySipCommand(text, contextRef.current);

      // Keep UI headless on voice commands — sleek Siri orb + HUD caption only!
      if (fromVoice && !open && res.intent !== "close_all" && res.intent !== "stop") {
        setHudVisible(true);
      }

      if (res.intent === "close_all") {
        const byeText = res.reply || "Theek hai, sab close kar diya!";
        setLastResponse(byeText);
        appendMessage("assistant", byeText);
        closeEverything();
        if (!muted && ttsSupported) {
          try {
            const utter = new SpeechSynthesisUtterance(byeText);
            utter.lang = "en-IN";
            utter.rate = 1.08;
            const voice = getPreferredVoice();
            if (voice) utter.voice = voice;
            window.speechSynthesis.speak(utter);
          } catch {
            // ignore
          }
        }
        return;
      }

      if (res.clearPending) {
        setPendingConfirmation(null);
      } else if (res.pendingConfirmation !== undefined) {
        setPendingConfirmation(res.pendingConfirmation);
      }

      if (res.lastProduct !== undefined) setLastProduct(res.lastProduct);
      if (res.lastMatchedProducts !== undefined) setLastMatchedProducts(res.lastMatchedProducts);
      if (res.lastProductIdx !== undefined) setLastProductIdx(res.lastProductIdx);
      if (res.intent !== "show_offers") setFeaturedCoupons([]);

      if (res.action) {
        setSipState("executing");
        executeAction(res.action);
      }

      const replyText = res.reply || "Mujhe samajh nahi aaya.";
      setLastResponse(replyText);
      appendMessage("assistant", replyText);

      if (res.intent === "stop") {
        speak(replyText, { keepListening: wakeModeRef.current });
        return;
      }

      armActiveSession();
      speak(replyText, { keepListening: wakeModeRef.current });
    },
    [appendMessage, armActiveSession, closeEverything, executeAction, muted, open, speak, ttsSupported]
  );

  useEffect(() => {
    handleCommandRef.current = handleCommand;
  }, [handleCommand]);

  // Single seamless continuous SpeechRecognition loop checking ALL 5 alternatives + rolling chunk buffer
  const startEngine = useCallback(() => {
    if (isHiddenRoute || !speechSupported || !wakeModeRef.current || permDeniedRef.current) return;
    if (isRecognizingRef.current || isSpeakingRef.current || document.hidden) return;

    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) return;

    stopRecognition();
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5;

    rec.onstart = () => {
      retryAttemptsRef.current = 0;
      isRecognizingRef.current = true;
      setMicActive(true);
      setMicError("");
      setSipState(sessionModeRef.current === "active" ? "listening" : "standby");
    };

    rec.onresult = (event) => {
      if (isSpeakingRef.current) return;
      const now = Date.now();

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const isFinal = result.isFinal;

        // Collect all alternatives for much stronger Indian-accent wake word detection
        const alternatives = [];
        for (let a = 0; a < result.length; a++) {
          const t = String(result[a]?.transcript || "").trim();
          if (t) alternatives.push(t);
        }
        const primaryRaw = alternatives[0] || "";
        if (!primaryRaw) continue;

        if (sessionModeRef.current === "standby") {
          // Rolling 3-second buffer catches split chunks like "Hey" + "Sip"
          const buf = rollingBufferRef.current;
          const combined = now - buf.at < 3000 ? `${buf.text} ${primaryRaw}`.trim() : primaryRaw;
          rollingBufferRef.current = { text: primaryRaw, at: now };

          const matchedWakeText =
            alternatives.find((t) => isWakePhrase(t)) ||
            (isWakePhrase(combined) ? combined : null);

          if (matchedWakeText) {
            const inlineCmd = extractCommandAfterWake(matchedWakeText);
            if (inlineCmd && inlineCmd.length >= 2) {
              setHudVisible(true);
              setTranscript(matchedWakeText);
              setSipState("activated");
              if (isFinal) {
                if (
                  lastHandledRef.current.text === inlineCmd.toLowerCase() &&
                  now - lastHandledRef.current.at < 1800
                ) {
                  continue;
                }
                lastHandledRef.current = { text: inlineCmd.toLowerCase(), at: now };
                rollingBufferRef.current = { text: "", at: 0 };
                playWakeChime();
                armActiveSession();
                handleCommandRef.current?.(inlineCmd, { fromVoice: true });
                return;
              }
            } else {
              if (
                lastHandledRef.current.text === "__wake__" &&
                now - lastHandledRef.current.at < 2000
              ) {
                continue;
              }
              lastHandledRef.current = { text: "__wake__", at: now };
              rollingBufferRef.current = { text: "", at: 0 };
              playWakeChime();
              // Friendly Siri-style greeting with user's name & time of day — NO full panel pop-up!
              const greet = getSiriGreeting(userRef.current);
              setHudVisible(true);
              setTranscript("");
              setSipState("activated");
              armActiveSession();
              setLastResponse(greet);
              appendMessage("user", "Hey Sip!");
              appendMessage("assistant", greet);
              speak(greet, { keepListening: true });
              return;
            }
          }
        } else {
          // ACTIVE voice session
          setTranscript(primaryRaw);
          setHudVisible(true);
          if (isFinal) {
            const matchedWake = alternatives.find((t) => isWakePhrase(t));
            const cleaned = matchedWake
              ? extractCommandAfterWake(matchedWake) || ""
              : primaryRaw;

            if (matchedWake && !cleaned) {
              playWakeChime();
              armActiveSession();
              const greet = getSiriGreeting(userRef.current);
              setLastResponse(greet);
              speak(greet, { keepListening: true });
              return;
            }

            const normKey = cleaned.toLowerCase().trim();
            if (!normKey) continue;
            if (
              lastHandledRef.current.text === normKey &&
              now - lastHandledRef.current.at < 1400
            ) {
              continue;
            }
            lastHandledRef.current = { text: normKey, at: now };
            handleCommandRef.current?.(cleaned, { fromVoice: true });
            return;
          }
        }
      }
    };

    rec.onerror = (event) => {
      isRecognizingRef.current = false;
      setMicActive(false);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        // Don't kill wakeMode permanently — flag only if explicit browser block after gesture
        permDeniedRef.current = true;
        setMicError(
          "Mic permission blocked hai. Browser address bar se microphone allow karke page refresh karein."
        );
        setSipState("idle");
      } else if (event.error === "audio-capture") {
        permDeniedRef.current = true;
        setMicError("Koi microphone detect nahi hua.");
        setSipState("idle");
      }
      // For "no-speech" / "aborted" / "network", silently restart in onend!
    };

    rec.onend = () => {
      isRecognizingRef.current = false;
      recRef.current = null;
      setMicActive(false);
      if (
        wakeModeRef.current &&
        !permDeniedRef.current &&
        !isSpeakingRef.current &&
        !document.hidden
      ) {
        retryAttemptsRef.current = Math.min(5, retryAttemptsRef.current + 1);
        scheduleRestart();
      } else if (!isSpeakingRef.current) {
        setSipState("idle");
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      isRecognizingRef.current = false;
      setMicActive(false);
      // Do NOT set wakeMode=false — retry on very next click/touch automatically!
    }
  }, [appendMessage, armActiveSession, isHiddenRoute, scheduleRestart, speak, speechSupported, stopRecognition]);

  useEffect(() => {
    startEngineRef.current = startEngine;
  }, [startEngine]);

  // Auto-start hands-free listening immediately & auto-arm on first page interaction if browser waits for gesture
  useEffect(() => {
    if (isHiddenRoute || !speechSupported || !wakeMode) {
      stopRecognition();
      if (!isSpeakingRef.current) setSipState("idle");
      return;
    }

    permDeniedRef.current = false;
    startEngine();

    // Check mic permission silently so we retry automatically if granted later
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" })
        .then((status) => {
          if (status.state === "granted") {
            permDeniedRef.current = false;
            startEngine();
          }
          status.onchange = () => {
            if (status.state === "granted") {
              permDeniedRef.current = false;
              setMicError("");
              if (wakeModeRef.current) startEngine();
            }
          };
        })
        .catch(() => {});
    }

    const onAnyGesture = () => {
      if (
        wakeModeRef.current &&
        !permDeniedRef.current &&
        !isRecognizingRef.current &&
        !isSpeakingRef.current &&
        !document.hidden
      ) {
        startEngine();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopRecognition();
      } else if (wakeModeRef.current && !permDeniedRef.current && !isSpeakingRef.current) {
        scheduleRestart(250);
      }
    };

    window.addEventListener("pointerdown", onAnyGesture, { passive: true, capture: true });
    window.addEventListener("touchstart", onAnyGesture, { passive: true, capture: true });
    window.addEventListener("keydown", onAnyGesture, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pointerdown", onAnyGesture, { capture: true });
      window.removeEventListener("touchstart", onAnyGesture, { capture: true });
      window.removeEventListener("keydown", onAnyGesture, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      stopRecognition();
    };
  }, [isHiddenRoute, scheduleRestart, speechSupported, startEngine, stopRecognition, wakeMode]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeaking();
      stopRecognition();
    };
  }, [clearTimers, stopRecognition, stopSpeaking]);

  // Pointer drag handlers so Siri orb moves freely anywhere across the screen
  const handleOrbPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const origX = customPos ? customPos.x : rect ? rect.left : 16;
    const origY = customPos ? customPos.y : rect ? rect.top : window.innerHeight - 150;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleOrbPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) < 6) return;
    dragRef.current.moved = true;
    const next = clampPos(dragRef.current.origX + dx, dragRef.current.origY + dy);
    setCustomPos(next);
  };

  const handleOrbPointerUp = (e) => {
    if (!dragRef.current.active) return;
    const wasDrag = dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (wasDrag) {
      setCustomPos((curr) => {
        if (curr) {
          try {
            localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(curr));
          } catch {
            // ignore
          }
        }
        return curr;
      });
      return;
    }

    // Clean click on Siri orb
    setMicError("");
    permDeniedRef.current = false;
    if (!wakeMode && speechSupported) {
      wakeModeRef.current = true;
      setWakeMode(true);
      sessionModeRef.current = "active";
      setHudVisible(true);
      playWakeChime();
      armActiveSession();
      const greet = getSiriGreeting(userRef.current);
      setLastResponse(greet);
      speak(greet, { keepListening: true });
      startEngine();
      return;
    }
    if (!isRecognizingRef.current && speechSupported && wakeModeRef.current) {
      startEngine();
    }
    setOpen(true);
    setHudVisible(false);
  };

  if (isHiddenRoute) return null;

  const stateInfo = STATE_META[sipState] || STATE_META.idle;
  const isBusy =
    sipState === "activated" ||
    sipState === "listening" ||
    sipState === "processing" ||
    sipState === "executing" ||
    sipState === "speaking";

  // Automatically stay above the floating View Cart bar when cart has items & user hasn't dragged manually
  const defaultPositionClass = hasCartItems
    ? "left-3.5 bottom-36 lg:left-6 lg:bottom-24"
    : "left-3.5 bottom-22 lg:left-6 lg:bottom-6";

  const wrapperStyle = customPos
    ? { left: `${customPos.x}px`, top: `${customPos.y}px` }
    : undefined;

  // Smart alignment when orb is dragged near right side or top edge of screen
  const alignRight = customPos && typeof window !== "undefined" && customPos.x > window.innerWidth / 2;
  const hudBelow = customPos && customPos.y < 140;

  const handleConfirmPending = () => {
    if (!pendingConfirmation) return;
    handleCommand("Haan confirm kar do", { fromVoice: !open });
  };

  const handleCancelPending = () => {
    setPendingConfirmation(null);
    const msg = "Theek hai, cancel kar diya.";
    appendMessage("assistant", msg);
    speak(msg, { keepListening: wakeModeRef.current });
  };

  const handleTypedSubmit = (e) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const val = typedInput.trim();
    setTypedInput("");
    handleCommand(val, { fromVoice: false });
  };

  return (
    <div
      ref={containerRef}
      style={wrapperStyle}
      className={`fixed z-50 select-none ${customPos ? "" : defaultPositionClass}`}
    >
      {/* 1) COMPACT HEADLESS SIRI HUD (NO full panel pop-up on "Hey Sip"!) */}
      {!open && hudVisible && (
        <div
          className={`absolute w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/20 bg-stone-950/92 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-xl ${
            hudBelow ? "top-[66px]" : "bottom-[66px]"
          } ${alignRight ? "right-0" : "left-0"}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <SiriOrbVisual
                size="sm"
                active={isBusy || micActive}
                speaking={sipState === "speaking"}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-300 bg-clip-text text-[11px] font-extrabold tracking-wide text-transparent">
                    HEY SIP
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-stone-200">
                    <span className={`h-1.5 w-1.5 rounded-full ${stateInfo.dot}`} />
                    {stateInfo.badge}
                  </span>
                </div>
                <p className="truncate text-[11px] text-stone-100">
                  {transcript || lastResponse || stateInfo.label}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setHudVisible(false);
                }}
                title="Expand panel"
                aria-label="Expand Hey Sip panel"
                className="rounded-lg p-1 text-stone-400 transition hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={closeEverything}
                title="Close everything"
                aria-label="Close Hey Sip and support"
                className="rounded-lg p-1 text-stone-400 transition hover:bg-red-500/20 hover:text-red-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {isBusy && (
            <div className="mt-2 flex h-3.5 items-end justify-center gap-1" aria-hidden="true">
              {[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45, 0.75, 0.55].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-cyan-400 via-fuchsia-400 to-amber-300 animate-pulse"
                  style={{ height: `${Math.round(h * 13)}px`, animationDelay: `${i * 75}ms` }}
                />
              ))}
            </div>
          )}

          {pendingConfirmation && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-2.5 py-1.5">
              <span className="truncate text-[10px] font-semibold text-amber-200">
                {pendingConfirmation.label}
              </span>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={handleConfirmPending}
                  className="rounded-lg bg-gradient-to-r from-cyan-400 to-fuchsia-400 px-2 py-0.5 text-[10px] font-bold text-stone-950"
                >
                  Haan
                </button>
                <button
                  type="button"
                  onClick={handleCancelPending}
                  className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-stone-200"
                >
                  Nahi
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2) DRAGGABLE SIRI-STYLE ORB */}
      {!open ? (
        <button
          type="button"
          onPointerDown={handleOrbPointerDown}
          onPointerMove={handleOrbPointerMove}
          onPointerUp={handleOrbPointerUp}
          onPointerCancel={handleOrbPointerUp}
          aria-label="Hey Sip Voice Assistant (drag to move)"
          title="Hey Sip · Drag karke kahin bhi rakhein"
          style={{ touchAction: "none" }}
          className="group relative flex cursor-grab items-center justify-center rounded-full active:cursor-grabbing focus:outline-none"
        >
          <SiriOrbVisual active={micActive || isBusy} speaking={sipState === "speaking"} />
          {micActive && (
            <span
              className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 shadow"
              title="Listening for 'Hey Sip'"
            />
          )}
        </button>
      ) : (
        /* 3) FULL PANEL (only when manually opened or 'open assistant' spoken) */
        <div
          className={`flex h-[min(540px,76vh)] w-[calc(100vw-24px)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-white/20 bg-[#FAF7F2] shadow-2xl dark:border-stone-700 dark:bg-stone-900 ${
            customPos ? (alignRight ? "-translate-x-[calc(100%-54px)]" : "") : ""
          }`}
        >
          {/* Header */}
          <div className="relative bg-gradient-to-r from-slate-950 via-indigo-950 to-fuchsia-950 px-4 py-3 text-white">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <SiriOrbVisual
                  size="sm"
                  active={isBusy || micActive}
                  speaking={sipState === "speaking"}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-200 bg-clip-text text-sm font-extrabold tracking-tight text-transparent">
                      HEY SIP
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-stone-200">
                      <span className={`h-1.5 w-1.5 rounded-full ${stateInfo.dot}`} />
                      {stateInfo.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-300">
                    {stateInfo.label}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {customPos && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPos(null);
                      try {
                        localStorage.removeItem(POS_STORAGE_KEY);
                      } catch {
                        // ignore
                      }
                    }}
                    title="Reset orb position"
                    aria-label="Reset Hey Sip position"
                    className="rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!muted) stopSpeaking();
                    setMuted((m) => !m);
                  }}
                  title={muted ? "Unmute voice reply" : "Mute voice reply"}
                  aria-label={muted ? "Unmute voice reply" : "Mute voice reply"}
                  className="rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Minimize (keep listening)"
                  aria-label="Minimize Hey Sip"
                  className="rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={closeEverything}
                  title="Close everything"
                  aria-label="Close Hey Sip and support"
                  className="rounded-lg p-1.5 text-stone-300 transition hover:bg-red-500/20 hover:text-red-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Wake word toggle bar */}
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-200">
                {wakeMode ? (
                  <Mic className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-stone-400" />
                )}
                <span>Hands-free &ldquo;Hey Sip&rdquo;</span>
              </div>
              <button
                type="button"
                disabled={!speechSupported}
                onClick={() => {
                  setMicError("");
                  permDeniedRef.current = false;
                  setWakeMode((w) => !w);
                }}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                  !speechSupported
                    ? "cursor-not-allowed bg-stone-700 text-stone-400"
                    : wakeMode
                    ? "bg-emerald-400 text-stone-950"
                    : "bg-stone-700 text-stone-200 hover:bg-stone-600"
                }`}
              >
                {!speechSupported ? "Unsupported" : wakeMode ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {isBusy && (
            <div className="flex items-center justify-center gap-2 border-b border-indigo-200/60 bg-indigo-50/70 px-4 py-2 dark:border-stone-800 dark:bg-indigo-950/30">
              <div className="flex h-5 items-end gap-1" aria-hidden="true">
                {[0.5, 1, 0.7, 0.95, 0.45, 0.85, 0.6].map((h, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-cyan-500 via-fuchsia-500 to-amber-400 animate-pulse"
                    style={{ height: `${Math.round(h * 18)}px`, animationDelay: `${i * 90}ms` }}
                  />
                ))}
              </div>
              <p className="truncate text-[11px] font-semibold text-indigo-950 dark:text-indigo-200">
                {transcript || stateInfo.label}
              </p>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
            {micError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {micError}
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "ml-auto rounded-br-sm bg-slate-900 text-white dark:bg-indigo-500 dark:text-white"
                    : "rounded-bl-sm border border-stone-200 bg-white text-stone-800 shadow-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                }`}
              >
                {m.text}
              </div>
            ))}

            {lastProduct && (
              <div className="rounded-2xl border border-indigo-200 bg-white p-2.5 shadow-sm dark:border-stone-700 dark:bg-stone-800">
                <div className="flex items-center gap-2.5">
                  {lastProduct.imageUrl ? (
                    <img
                      src={lastProduct.imageUrl}
                      alt={lastProduct.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                      {lastProduct.name}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      ₹{getEffectiveUnitPrice(lastProduct)} ·{" "}
                      {lastProduct.isAvailable ? (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Available
                        </span>
                      ) : (
                        <span className="font-semibold text-red-600">Out of stock</span>
                      )}
                    </p>
                  </div>
                  {lastProduct.isAvailable && (
                    <button
                      type="button"
                      onClick={() => {
                        addProductToCart(lastProduct, 1);
                        setPendingConfirmation(null);
                        const msg = `${lastProduct.name} cart mein add kar diya hai!`;
                        setLastResponse(msg);
                        appendMessage("assistant", msg);
                        speak(msg, { keepListening: wakeModeRef.current });
                      }}
                      className="shrink-0 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-indigo-700"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            )}

            {featuredCoupons.length > 0 && (
              <div className="space-y-1.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  <Tag className="h-3 w-3" /> Active Coupons
                </p>
                {featuredCoupons.map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-[11px] dark:bg-stone-900"
                  >
                    <span className="font-mono font-bold text-stone-900 dark:text-amber-300">
                      {c.code}
                    </span>
                    <span className="text-stone-600 dark:text-stone-400">
                      {c.discountType === "percent"
                        ? `${c.discountValue}% OFF`
                        : `₹${c.discountValue} OFF`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {pendingConfirmation && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-2.5 dark:border-indigo-800 dark:bg-indigo-950/40">
                <p className="text-[11px] font-bold text-indigo-950 dark:text-indigo-200">
                  {pendingConfirmation.label}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmPending}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-indigo-500"
                  >
                    <Check className="h-3.5 w-3.5" /> Haan, Confirm
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelPending}
                    className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                  >
                    Nahi
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {HEY_SIP_QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleCommand(chip, { fromVoice: false })}
                  className="rounded-full border border-stone-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-700 transition hover:border-indigo-500 hover:bg-indigo-50 hover:text-indigo-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white/80 dark:border-stone-800 dark:bg-stone-950/60">
              <button
                type="button"
                onClick={() => setShowGuide((g) => !g)}
                className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-bold text-stone-700 dark:text-stone-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                  All Voice Commands Guide
                </span>
                {showGuide ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
              {showGuide && (
                <div className="grid grid-cols-1 gap-2 border-t border-stone-200 p-2.5 text-[10px] dark:border-stone-800">
                  {HEY_SIP_COMMAND_GROUPS.map((g) => (
                    <div key={g.id}>
                      <p className="font-bold text-indigo-700 dark:text-indigo-400">{g.title}</p>
                      <ul className="mt-0.5 space-y-0.5 text-stone-600 dark:text-stone-400">
                        {g.commands.map((cmd) => (
                          <li key={cmd}>• {cmd}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div ref={listEndRef} />
          </div>

          {/* Controls */}
          <div className="border-t border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (sipState === "listening" && wakeMode) {
                    closeEverything();
                  } else {
                    permDeniedRef.current = false;
                    wakeModeRef.current = true;
                    setWakeMode(true);
                    sessionModeRef.current = "active";
                    armActiveSession();
                    playWakeChime();
                    startEngine();
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                  sipState === "listening" && wakeMode
                    ? "bg-red-600 text-white shadow-md hover:bg-red-700"
                    : "bg-gradient-to-r from-sky-500 via-indigo-500 to-fuchsia-500 text-white shadow-md hover:brightness-105"
                }`}
              >
                {sipState === "listening" && wakeMode ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> Close Hey Sip
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" /> Talk to Sip
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lastResponse) speak(lastResponse, { keepListening: wakeModeRef.current });
                }}
                disabled={!lastResponse}
                title="Repeat last reply"
                aria-label="Repeat last reply"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-stone-300 text-stone-700 transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleTypedSubmit} className="flex gap-1.5">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type command..."
                className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <button
                type="submit"
                aria-label="Send command"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-slate-800 dark:bg-indigo-500"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            <p className="mt-2 flex items-center gap-1 text-[9.5px] leading-tight text-stone-500 dark:text-stone-400">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600" />
              <span>
                Zero audio saved · Drag orb anywhere · &ldquo;Close ho jao&rdquo; se sab band.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

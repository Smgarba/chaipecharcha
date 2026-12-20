import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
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
  HEY_SIP_COMMAND_GROUPS,
  HEY_SIP_QUICK_CHIPS,
  isWakePhrase,
  parseHeySipCommand
} from "../utils/heySipEngine.js";

const STATE_META = {
  idle: {
    label: "'Hey Sip' boliye",
    badge: "Ready",
    dot: "bg-stone-400"
  },
  standby: {
    label: "'Hey Sip' sun raha hoon...",
    badge: "Hands-Free",
    dot: "bg-emerald-500 animate-pulse"
  },
  activated: {
    label: "Hey Sip, I'm listening!",
    badge: "Activated",
    dot: "bg-amber-400 animate-ping"
  },
  listening: {
    label: "Sun raha hoon... command boliye",
    badge: "Listening",
    dot: "bg-emerald-500 animate-pulse"
  },
  processing: {
    label: "Samajh raha hoon...",
    badge: "Processing",
    dot: "bg-amber-500 animate-pulse"
  },
  executing: {
    label: "Action kar raha hoon...",
    badge: "Executing",
    dot: "bg-sky-500 animate-pulse"
  },
  speaking: {
    label: "Jawab de raha hoon...",
    badge: "Speaking",
    dot: "bg-amber-500 animate-pulse"
  }
};

const ACTIVE_SESSION_MS = 18000;
const HUD_AUTO_HIDE_MS = 5500;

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
    voices.find((v) => /en-gb|en-us/i.test(v.lang)) ||
    null
  );
}

function playWakeChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // soft D5 -> A5 ding
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.07, now + i * 0.08 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.2);
    });
    setTimeout(() => {
      ctx.close?.().catch(() => {});
    }, 500);
  } catch {
    // ignore audio block
  }
}

function getEffectiveUnitPrice(item) {
  const firstVariant = Array.isArray(item?.variants) && item.variants[0];
  return Number(item?.price || 0) + Number(firstVariant?.priceDelta || 0);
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

  // Full chat drawer stays CLOSED on "Hey Sip" voice activation — user gets compact headless HUD!
  const [open, setOpen] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);
  const [sipState, setSipState] = useState("idle");
  // Hands-free wake mode ON by default so "Hey Sip" responds immediately without tapping every time
  const [wakeMode, setWakeMode] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [micError, setMicError] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Hey Sip! Hands-free voice assistant ready hai. Seedhe 'Hey Sip' boliye — bina panel khole voice command se sab kaam karega. Band karne ke liye 'Close ho jao' boliye."
    }
  ]);

  const [lastProduct, setLastProduct] = useState(null);
  const [lastMatchedProducts, setLastMatchedProducts] = useState([]);
  const [lastProductIdx, setLastProductIdx] = useState(0);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [lastResponse, setLastResponse] = useState("");
  const [featuredCoupons, setFeaturedCoupons] = useState([]);

  // Seamless single-engine refs (prevents Chrome mic drop between wake & command!)
  const recRef = useRef(null);
  const isRecognizingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const wakeModeRef = useRef(true);
  const sessionModeRef = useRef("standby"); // "standby" | "active"
  const activeTimerRef = useRef(null);
  const hudHideTimerRef = useRef(null);
  const restartTimerRef = useRef(null);
  const speakFallbackTimerRef = useRef(null);
  const lastHandledRef = useRef({ text: "", at: 0 });
  const listEndRef = useRef(null);
  const startEngineRef = useRef(null);
  const handleCommandRef = useRef(null);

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

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, messages, pendingConfirmation, lastProduct, featuredCoupons]);

  const isHiddenRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/delivery-partner");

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

  const scheduleRestart = useCallback((delayMs = 280) => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = setTimeout(() => {
      if (
        wakeModeRef.current &&
        !isSpeakingRef.current &&
        !document.hidden &&
        !isHiddenRoute
      ) {
        startEngineRef.current?.();
      }
    }, delayMs);
  }, [isHiddenRoute]);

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
        // Smoothly tuck away compact HUD after inactivity while keeping background wake-word listening ON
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
    setNeedsGesture(false);
    setOpen(false);
    setHudVisible(false);
    setTranscript("");
    setMicError("");
    setPendingConfirmation(null);
    setLastProduct(null);
    setFeaturedCoupons([]);
    setSipState("idle");
    // Close Support & FAQ floating widget and any open storefront drawers as well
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
        // Pause recognition ONLY while TTS talks so Hey Sip doesn't trigger itself!
        stopRecognition();
        isSpeakingRef.current = true;
        setSipState("speaking");

        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-IN";
        utter.rate = 1.05;
        utter.pitch = 1.0;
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
          if (keepListening && wakeModeRef.current) {
            setSipState(sessionModeRef.current === "active" ? "listening" : "standby");
            scheduleRestart(240);
          } else {
            setSipState("idle");
          }
        };

        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);

        // Safety fallback in case mobile Chrome stalls onend
        const estMs = Math.min(10000, Math.max(2500, text.length * 75));
        speakFallbackTimerRef.current = setTimeout(finish, estMs);
      } catch {
        isSpeakingRef.current = false;
        onDone?.();
        if (keepListening && wakeModeRef.current) scheduleRestart(240);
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
          if (!user) {
            onOpenAuth?.();
          } else {
            setOrderSidebarOpen?.(true);
          }
          break;
        case "open_orders_page":
          if (!user) {
            onOpenAuth?.();
          } else {
            navigate("/orders");
          }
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
      stopSpeaking,
      user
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

      // Keep UI headless on voice commands — show compact HUD pill instead of opening full panel!
      if (fromVoice && !open && res.intent !== "close_all" && res.intent !== "stop") {
        setHudVisible(true);
      }

      if (res.intent === "close_all") {
        const byeText = res.reply || "Theek hai, sab close kar diya!";
        setLastResponse(byeText);
        appendMessage("assistant", byeText);
        closeEverything();
        // Brief polite voice sign-off without restarting mic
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
      if (res.lastMatchedProducts !== undefined) {
        setLastMatchedProducts(res.lastMatchedProducts);
      }
      if (res.lastProductIdx !== undefined) setLastProductIdx(res.lastProductIdx);
      if (res.intent !== "show_offers") {
        setFeaturedCoupons([]);
      }

      if (res.action) {
        setSipState("executing");
        executeAction(res.action);
      }

      const replyText = res.reply || "Done!";
      setLastResponse(replyText);
      appendMessage("assistant", replyText);

      if (res.intent === "stop") {
        speak(replyText, { keepListening: wakeModeRef.current });
        return;
      }

      // Refresh active hands-free window so user can keep giving commands naturally
      armActiveSession();
      speak(replyText, { keepListening: wakeModeRef.current });
    },
    [
      appendMessage,
      armActiveSession,
      closeEverything,
      executeAction,
      muted,
      open,
      speak,
      ttsSupported
    ]
  );

  useEffect(() => {
    handleCommandRef.current = handleCommand;
  }, [handleCommand]);

  // Single continuous SpeechRecognition loop for both Wake Word & Commands
  const startEngine = useCallback(() => {
    if (isHiddenRoute || !speechSupported || !wakeModeRef.current) return;
    if (isRecognizingRef.current || isSpeakingRef.current || document.hidden) return;

    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) return;

    stopRecognition();
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      isRecognizingRef.current = true;
      setMicActive(true);
      setNeedsGesture(false);
      setMicError("");
      setSipState(sessionModeRef.current === "active" ? "listening" : "standby");
    };

    rec.onresult = (event) => {
      if (isSpeakingRef.current) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const raw = String(result[0]?.transcript || "").trim();
        if (!raw) continue;

        const isFinal = result.isFinal;

        if (sessionModeRef.current === "standby") {
          // Wait for "Hey Sip" (fuzzy Hinglish/Hindi match)
          if (isWakePhrase(raw)) {
            const inlineCmd = extractCommandAfterWake(raw);
            // If user said "Hey Sip <command>" in one breath, wait for final phrase so command isn't cut off
            if (inlineCmd && inlineCmd.length >= 2) {
              setHudVisible(true);
              setTranscript(raw);
              setSipState("activated");
              if (isFinal) {
                const now = Date.now();
                if (
                  lastHandledRef.current.text === inlineCmd.toLowerCase() &&
                  now - lastHandledRef.current.at < 1800
                ) {
                  continue;
                }
                lastHandledRef.current = { text: inlineCmd.toLowerCase(), at: now };
                playWakeChime();
                armActiveSession();
                handleCommandRef.current?.(inlineCmd, { fromVoice: true });
                return;
              }
            } else {
              // Pure wake word ("Hey Sip") — respond IMMEDIATELY with compact HUD (NO full panel!)
              const now = Date.now();
              if (
                lastHandledRef.current.text === "__wake__" &&
                now - lastHandledRef.current.at < 2000
              ) {
                continue;
              }
              lastHandledRef.current = { text: "__wake__", at: now };
              playWakeChime();
              // Never auto-open the full big panel on wake word!
              setHudVisible(true);
              setTranscript("");
              setSipState("activated");
              armActiveSession();
              const greet = "Hello! Bataiye, kya chahiye?";
              setLastResponse(greet);
              appendMessage("user", "Hey Sip!");
              appendMessage("assistant", greet);
              speak(greet, { keepListening: true });
              return;
            }
          }
        } else {
          // ACTIVE voice session: execute commands directly without repeating "Hey Sip"
          setTranscript(raw);
          setHudVisible(true);
          if (isFinal) {
            const cleaned = isWakePhrase(raw)
              ? extractCommandAfterWake(raw) || raw
              : raw;
            const normKey = cleaned.toLowerCase().trim();
            const now = Date.now();
            if (!normKey) continue;
            if (
              lastHandledRef.current.text === normKey &&
              now - lastHandledRef.current.at < 1500
            ) {
              continue;
            }
            lastHandledRef.current = { text: normKey, at: now };
            // If user repeats just "Hey Sip" while already active, greet briefly
            if (isWakePhrase(raw) && !extractCommandAfterWake(raw)) {
              playWakeChime();
              armActiveSession();
              const greet = "Ji, sun raha hoon! Boliye kya chahiye?";
              setLastResponse(greet);
              speak(greet, { keepListening: true });
              return;
            }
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
        setNeedsGesture(true);
        setMicError(
          "Browser ne mic permission block ki hai. Address bar ya Hey Sip icon se mic allow karein."
        );
        setWakeMode(false);
        setSipState("idle");
      } else if (event.error === "no-speech" || event.error === "aborted") {
        // Normal silence timeout — silently restart in onend
      } else if (event.error === "audio-capture") {
        setMicError("Koi microphone detect nahi hua.");
        setWakeMode(false);
        setSipState("idle");
      }
    };

    rec.onend = () => {
      isRecognizingRef.current = false;
      recRef.current = null;
      setMicActive(false);
      if (wakeModeRef.current && !isSpeakingRef.current && !document.hidden) {
        scheduleRestart(260);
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
      setNeedsGesture(true);
    }
  }, [
    appendMessage,
    armActiveSession,
    isHiddenRoute,
    scheduleRestart,
    speak,
    speechSupported,
    stopRecognition
  ]);

  useEffect(() => {
    startEngineRef.current = startEngine;
  }, [startEngine]);

  // Auto-start hands-free listening on mount & whenever wakeMode toggles ON
  useEffect(() => {
    if (isHiddenRoute || !speechSupported || !wakeMode) {
      stopRecognition();
      if (!isSpeakingRef.current) setSipState("idle");
      return;
    }

    startEngine();

    // If browser blocked auto-start before user gesture, arm it on the very first click/tap/key!
    const onFirstGesture = () => {
      if (
        wakeModeRef.current &&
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
      } else if (wakeModeRef.current && !isSpeakingRef.current) {
        scheduleRestart(250);
      }
    };

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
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

  if (isHiddenRoute) return null;

  const stateInfo = STATE_META[sipState] || STATE_META.idle;
  const isBusy =
    sipState === "activated" ||
    sipState === "listening" ||
    sipState === "processing" ||
    sipState === "executing" ||
    sipState === "speaking";

  const handleManualOrbClick = () => {
    setMicError("");
    if (!wakeMode && speechSupported) {
      wakeModeRef.current = true;
      setWakeMode(true);
      sessionModeRef.current = "active";
      setHudVisible(true);
      playWakeChime();
      armActiveSession();
      startEngine();
      return;
    }
    setOpen(true);
    setHudVisible(false);
  };

  const handleTapToSpeak = () => {
    setMicError("");
    if (!speechSupported) {
      setMicError(
        "Browser mein voice recognition supported nahi hai. Neeche type karke command dein."
      );
      return;
    }
    stopSpeaking();
    playWakeChime();
    wakeModeRef.current = true;
    setWakeMode(true);
    sessionModeRef.current = "active";
    armActiveSession();
    if (!isRecognizingRef.current) {
      startEngine();
    } else {
      setSipState("listening");
    }
  };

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
      className={`fixed left-3 bottom-20 lg:left-6 lg:bottom-6 ${open || hudVisible ? "z-50" : "z-30"}`}
    >
      {/* 1) COMPACT HEADLESS VOICE HUD (shown on "Hey Sip" voice activation — NO full panel!) */}
      {!open && hudVisible && (
        <div className="mb-2 w-[calc(100vw-24px)] max-w-[330px] overflow-hidden rounded-2xl border border-amber-400/50 bg-stone-950/95 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-stone-950 shadow-md">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold tracking-wide text-amber-300">
                    HEY SIP
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-stone-200">
                    <span className={`h-1.5 w-1.5 rounded-full ${stateInfo.dot}`} />
                    {stateInfo.badge}
                  </span>
                </div>
                <p className="truncate text-[11px] text-stone-200">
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

          {/* Animated mini waveform */}
          {isBusy && (
            <div className="mt-2 flex h-3.5 items-end justify-center gap-1" aria-hidden="true">
              {[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45, 0.75, 0.55].map((h, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-full animate-pulse ${
                    sipState === "speaking" ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                  style={{
                    height: `${Math.round(h * 13)}px`,
                    animationDelay: `${i * 75}ms`
                  }}
                />
              ))}
            </div>
          )}

          {/* Inline quick confirmation if user triggered Clear Cart / Checkout / Add Last Product by voice */}
          {pendingConfirmation && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 px-2.5 py-1.5">
              <span className="truncate text-[10px] font-semibold text-amber-200">
                {pendingConfirmation.label}
              </span>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={handleConfirmPending}
                  className="rounded-lg bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-stone-950"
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

      {/* 2) FLOATING COMPACT BUTTON (when full panel is closed) */}
      {!open ? (
        <button
          type="button"
          onClick={handleManualOrbClick}
          aria-label="Hey Sip Voice Assistant"
          className={`group relative inline-flex min-h-[44px] items-center gap-2 rounded-full border-b-4 border-amber-800 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 px-3.5 py-2.5 text-xs font-bold text-stone-950 shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 sm:px-4 sm:py-3 ${
            micActive ? "ring-4 ring-emerald-400/45" : ""
          }`}
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            {micActive && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60" />
            )}
            {wakeMode ? (
              <Mic className="relative h-4 w-4 text-stone-950" />
            ) : (
              <MicOff className="relative h-4 w-4 text-stone-950/75" />
            )}
          </span>
          <span className="hidden sm:inline">
            {micActive
              ? "Hey Sip"
              : needsGesture
              ? "Tap to enable Hey Sip"
              : wakeMode
              ? "Hey Sip"
              : "Hey Sip Off"}
          </span>
          {micActive && (
            <span
              className="h-2 w-2 rounded-full bg-emerald-950 sm:ml-0.5"
              title="Listening for 'Hey Sip'"
            />
          )}
        </button>
      ) : (
        /* 3) FULL PANEL (only when manually opened by user tap or 'open assistant' command) */
        <div className="flex h-[min(540px,76vh)] w-[calc(100vw-24px)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-amber-200/80 bg-[#FAF7F2] shadow-2xl dark:border-stone-700 dark:bg-stone-900">
          {/* Header */}
          <div className="relative bg-gradient-to-r from-stone-950 via-stone-900 to-amber-950 px-4 py-3 text-white">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-stone-950 shadow-md ${
                    isBusy ? "ring-4 ring-amber-400/35" : ""
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold tracking-tight">HEY SIP</h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      <span className={`h-1.5 w-1.5 rounded-full ${stateInfo.dot}`} />
                      {stateInfo.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-300">
                    Hands-free · {stateInfo.label}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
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
                  setWakeMode((w) => !w);
                }}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                  !speechSupported
                    ? "cursor-not-allowed bg-stone-700 text-stone-400"
                    : wakeMode
                    ? "bg-emerald-500 text-stone-950"
                    : "bg-stone-700 text-stone-200 hover:bg-stone-600"
                }`}
              >
                {!speechSupported ? "Unsupported" : wakeMode ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {/* Live animated waveform bar */}
          {isBusy && (
            <div className="flex items-center justify-center gap-2 border-b border-amber-200/60 bg-amber-50/90 px-4 py-2 dark:border-stone-800 dark:bg-amber-950/30">
              <div className="flex h-5 items-end gap-1" aria-hidden="true">
                {[0.5, 1, 0.7, 0.95, 0.45, 0.85, 0.6].map((h, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full ${
                      sipState === "speaking" ? "bg-amber-600" : "bg-emerald-600"
                    } animate-pulse`}
                    style={{
                      height: `${Math.round(h * 18)}px`,
                      animationDelay: `${i * 90}ms`
                    }}
                  />
                ))}
              </div>
              <p className="truncate text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                {transcript || stateInfo.label}
              </p>
            </div>
          )}

          {/* Conversation & Contextual Cards */}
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
                    ? "ml-auto rounded-br-sm bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950"
                    : "rounded-bl-sm border border-stone-200 bg-white text-stone-800 shadow-xs dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                }`}
              >
                {m.text}
              </div>
            ))}

            {/* Product Preview Card */}
            {lastProduct && (
              <div className="rounded-2xl border border-amber-200 bg-white p-2.5 shadow-sm dark:border-stone-700 dark:bg-stone-800">
                <div className="flex items-center gap-2.5">
                  {lastProduct.imageUrl ? (
                    <img
                      src={lastProduct.imageUrl}
                      alt={lastProduct.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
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
                      className="shrink-0 rounded-xl bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-700"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Offers Card */}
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

            {/* Confirmation Card */}
            {pendingConfirmation && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-2.5 dark:border-amber-800 dark:bg-amber-950/40">
                <p className="text-[11px] font-bold text-amber-950 dark:text-amber-200">
                  {pendingConfirmation.label}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmPending}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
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

            {/* Quick Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {HEY_SIP_QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleCommand(chip, { fromVoice: false })}
                  className="rounded-full border border-stone-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-700 transition hover:border-amber-500 hover:bg-amber-50 hover:text-amber-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-amber-500"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Collapsible Command Guide */}
            <div className="rounded-2xl border border-stone-200 bg-white/80 dark:border-stone-800 dark:bg-stone-950/60">
              <button
                type="button"
                onClick={() => setShowGuide((g) => !g)}
                className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-bold text-stone-700 dark:text-stone-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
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
                      <p className="font-bold text-amber-800 dark:text-amber-400">{g.title}</p>
                      <ul className="mt-0.5 space-y-0.5 text-stone-600 dark:text-stone-400">
                        {g.commands.map((cmd) => (
                          <li key={cmd}>• {cmd}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <div>
                    <p className="font-bold text-red-700 dark:text-red-400">Close Everything</p>
                    <ul className="mt-0.5 space-y-0.5 text-stone-600 dark:text-stone-400">
                      <li>• Close ho jao / Sab band karo / Bye Sip</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <div ref={listEndRef} />
          </div>

          {/* Controls Footer */}
          <div className="border-t border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (sipState === "listening" && wakeMode) {
                    closeEverything();
                  } else {
                    handleTapToSpeak();
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                  sipState === "listening" && wakeMode
                    ? "bg-red-600 text-white shadow-md hover:bg-red-700"
                    : "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 shadow-md hover:brightness-105"
                }`}
              >
                {sipState === "listening" && wakeMode ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> Close Hey Sip
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" /> Start Listening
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
                placeholder="Type command (e.g. ek adrak chai add karo)..."
                className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              />
              <button
                type="submit"
                aria-label="Send command"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            <p className="mt-2 flex items-center gap-1 text-[9.5px] leading-tight text-stone-500 dark:text-stone-400">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600" />
              <span>
                Zero audio saved · &ldquo;Close ho jao&rdquo; se sab band ho jayega · Tab open hone par hands-free active.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

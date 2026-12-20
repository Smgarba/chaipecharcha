import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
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
  HEY_SIP_COMMAND_GROUPS,
  HEY_SIP_QUICK_CHIPS,
  parseHeySipCommand
} from "../utils/heySipEngine.js";

const STATE_META = {
  idle: {
    label: "Tap mic ya 'Hey Sip' boliye",
    badge: "Ready",
    dot: "bg-stone-400"
  },
  activated: {
    label: "Hey Sip, I'm listening!",
    badge: "Activated",
    dot: "bg-amber-500 animate-ping"
  },
  listening: {
    label: "Sun raha hoon... apni command boliye",
    badge: "Listening",
    dot: "bg-emerald-500 animate-pulse"
  },
  processing: {
    label: "Command samajh raha hoon...",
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
    dot: "bg-amber-600 animate-pulse"
  }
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
    voices.find((v) => /en-gb|en-us/i.test(v.lang)) ||
    null
  );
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

  const [open, setOpen] = useState(false);
  const [sipState, setSipState] = useState("idle");
  const [wakeMode, setWakeMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [micError, setMicError] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Hey Sip! Main Chai Pe Charcha ka smart voice assistant hoon. Boliye ya type karein — 'Chai dikhao', 'Ek adrak chai add karo', 'Cart dikhao', ya 'Show offers'."
    }
  ]);

  const [lastProduct, setLastProduct] = useState(null);
  const [lastMatchedProducts, setLastMatchedProducts] = useState([]);
  const [lastProductIdx, setLastProductIdx] = useState(0);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [lastResponse, setLastResponse] = useState("");
  const [featuredCoupons, setFeaturedCoupons] = useState([]);

  const cmdRecRef = useRef(null);
  const wakeRecRef = useRef(null);
  const wakeModeRef = useRef(false);
  const isListeningCmdRef = useRef(false);
  const listEndRef = useRef(null);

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
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingConfirmation, lastProduct, featuredCoupons]);

  const isHiddenRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/delivery-partner");

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, [ttsSupported]);

  const stopCommandRecognition = useCallback(() => {
    isListeningCmdRef.current = false;
    if (cmdRecRef.current) {
      try {
        cmdRecRef.current.onend = null;
        cmdRecRef.current.stop();
      } catch {
        // ignore
      }
      cmdRecRef.current = null;
    }
  }, []);

  const stopWakeRecognition = useCallback(() => {
    if (wakeRecRef.current) {
      try {
        wakeRecRef.current.onend = null;
        wakeRecRef.current.stop();
      } catch {
        // ignore
      }
      wakeRecRef.current = null;
    }
  }, []);

  const speak = useCallback(
    (text, { listenAfter = false } = {}) => {
      if (!text) return;
      if (muted || !ttsSupported) {
        setSipState(listenAfter ? "listening" : "idle");
        if (listenAfter) {
          startCommandListenRef.current?.();
        }
        return;
      }
      try {
        stopSpeaking();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-IN";
        utter.rate = 1.02;
        utter.pitch = 1.0;
        const voice = getPreferredVoice();
        if (voice) utter.voice = voice;
        setSipState("speaking");
        utter.onend = () => {
          setSipState(listenAfter ? "listening" : "idle");
          if (listenAfter) {
            startCommandListenRef.current?.();
          }
        };
        utter.onerror = () => {
          setSipState("idle");
        };
        window.speechSynthesis.speak(utter);
      } catch {
        setSipState("idle");
      }
    },
    [muted, ttsSupported, stopSpeaking]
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
        case "stop":
          stopSpeaking();
          stopCommandRecognition();
          setWakeMode(false);
          break;
        case "go_back":
          navigate(-1);
          break;
        case "go_home":
          navigate("/");
          window.scrollTo({ top: 0, behavior: "smooth" });
          break;
        case "show_help":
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
      dispatchStoreFilter,
      navigate,
      onOpenAuth,
      onOpenWallet,
      setCart,
      setCartOpen,
      setOrderSidebarOpen,
      setSearchQuery,
      stopCommandRecognition,
      stopSpeaking,
      user
    ]
  );

  const handleCommand = useCallback(
    (rawText) => {
      const text = String(rawText || "").trim();
      if (!text) return;
      setMicError("");
      setTranscript("");
      setSipState("processing");
      appendMessage("user", text);

      const res = parseHeySipCommand(text, contextRef.current);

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
      speak(replyText, { listenAfter: Boolean(res.listenNext) });
    },
    [appendMessage, executeAction, speak]
  );

  const startCommandListenRef = useRef(null);

  const startCommandListen = useCallback(() => {
    setMicError("");
    if (!speechSupported) {
      setMicError(
        "Aapke browser mein voice recognition supported nahi hai. Neeche type karke command dein."
      );
      return;
    }
    stopSpeaking();
    stopWakeRecognition();
    stopCommandRecognition();

    const SpeechRec = getSpeechRecognitionCtor();
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalTranscript = "";
    isListeningCmdRef.current = true;
    setOpen(true);
    setSipState("listening");
    setTranscript("");

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += `${res[0].transcript} `;
        } else {
          interim += res[0].transcript;
        }
      }
      setTranscript((finalTranscript + interim).trim());
    };

    rec.onerror = (event) => {
      isListeningCmdRef.current = false;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicError(
          "Mic permission denied hai. Browser address bar se microphone allow karein ya type karein."
        );
        setWakeMode(false);
      } else if (event.error === "no-speech") {
        setMicError("Kuch sunai nahi diya — mic dabakar phir se boliye.");
      } else if (event.error !== "aborted") {
        setMicError("Voice recognition error. Dobara try karein ya type karein.");
      }
      setSipState("idle");
    };

    rec.onend = () => {
      isListeningCmdRef.current = false;
      cmdRecRef.current = null;
      const spoken = finalTranscript.trim();
      if (spoken) {
        handleCommand(spoken);
      } else {
        setSipState("idle");
      }
    };

    cmdRecRef.current = rec;
    try {
      rec.start();
    } catch {
      isListeningCmdRef.current = false;
      setSipState("idle");
      setMicError("Mic start nahi ho paya. Dobara tap karein.");
    }
  }, [
    handleCommand,
    speechSupported,
    stopCommandRecognition,
    stopSpeaking,
    stopWakeRecognition
  ]);

  useEffect(() => {
    startCommandListenRef.current = startCommandListen;
  }, [startCommandListen]);

  // Optional Mode A: Wake Word Listener ("Hey Sip" / "Hello Sip") while tab is active
  useEffect(() => {
    if (isHiddenRoute || !wakeMode || !speechSupported) {
      stopWakeRecognition();
      return;
    }
    let cancelled = false;
    const SpeechRec = getSpeechRecognitionCtor();

    const bootWake = () => {
      if (cancelled || !wakeModeRef.current || isListeningCmdRef.current) return;
      if (document.hidden) return;
      stopWakeRecognition();

      const rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = String(event.results[i][0]?.transcript || "").toLowerCase();
          if (/\b(hey|hello|hi)\s+(sip|ship)\b/.test(phrase)) {
            const after = phrase.replace(/.*?\b(?:hey|hello|hi)\s+(?:sip|ship)\b/i, "").trim();
            stopWakeRecognition();
            setOpen(true);
            setSipState("activated");
            if (after && event.results[i].isFinal && after.length > 2) {
              handleCommand(after);
            } else {
              appendMessage("user", "Hey Sip!");
              appendMessage("assistant", "Hello! Bataiye, kya chahiye?");
              speak("Hello! Bataiye, kya chahiye?", { listenAfter: true });
            }
            return;
          }
        }
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setWakeMode(false);
          setMicError(
            "Wake word ke liye microphone permission zaroori hai."
          );
        }
      };

      rec.onend = () => {
        wakeRecRef.current = null;
        if (!cancelled && wakeModeRef.current && !isListeningCmdRef.current && !document.hidden) {
          setTimeout(bootWake, 600);
        }
      };

      wakeRecRef.current = rec;
      try {
        rec.start();
      } catch {
        // Retry once user interacts again
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopWakeRecognition();
      } else if (wakeModeRef.current && !isListeningCmdRef.current) {
        bootWake();
      }
    };

    bootWake();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      stopWakeRecognition();
    };
  }, [
    appendMessage,
    handleCommand,
    isHiddenRoute,
    speak,
    speechSupported,
    stopWakeRecognition
  ]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopCommandRecognition();
      stopWakeRecognition();
    };
  }, [stopCommandRecognition, stopSpeaking, stopWakeRecognition]);

  if (isHiddenRoute) return null;

  const stateInfo = STATE_META[sipState] || STATE_META.idle;
  const isBusy =
    sipState === "activated" ||
    sipState === "listening" ||
    sipState === "processing" ||
    sipState === "speaking";

  const handleConfirmPending = () => {
    if (!pendingConfirmation) return;
    handleCommand("Haan confirm kar do");
  };

  const handleCancelPending = () => {
    setPendingConfirmation(null);
    const msg = "Theek hai, cancel kar diya.";
    appendMessage("assistant", msg);
    speak(msg);
  };

  const handleTypedSubmit = (e) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const val = typedInput.trim();
    setTypedInput("");
    handleCommand(val);
  };

  return (
    <div
      className={`fixed left-3 bottom-20 lg:left-6 lg:bottom-6 ${open ? "z-50" : "z-30"}`}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMicError("");
          }}
          aria-label="Open Hey Sip Voice Assistant"
          className={`group relative inline-flex min-h-[44px] items-center gap-2 rounded-full border-b-4 border-amber-800 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 px-3.5 py-2.5 text-xs font-bold text-stone-950 shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 sm:px-4 sm:py-3 ${
            wakeMode ? "ring-4 ring-emerald-400/50" : ""
          }`}
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            {wakeMode && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
            )}
            <Mic className="relative h-4 w-4 text-stone-950" />
          </span>
          <span className="hidden sm:inline">Hey Sip</span>
          {wakeMode && (
            <span className="h-2 w-2 rounded-full bg-emerald-950 sm:ml-0.5" title="Wake word ON" />
          )}
        </button>
      ) : (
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
                    Powered by Chai Pe Charcha · {stateInfo.label}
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
                  onClick={() => {
                    stopSpeaking();
                    stopCommandRecognition();
                    setOpen(false);
                  }}
                  aria-label="Close Hey Sip"
                  className="rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white"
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
                <span>Wake word &ldquo;Hey Sip&rdquo;</span>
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
          {(sipState === "listening" || sipState === "activated" || sipState === "speaking") && (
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
                        speak(msg);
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

            {/* Confirmation Card for clear_cart / checkout / add_last_product */}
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
                  onClick={() => handleCommand(chip)}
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
                  if (sipState === "listening") {
                    stopCommandRecognition();
                    setSipState("idle");
                  } else {
                    startCommandListen();
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                  sipState === "listening"
                    ? "bg-red-600 text-white shadow-md hover:bg-red-700"
                    : "bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 shadow-md hover:brightness-105"
                }`}
              >
                {sipState === "listening" ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> Stop Listening
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" /> Tap to Speak
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lastResponse) speak(lastResponse);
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
                Zero audio saved · Free Web Speech API · Background/lock-screen listening browser allow nahi karta.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

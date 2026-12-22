// Hey Sip — Pure JavaScript Command-Based Voice Engine (₹0 free, zero paid LLM)
// Dynamically matches live catalog `menuItems`, `publicCoupons`, and `storeSettings`.

import {
  matchIdentityOrCompany,
  matchIppKnowledge,
  matchKitchenAndSchedule,
  matchOffTopicRefusal,
  matchSmallTalk,
  matchWakeCheckPhrase,
  UNCONFIRMED_INFO_REPLY
} from "./heySipKnowledgeBase.js";
import {
  detectLanguageAndStyle,
  getLocalizedPhrase,
  matchLanguageSwitchCommand
} from "./heySipLanguage.js";
import { normalizeHinglishText } from "./heySipNormalizer.js";
import {
  matchAbuseOrThreat,
  matchIndoriConversation,
  matchMasterSpecPolicies
} from "./heySipIndoriDataset.js";
import { answerFestivalQuery, getActiveFestivalWish } from "./heySipFestivals.js";

export const HEY_SIP_QUICK_CHIPS = [
  "Chai dikhao",
  "Snacks dikhao",
  "Show offers",
  "Cart dikhao",
  "Track my order",
  "Delivery timings kya hain?"
];

export const HEY_SIP_COMMAND_GROUPS = [
  {
    id: "basic",
    title: "Basic",
    commands: [
      "Hey Sip / Hello Sip",
      "Stop / Cancel",
      "Go back / Go home",
      "Help me / Repeat / Thank you"
    ]
  },
  {
    id: "menu",
    title: "Menu",
    commands: [
      "Open menu / Show all items",
      "Chai dikhao / Snacks dikhao",
      "Cold drinks dikhao",
      "Search <item> / Kya available hai?"
    ]
  },
  {
    id: "product",
    title: "Product (Live Catalog)",
    commands: [
      "<Product> dikhao",
      "Ek / do <product> add karo",
      "Iski price kya hai? / Details batao",
      "Next / Previous product dikhao"
    ]
  },
  {
    id: "cart",
    title: "Cart",
    commands: [
      "Cart dikhao / Total batao",
      "Increase / Decrease quantity",
      "Remove <product>",
      "Clear cart (asks confirmation)"
    ]
  },
  {
    id: "orders",
    title: "Orders",
    commands: [
      "Checkout / Place my order (confirms)",
      "Track my order / Order status batao",
      "My previous orders dikhao",
      "Order details batao"
    ]
  },
  {
    id: "info",
    title: "Offers & Info",
    commands: [
      "Show offers / Koi coupon hai?",
      "Delivery charges kitne hain?",
      "Minimum order / Delivery timings",
      "Kya Indore mein delivery available hai?"
    ]
  }
];

const QTY_WORDS = [
  { words: ["ek", "एक", "one", "single", "1"], value: 1 },
  { words: ["do", "दो", "two", "double", "2"], value: 2 },
  { words: ["teen", "तीन", "three", "3"], value: 3 },
  { words: ["char", "chaar", "चार", "four", "4"], value: 4 },
  { words: ["paanch", "panch", "पांच", "पाँच", "five", "5"], value: 5 },
  { words: ["chhe", "che", "छह", "six", "6"], value: 6 },
  { words: ["saat", "सात", "seven", "7"], value: 7 },
  { words: ["aath", "आठ", "eight", "8"], value: 8 },
  { words: ["nau", "नौ", "nine", "9"], value: 9 },
  { words: ["das", "दस", "ten", "10"], value: 10 }
];

const TOKEN_ALIASES = {
  tea: "chai",
  chaye: "chai",
  chay: "chai",
  chaai: "chai",
  chaii: "chai",
  try: "chai",
  adrak: "ginger",
  adarak: "ginger",
  adhrak: "ginger",
  ginger: "adrak",
  samose: "samosa",
  samosas: "samosa",
  samusa: "samosa",
  chais: "chai",
  coffees: "coffee",
  cofee: "coffee",
  koffee: "coffee",
  drinks: "drink",
  snacks: "snack",
  snaks: "snack",
  buns: "bun",
  ban: "bun",
  maska: "maska",
  masca: "maska",
  maggie: "maggi",
  magi: "maggi",
  pohas: "poha",
  pohe: "poha",
  pohaa: "poha",
  kulhads: "kulhad",
  kulad: "kulhad",
  kulhar: "kulhad",
  kullad: "kulhad",
  elaichi: "elaichi",
  elachi: "elaichi",
  ilaichi: "elaichi",
  ilachi: "elaichi",
  cardamom: "elaichi",
  kesar: "kesar",
  saffron: "kesar",
  flasks: "flask",
  thanda: "cold",
  garam: "hot",
  kart: "cart",
  minu: "menu"
};

const STOP_WORDS = new Set([
  "hey", "hello", "hi", "sip", "bhai", "please", "plz", "zara", "thoda",
  "dikhao", "dikha", "dikhaiye", "show", "open", "kholo", "khol", "batao", "bata", "bataiye",
  "karo", "kar", "kardo", "do", "de", "dijiye", "lagao", "daalo", "dalo",
  "mein", "me", "mai", "my", "mera", "meri", "mere", "cart", "bag", "basket",
  "add", "remove", "hatao", "hata", "nikalo", "delete", "from", "to", "into", "in",
  "hai", "hain", "kya", "kitna", "kitni", "kitne", "ka", "ki", "ke", "ko", "se", "par", "pe",
  "is", "this", "that", "iski", "iska", "iske", "it", "ise", "isko", "ye", "yeh", "wo",
  "price", "rate", "cost", "daam", "dam", "details", "detail", "info", "about",
  "item", "items", "product", "products", "all", "sab", "sabhi", "available", "menu", "search", "find", "dhundo",
  "please", "mujhe", "humko", "chahiye", "want", "need", "for", "and", "aur", "ya", "or", "the", "a", "an",
  "order", "orders", "wali", "wala", "wale", "one", "ek", "teen", "char", "chaar", "paanch", "panch"
]);

function normalizeRaw(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, "")
    .replace(/[!?.,;:|/\\()[\]{}"“”।]+/g, " ")
    .replace(/\b(?:kart|kard)\b/g, "cart")
    .replace(/\b(?:minu|meenu)\b/g, "menu")
    .replace(/\s+/g, " ")
    .trim();
}

// Fuzzy phonetic wake word matcher covering common Indian-English, 1-word & Hindi STT mishearings
const WAKE_WORD_REGEX = /(?:^|\s)(?:(?:hey|hello|hi|he|hay|heyy|ok|okay|oye|sun|suno|a|eh)\s+)?(?:sip|ship|sirf|zip|seep|sep|tip|chip|seat|sic|sif|shep|sid|shib|skip|sup|sit|sippi|सिप|सीप|शिप|सिर्फ|सिर्फ़)\b|\b(?:heysip|hesip|heyship|haysip|hisip|hellosip|heycip|heysirf|hysirf|hisirf|haysirf|hellosirf)\b/i;
const STRICT_WAKE_PREFIX_REGEX = /(?:^|\s)(?:hey|hello|hi|he|hay|heyy|ok|okay|oye|sun|suno|eh)\s+(?:sip|ship|sirf|zip|seep|sep|tip|chip|seat|sic|sif|shep|sid|shib|skip|sup|sit|sippi|सिप|सीप|शिप|सिर्फ|सिर्फ़)\b|\b(?:heysip|hesip|heyship|haysip|hisip|hellosip|heycip|heysirf|hysirf|hisirf|haysirf|hellosirf)\b/i;
const HINDI_WAKE_REGEX = /(हे|हाय|हेलो|ओके|सुनो)\s*(सिप|सीप|शिप|सिर्फ|सिर्फ़)/i;

export function getSiriGreeting(user = null, lang = "en", now = new Date()) {
  const base = "Hello! I'm Sip, and I'm ready to help you. What can I do for you?";
  const activeFest = getActiveFestivalWish(now, user, lang === "hinglish" ? "hinglish" : "en");
  if (activeFest?.wish) {
    return `${base} ${activeFest.wish}`;
  }
  return base;
}

// Detect when user mistakenly calls Siri, Alexa, Alex, or Google Assistant
const OTHER_ASSISTANT_REGEX = /(?:^|\s)(?:(?:hey|hi|hello|ok|okay|oye|sun|suno)\s+)(?:siri|alexa|alex|google|cortana|bixby|सिरी|अलेक्सा|एलेक्स)\b|^(?:siri|alexa|alex|सिरी|अलेक्सा|एलेक्स)$/i;

export function isOtherAssistantCall(input) {
  const norm = normalizeRaw(input);
  if (!norm) return false;
  return OTHER_ASSISTANT_REGEX.test(norm);
}

export function getOtherAssistantReply(lang = "hinglish") {
  if (lang === "en") {
    return "My name is Sip! I'm not Siri or Alexa. How can I help you at Chuskify?";
  }
  return "Mera naam Sip hai! Main Siri ya Alexa nahi hoon.";
}

export function isWakePhrase(input) {
  const norm = normalizeRaw(input);
  if (!norm) return false;
  if (STRICT_WAKE_PREFIX_REGEX.test(norm) || HINDI_WAKE_REGEX.test(norm)) return true;
  if (/^(hey|hello|hi|he|hay|a|ok|okay)?\s*(sip|ship|sirf|zip|seep|sep|sippi|सिप|सीप|शिप|सिर्फ|सिर्फ़)$/.test(norm)) return true;
  return false;
}

export function extractCommandAfterWake(input) {
  const raw = normalizeRaw(input);
  if (!raw) return "";
  if (HINDI_WAKE_REGEX.test(raw)) {
    return raw.replace(HINDI_WAKE_REGEX, " ").replace(/\s+/g, " ").trim();
  }
  const match = raw.match(STRICT_WAKE_PREFIX_REGEX);
  if (match && typeof match.index === "number") {
    return raw.slice(match.index + match[0].length).trim();
  }
  return stripWakeWord(raw);
}

export function stripWakeWord(input) {
  let text = normalizeRaw(input);
  text = text.replace(/\b(?:heysip|hesip|heyship|haysip|hisip|hellosip|heycip|heysirf|hysirf|hisirf|haysirf|hellosirf)\b\s*/i, "").trim();
  // Preserve "sirf online" so company_online intent still matches
  if (/^sirf\s+online\b/i.test(text)) return text;
  text = text.replace(/^(?:(?:hey|hello|hi|he|hay|heyy|ok|okay|oye|sun|suno|eh)\s+)?(?:sip|ship|sirf|zip|seep|sep|tip|chip|seat|sic|sif|shep|sid|shib|skip|sup|sit|sippi|सिप|सीप|शिप|सिर्फ|सिर्फ़)\b\s*/i, "").trim();
  if (WAKE_WORD_REGEX.test(text) && text.split(" ").length <= 2) {
    text = text.replace(HINDI_WAKE_REGEX, "").trim();
  }
  return text;
}

export function extractQuantity(text) {
  const tokens = normalizeRaw(text).split(" ").filter(Boolean);
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      const n = parseInt(tok, 10);
      if (n >= 1 && n <= 20) return n;
    }
    for (const entry of QTY_WORDS) {
      if (entry.words.includes(tok)) {
        // Avoid treating "kar do" or "bata do" or "add kar do" as quantity 2
        if (tok === "do") {
          const idx = tokens.indexOf("do");
          const prev = idx > 0 ? tokens[idx - 1] : "";
          const next = idx < tokens.length - 1 ? tokens[idx + 1] : "";
          if (["kar", "bata", "dikha", "de", "hat", "hata", "khol", "lag", "daal", "dal", "clear", "open", "send", "cancel", "stop", "please", "order"].includes(prev)) {
            continue;
          }
          if (idx === tokens.length - 1 && !["add", "daal", "dal", "chahiye", "plate", "cup"].includes(next)) {
            // Trailing "do" in Hinglish usually means "give/please do" unless preceded by a quantity cue
            continue;
          }
        }
        return entry.value;
      }
    }
  }
  return null;
}

function singularize(token) {
  const t = TOKEN_ALIASES[token] || token;
  if (t.length > 4 && t.endsWith("es") && !t.endsWith("ches")) {
    const base = t.slice(0, -1);
    return TOKEN_ALIASES[base] || base;
  }
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) {
    return t.slice(0, -1);
  }
  return t;
}

function getEffectiveTokens(text) {
  const raw = normalizeRaw(text).split(" ").filter(Boolean);
  const out = [];
  for (const tok of raw) {
    if (STOP_WORDS.has(tok)) continue;
    if (/^\d+$/.test(tok)) continue;
    out.push(tok);
  }
  return out;
}

function getEffectivePrice(item) {
  if (!item) return 0;
  const firstVariant = Array.isArray(item.variants) && item.variants[0];
  return Number(item.price || 0) + Number(firstVariant?.priceDelta || 0);
}

function scoreMenuItem(item, queryNorm, queryTokens) {
  const nameNorm = normalizeRaw(item.name);
  const descNorm = normalizeRaw(item.description || "");
  const catNorm = normalizeRaw(item.category || "");
  const nameTokens = nameNorm.split(" ").filter(Boolean);
  const nameCanon = nameTokens.map(singularize);
  const catCanon = catNorm.split(" ").filter(Boolean).map(singularize);
  const descCanon = descNorm.split(" ").filter(Boolean).map(singularize);

  let score = 0;

  // Exact full name inside query (strongest signal!)
  if (nameNorm && queryNorm.includes(nameNorm)) {
    score += 120 + nameNorm.length;
  }

  // Query itself (stripped) matches full name
  const cleanedQuery = queryTokens.join(" ");
  if (cleanedQuery && cleanedQuery.length >= 3 && nameNorm.includes(cleanedQuery)) {
    score += 75;
  }

  let matchedTokens = 0;
  for (const rawTok of queryTokens) {
    const tok = singularize(rawTok);
    const alias = TOKEN_ALIASES[tok];
    if (nameCanon.includes(tok) || (alias && nameCanon.includes(alias))) {
      score += 34;
      matchedTokens++;
    } else if (nameTokens.some((nt) => nt.startsWith(tok) && tok.length >= 3)) {
      score += 22;
      matchedTokens++;
    } else if (catCanon.includes(tok) || (alias && catCanon.includes(alias))) {
      score += 12;
      matchedTokens++;
    } else if (descCanon.includes(tok) || (alias && descCanon.includes(alias))) {
      score += 7;
    } else if (tok === "masala" && nameNorm.includes("kulhad")) {
      // Gentle alias when no dedicated masala chai exists in catalog
      score += 14;
    } else if (tok === "ginger" && nameNorm.includes("adrak")) {
      score += 34;
      matchedTokens++;
    } else if (tok === "adrak" && nameNorm.includes("ginger")) {
      score += 34;
      matchedTokens++;
    } else if (tok === "cold" && (catNorm.includes("cold") || nameNorm.includes("cold") || nameNorm.includes("iced"))) {
      score += 24;
      matchedTokens++;
    }
  }

  // Bonus if all query tokens matched the product name/category
  if (queryTokens.length > 0 && matchedTokens === queryTokens.length) {
    score += 20;
  }

  // Slight tie-breaker for best sellers & available items
  if (score > 0 && item.isAvailable) score += 2;
  if (score > 0 && item.isBestSeller) score += 1;

  return score;
}

export function findMatchingProducts(text, menuItems = []) {
  if (!Array.isArray(menuItems) || menuItems.length === 0) return [];
  const norm = normalizeRaw(text);
  const queryTokens = getEffectiveTokens(text);
  if (queryTokens.length === 0) return [];

  const scored = menuItems
    .map((item) => ({ item, score: scoreMenuItem(item, norm, queryTokens) }))
    .filter((x) => x.score >= 22)
    .sort((a, b) => b.score - a.score);

  return scored;
}

function findMatchingCategory(text, menuItems = []) {
  const norm = normalizeRaw(text);
  const categories = Array.from(new Set((menuItems || []).map((m) => m.category).filter(Boolean)));
  if (categories.length === 0) return null;

  // Explicit category keyword groups
  const wantChai = /\b(chai|tea|chay|चाय)\b/.test(norm);
  const wantSnacks = /\b(snack|snacks|nashta|nasta|khana|food|bite|bites|स्नैक्स|नाश्ता)\b/.test(norm);
  const wantCold = /\b(cold|cool|iced|chill|thanda|shake|coffee|drink|drinks|beverage|beverages|कोल्ड|ठंडा)\b/.test(norm);
  const wantCombo = /\b(combo|combos|flask|hostel|squad|bundle|कॉम्बो)\b/.test(norm);

  for (const cat of categories) {
    const c = normalizeRaw(cat);
    if (norm.includes(c)) return cat;
    if (wantChai && (c.includes("chai") || c.includes("tea"))) return cat;
    if (wantSnacks && (c.includes("snack") || c.includes("food") || c.includes("nashta") || c.includes("bite"))) return cat;
    if (wantCold && (c.includes("cold") || c.includes("drink") || c.includes("coffee") || c.includes("shake") || c.includes("beverage"))) return cat;
    if (wantCombo && (c.includes("combo") || c.includes("flask") || c.includes("hostel") || c.includes("squad"))) return cat;
  }
  return null;
}

function findMatchingCartItem(text, cart = []) {
  if (!Array.isArray(cart) || cart.length === 0) return null;
  const menuItemsInCart = cart.map((line) => line.menuItem).filter(Boolean);
  const matches = findMatchingProducts(text, menuItemsInCart);
  if (matches.length === 0) return null;
  const targetId = matches[0].item.id;
  return cart.find((line) => line.menuItem?.id === targetId) || null;
}

function getAlternatives(item, menuItems = []) {
  const sameCat = menuItems.filter((m) => m.isAvailable && m.id !== item.id && m.category === item.category);
  const pool = sameCat.length > 0 ? sameCat : menuItems.filter((m) => m.isAvailable && m.id !== item.id);
  return pool.slice(0, 3);
}

function isAffirmative(norm) {
  // Never treat ambiguous "hmm", "hm", "k", "ok", or "okay" as confirmation for irreversible actions!
  return /^(haan|han|ha|yes|yeah|yep|yup|sure|confirm|kar do|kardo|daal do|add kar do|add karo|haan add karo|haan kar do|ji|bilkul|done|proceed|हाँ|हां|जी)\b/.test(norm);
}

function isNegative(norm) {
  return /^(nahi|nah|no|nope|cancel|mat karo|rehnedo|rehne do|stop|chhodo|never mind|not now|नहीं|ना)\b/.test(norm);
}

function isPronounRef(norm) {
  return /\b(iski|iska|iske|is product|this product|this item|ise|isko|it|ye|yeh|this)\b/.test(norm);
}

function formatRupee(n) {
  return `₹${Number(n || 0).toFixed(0)}`;
}

/**
 * Exact itemized bill breakup matching CustomerStorefront.jsx formula.
 * NEVER labels subtotal as total!
 */
export function buildCartBillBreakup(cart = [], storeSettings = {}, user = null, lang = "hinglish", style = "friendly_hinglish") {
  const count = cart.reduce((s, l) => s + Number(l.qty || 0), 0);
  const subtotal = cart.reduce((s, l) => s + Number(l.unitPrice || 0) * Number(l.qty || 0), 0);
  const freeAbove = Number(storeSettings?.freeDeliveryAbove ?? 0);
  const baseDeliveryFee = Number(storeSettings?.deliveryFee ?? 0);
  const minOrder = Number(storeSettings?.minOrderSubtotal ?? 0);
  const gstPct = Number(storeSettings?.gstRatePct ?? 0);

  const deliveryFee = subtotal === 0 ? 0 : freeAbove > 0 && subtotal >= freeAbove ? 0 : baseDeliveryFee;
  const pendingPenalty = user && Number(user.walletCoins) < 0 ? Math.abs(Number(user.walletCoins)) : 0;
  const totalAmount = Math.max(0, subtotal + deliveryFee + pendingPenalty);
  const remainingForFree = freeAbove > 0 && subtotal > 0 && subtotal < freeAbove ? freeAbove - subtotal : 0;
  const belowMin = minOrder > 0 && subtotal > 0 && subtotal < minOrder ? minOrder - subtotal : 0;

  const itemLines = cart
    .slice(0, 4)
    .map((l) => `${l.qty}× ${l.menuItem?.name || "Item"} = ${formatRupee(Number(l.unitPrice || 0) * Number(l.qty || 0))}`)
    .join(", ");
  const moreItems = cart.length > 4 ? ` (+${cart.length - 4} more)` : "";

  const deliveryText =
    deliveryFee === 0
      ? lang === "en"
        ? `FREE (above ${formatRupee(freeAbove)})`
        : `FREE (${formatRupee(freeAbove)} se upar)`
      : lang === "en"
        ? `${formatRupee(deliveryFee)}${remainingForFree > 0 ? ` (add ${formatRupee(remainingForFree)} more for free delivery)` : ""}`
        : `${formatRupee(deliveryFee)}${remainingForFree > 0 ? ` (${formatRupee(remainingForFree)} aur add karne par free delivery)` : ""}`;

  const penaltyText =
    pendingPenalty > 0
      ? lang === "en"
        ? ` · Pending dues/cancellation charge: ${formatRupee(pendingPenalty)}`
        : ` · Pending cancellation/dues charge: ${formatRupee(pendingPenalty)}`
      : "";

  const taxNote =
    gstPct > 0
      ? lang === "en"
        ? ` · GST (${gstPct}%): included in listed prices (no extra tax added)`
        : ` · GST (${gstPct}%): menu price mein included hai (extra tax nahi lag raha)`
      : "";

  const minNote =
    belowMin > 0
      ? lang === "en"
        ? ` · Note: Minimum order is ${formatRupee(minOrder)} (add ${formatRupee(belowMin)} more).`
        : ` · Note: Minimum order ${formatRupee(minOrder)} hai (${formatRupee(belowMin)} aur add karein).`
      : "";

  const adjustNote =
    lang === "en"
      ? " (Coupons, Wallet Coins & tip adjust at checkout.)"
      : " (Coupon, Wallet Coins ya tip checkout par adjust honge.)";

  const isIndori = lang === "hinglish" && style === "indori";
  const summary =
    lang === "en"
      ? `Bill breakup (${count} item${count > 1 ? "s" : ""}): ${itemLines}${moreItems}. Item Subtotal: ${formatRupee(subtotal)} · Delivery Charge: ${deliveryText}${penaltyText}${taxNote} · Estimated Total Payable: ${formatRupee(totalAmount)}.${minNote}${adjustNote}`
      : isIndori
        ? `Hao baba, ye raha poora bill breakup (${count} item${count > 1 ? "s" : ""}): ${itemLines}${moreItems}. Item Subtotal: ${formatRupee(subtotal)} · Delivery Charge: ${deliveryText}${penaltyText}${taxNote} · Estimated Total Payable: ${formatRupee(totalAmount)}.${minNote}${adjustNote}`
        : `Poora bill breakup (${count} item${count > 1 ? "s" : ""}): ${itemLines}${moreItems}. Item Subtotal: ${formatRupee(subtotal)} · Delivery Charge: ${deliveryText}${penaltyText}${taxNote} · Estimated Total Payable: ${formatRupee(totalAmount)}.${minNote}${adjustNote}`;

  return { count, subtotal, deliveryFee, pendingPenalty, totalAmount, summary };
}

/**
 * Parse a spoken or typed command into a structured action for HeySipAssistant.
 */
export function parseHeySipCommand(rawText, ctx = {}) {
  const {
    menuItems = [],
    cart = [],
    publicCoupons = [],
    storeSettings = {},
    lastProduct = null,
    lastMatchedProducts = [],
    lastProductIdx = 0,
    pendingConfirmation = null,
    lastResponse = "",
    user = null,
    activeLang: prevLang = "hinglish",
    activeStyle: prevStyle = "friendly_hinglish",
    lockedLang = null,
    abuseCount = 0,
    recentJokeIds = [],
    lastGreetingIdx = -1
  } = ctx;

  const original = normalizeRaw(rawText);
  if (!original) {
    return {
      intent: "empty",
      originalText: "",
      normalizedText: "",
      activeLang: prevLang || "hinglish",
      activeStyle: prevStyle || "friendly_hinglish",
      englishVariant: prevLang === "en" ? "standard" : null,
      confidence: 0,
      reply: "Kuch sunai nahi diya. Mic dabakar ya type karke dobara boliye.",
      stateAfter: "idle"
    };
  }

  // Layer 1: Extensible Hinglish / Indori / informal English spelling normalization (preserves originalText!)
  const { originalText, normalizedText } = normalizeHinglishText(rawText);
  const norm = stripWakeWord(normalizedText || original);

  // Explicit language switch command ("English mein baat karo", "Indori mein bol", etc.)
  const langCmd = matchLanguageSwitchCommand(norm);
  if (langCmd) return { ...langCmd, originalText, normalizedText };

  // Layer 2: Dynamic per-message language + speaking style detection (ONLY "en" & "hinglish" — NO "hi"!)
  const {
    language: activeLang,
    style: activeStyle,
    englishVariant,
    confidence
  } = detectLanguageAndStyle(rawText, prevLang, prevStyle, lockedLang);

  const withMeta = (res) => {
    if (!res) return res;
    return {
      ...res,
      originalText,
      normalizedText,
      activeLang: res.activeLang || activeLang,
      activeStyle: res.activeStyle || activeStyle,
      englishVariant: res.englishVariant !== undefined ? res.englishVariant : englishVariant,
      confidence: res.confidence !== undefined ? res.confidence : confidence
    };
  };

  // Explicit guard: "Hey Siri" / "Hey Alexa" / "Hey Alex" / "Hey Google"
  if (isOtherAssistantCall(original)) {
    return withMeta({
      intent: "other_assistant_identity",
      reply: getOtherAssistantReply(activeLang),
      stateAfter: "listening",
      listenNext: true
    });
  }

  // Section 1: Pure wake / activation greetings (neutral, NO forced Indori slang!)
  if (/^(hello\s+hey\s+sip|hello\s+sip|hello\s+hey\s+ship|hello\s+hey\s+sirf)$/.test(original)) {
    return withMeta({
      intent: "wake",
      reply: "Hello! How are you? I'm ready to help you. What would you like to know?",
      stateAfter: "listening",
      listenNext: true
    });
  }
  if (/^(hi\s+sip|hi\s+ship|hi\s+sirf)$/.test(original)) {
    return withMeta({
      intent: "wake",
      reply: "Hi! I'm here to help. What can I do for you?",
      stateAfter: "listening",
      listenNext: true
    });
  }
  if (/^(hey|hey there)$/.test(original)) {
    return withMeta({
      intent: "wake",
      reply: "Hello! I'm listening. How can I help you?",
      stateAfter: "listening",
      listenNext: true
    });
  }
  if (/\b(are you there|are you listening)\b/.test(original) && !/\b(stop|band|ruk|close)\b/.test(original)) {
    return withMeta({
      intent: "wake_check",
      reply: /\blistening\b/.test(original)
        ? "Yes, I'm listening. How can I help you?"
        : "Yes! I'm here and ready to help you. What do you need?",
      stateAfter: "listening",
      listenNext: true
    });
  }
  if (isWakePhrase(original) && !extractCommandAfterWake(original)) {
    return withMeta({
      intent: "wake",
      reply: getSiriGreeting(),
      stateAfter: "listening",
      listenNext: true
    });
  }

  // Section 2: Preserve Indori greetings that contain "sip" BEFORE stripWakeWord removes it!
  if (/\b(hao sip baba|hov sip baba|haan sip baba|han sip baba|ram ram sip|jai shree mahakal sip|jai shri mahakal sip|kai haal hai sip|are sip sun riya|o sip baba|sip kai kar riya|maharaj sip)\b/.test(original)) {
    const indoriWake = matchIndoriConversation(original, { lang: "hinglish", lastGreetingIdx, user, recentJokeIds });
    if (indoriWake) return { ...indoriWake, activeLang: "hinglish", activeStyle: "indori" };
  }

  // Section 3: Devanagari Hindi inputs -> reply naturally in Hinglish!
  if (/(हाँ\s*हे\s*सिप|हां\s*हे\s*सिप|हाँ\s*सिप|हां\s*सिप)/.test(original)) {
    return { intent: "greeting", activeLang: "hinglish", activeStyle: "friendly_hinglish", reply: "Ji, bataiye! Aapke liye kya kar sakta hoon?", stateAfter: "listening", listenNext: true };
  }
  if (/(सिप\s*सुन\s*रहे\s*हो|सुन\s*रहे\s*हो)/.test(original)) {
    return { intent: "greeting", activeLang: "hinglish", activeStyle: "friendly_hinglish", reply: "Ji haan, main sun raha hoon. Bataiye kya madad chahiye?", stateAfter: "listening", listenNext: true };
  }
  if (/(कैसे\s*हो\s*सिप|कैसे\s*हो|आप\s*कैसे\s*हैं)/.test(original)) {
    return { intent: "greeting", activeLang: "hinglish", activeStyle: "friendly_hinglish", reply: "Main badhiya hoon! Aap bataiye, aaj kya madad karun?", stateAfter: "speaking" };
  }
  if (/(क्या\s*कर\s*रहे\s*हो)/.test(original)) {
    return { intent: "greeting", activeLang: "hinglish", activeStyle: "friendly_hinglish", reply: "Main aapki madad ke liye taiyaar hoon. Bataiye kya karna hai?", stateAfter: "speaking" };
  }
  if (/(मेरी\s*मदद\s*करोगे|मदद\s*कर\s*सकते\s*हो)/.test(original)) {
    return { intent: "greeting", activeLang: "hinglish", activeStyle: "friendly_hinglish", reply: "Bilkul! Bataiye aapko kis cheez mein madad chahiye?", stateAfter: "speaking" };
  }

  // Section 4: English natural greeting & capabilities (NO forced Indori slang!)
  if (activeLang === "en") {
    if (/\b(what can you do)\b/.test(norm)) {
      return withMeta({
        intent: "identity_capabilities",
        reply: "I can help you explore the menu, place orders, track deliveries and answer questions about Chuskify. What would you like to do?",
        stateAfter: "speaking"
      });
    }
    if (/\b(can you help me|help me please|could you help)\b/.test(norm)) {
      return withMeta({
        intent: "identity_help_promise",
        reply: "Absolutely! Tell me what you need help with.",
        stateAfter: "speaking"
      });
    }
    if (/\b(how are you|how are you doing)\b/.test(norm)) {
      return withMeta({
        intent: "smalltalk_howareyou",
        reply: "I'm doing great! How are you doing today?",
        stateAfter: "speaking"
      });
    }
  }

  // Layer 3: Ambiguous short words ("hmm", "hm", "k", "okay") NEVER confirm pending order/payment/clear actions!
  if (/^(hmm+|hm+|uh+|um+|okay|ok)$/.test(norm) && pendingConfirmation) {
    return withMeta({
      intent: "hmm_clarify",
      reply: getLocalizedPhrase("hmm_clarify", activeLang, {}, activeStyle),
      stateAfter: "listening",
      listenNext: true
    });
  }
  if (/^(hmm+|hmmm+|hm+|uh+|um+)$/.test(norm)) {
    return withMeta({
      intent: "hmm_clarify",
      reply: getLocalizedPhrase("hmm_clarify", activeLang, {}, activeStyle),
      stateAfter: "listening",
      listenNext: true
    });
  }

  const qty = extractQuantity(norm);
  const effectiveQty = qty || 1;

  // 1) Handle Pending Confirmation (Multi-turn safety!)
  if (pendingConfirmation) {
    if (isAffirmative(norm)) {
      if (pendingConfirmation.type === "clear_cart") {
        return {
          intent: "confirm_clear_cart",
          action: { type: "clear_cart" },
          clearPending: true,
          reply: "Theek hai, aapka cart clear kar diya gaya hai.",
          stateAfter: "speaking"
        };
      }
      if (pendingConfirmation.type === "checkout" || pendingConfirmation.type === "place_order") {
        return {
          intent: "confirm_checkout",
          action: { type: "open_checkout" },
          clearPending: true,
          reply: "Badhiya! Checkout drawer khol diya hai. Apna address aur payment mode check karke order confirm kar lijiye.",
          stateAfter: "speaking"
        };
      }
      if (pendingConfirmation.type === "add_last_product" && pendingConfirmation.product) {
        const p = pendingConfirmation.product;
        const addQty = qty || pendingConfirmation.qty || 1;
        return {
          intent: "add_to_cart",
          action: { type: "add_to_cart", product: p, qty: addQty },
          lastProduct: p,
          clearPending: true,
          reply: `Done! ${addQty} ${p.name} cart mein add kar ${addQty > 1 ? "diye" : "diya"} hai (${formatRupee(getEffectivePrice(p) * addQty)}).`,
          stateAfter: "speaking"
        };
      }
    } else if (isNegative(norm)) {
      return {
        intent: "cancel_confirmation",
        clearPending: true,
        reply: "Theek hai, cancel kar diya. Aur koi madad chahiye?",
        stateAfter: "speaking"
      };
    }
    // If user spoke a completely new command instead of yes/no, fall through and clear pending
  }

  // 2) Category A: Basic Commands + Wake Check
  const wakeCheck = matchWakeCheckPhrase(norm);
  if (wakeCheck) return wakeCheck;

  // "Stop listening" (blueprint exact reply — returns to quiet standby)
  if (/\b(stop listening|sunna band karo|listen band)\b/.test(norm)) {
    return {
      intent: "stop",
      action: { type: "stop" },
      clearPending: true,
      reply: "Theek hai! Jab zaroorat ho, mujhe dobara bula lena.",
      stateAfter: "idle"
    };
  }

  // Full close-all (closes Hey Sip HUD, panel, recognition, support chat, and open drawers)
  const isTimingQuestion = /\b(time|timing|timings|kab|hours|open time|close time)\b/.test(norm);
  if (
    !isTimingQuestion &&
    (/\b(close|close ho jao|close kar do|close kardo|close everything|close all|close sip|close assistant|close support|band ho jao|pura band|poora band|sab band|sab kuch band|band kardo|band kar do|exit|quit|shutdown|shut down|hide|chup ho jao|so jao|chale jao|bhaag jao)\b/.test(norm) ||
      /(बंद|बंद हो जाओ|बंद करो)/.test(norm))
  ) {
    return {
      intent: "close_all",
      action: { type: "close_all" },
      clearPending: true,
      reply: "Theek hai, sab close kar diya. Bye!",
      stateAfter: "idle"
    };
  }
  if (/\b(bye|bye sip|good bye|goodbye|alvida|tata)\b/.test(norm) || /(बाय)/.test(norm)) {
    return {
      intent: "close_all",
      action: { type: "close_all" },
      clearPending: true,
      reply: "Bye! Phir milenge, Chuskify par!",
      stateAfter: "idle"
    };
  }
  if (/\b(open panel|open assistant|show assistant|expand|full screen|bada karo|chat dikhao|show chat|panel kholo)\b/.test(norm)) {
    return {
      intent: "open_panel",
      action: { type: "open_panel" },
      reply: "Assistant panel khol diya hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(stop|ruk|ruko|shut up|quiet|mute|bas|chup|स्टॉप|रुक)\b/.test(norm)) {
    return {
      intent: "stop",
      action: { type: "stop" },
      clearPending: true,
      reply: "Theek hai! Jab zaroorat ho, mujhe dobara bula lena.",
      stateAfter: "idle"
    };
  }
  if (!/\b(order|scheduled|schedule)\b/.test(norm) && /\b(cancel|never mind|chhodo|rahne do|rehne do|कैंसल)\b/.test(norm)) {
    return {
      intent: "cancel",
      clearPending: true,
      reply: "Cancel kar diya gaya. Bataiye ab kya karein?",
      stateAfter: "idle"
    };
  }
  if (/\b(repeat|dobara|phir se|fir se|again|sunai nahi)\b/.test(norm)) {
    return {
      intent: "repeat",
      action: { type: "repeat" },
      reply: lastResponse || "Abhi tak koi jawab nahi diya hai. Kuch poochhiye jaise 'Chai dikhao' ya 'Show offers'.",
      stateAfter: "speaking"
    };
  }
  if (/\b(help|madad|commands|guide|kaise use|मदद)\b/.test(norm)) {
    return {
      intent: "help",
      action: { type: "show_help" },
      reply: "Main aapko hamari company, menu, products, IPP program, aur ordering process mein help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(go back|back jao|peeche|piche|previous page|wapas jao)\b/.test(norm)) {
    return {
      intent: "go_back",
      action: { type: "go_back" },
      reply: "Pichhle page par ja rahe hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(go home|home|home page|ghar|main page|start page)\b/.test(norm)) {
    return {
      intent: "go_home",
      action: { type: "go_home" },
      reply: "Home page khol diya hai.",
      stateAfter: "speaking"
    };
  }

  // 2a) Section 25: Abuse Handling, Threat De-escalation & Angry Customer Care
  const abuseHit = matchAbuseOrThreat(norm, activeLang, abuseCount);
  if (abuseHit) return withMeta(abuseHit);

  // 2b) Strict Off-Topic Refusals (Weather, News, Sports, Politics, Finance, GK)
  const offTopic = matchOffTopicRefusal(norm);
  if (offTopic) return withMeta(offTopic);

  // 2b1) Master Spec Policies: Chai Club 50, COD 10% cancellation, UPI refunds, Human Support
  const policyHit = matchMasterSpecPolicies(norm, activeLang);
  if (policyHit) return withMeta(policyHit);

  // 2b2) Live Kitchen Status (OPEN / CLOSED / PAUSED) & Scheduled Orders (Q151–170)
  const kitchen = matchKitchenAndSchedule(norm, storeSettings);
  if (kitchen) {
    if (kitchen.intent === "kitchen_open") {
      return withMeta({
        ...kitchen,
        reply: getLocalizedPhrase("kitchen_open", activeLang, { close: storeSettings?.closeTime || "" })
      });
    }
    if (kitchen.intent === "kitchen_closed") {
      return withMeta({
        ...kitchen,
        reply: getLocalizedPhrase("kitchen_closed", activeLang, { open: storeSettings?.openTime || "" })
      });
    }
    return withMeta(kitchen);
  }

  // 2c) IPP Influencer Partnership Program (Q111–125 — never claim 1%+1%=2% on single order)
  const ipp = matchIppKnowledge(norm);
  if (ipp) return withMeta(ipp);

  // 2d) Assistant Identity, Company, Services, Ordering Help, Trust/Udyam Registrations
  const companyInfo = matchIdentityOrCompany(norm, storeSettings);
  if (companyInfo) return withMeta(companyInfo);

  // 2d2) Separate Indori Conversation Dataset (all 8 sections, rotating greetings, non-repeating jokes)
  const indoriHit = matchIndoriConversation(norm, {
    lang: activeLang,
    lastGreetingIdx,
    user,
    recentJokeIds
  });
  if (indoriHit) return withMeta(indoriHit);

  // 2d.5) Festival calendar dates, wishes & facts (Christmas, New Year 2027, Lohri, Makar Sankranti, etc.)
  const festivalHit = answerFestivalQuery(rawText, {
    lang: activeLang === "en" ? "en" : "hinglish",
    user: ctx?.user || null
  });
  if (festivalHit) {
    return withMeta({
      intent: `festival_${festivalHit.festivalKey}`,
      reply: festivalHit.reply,
      stateAfter: "speaking"
    });
  }

  // 2e) Friendly Normal Conversation / Small Talk (Q16–30 + language-aware English/Hindi replies)
  if (/\b(hello how are you|hi how are you|how are you doing|how are you)\b/.test(norm) && activeLang === "en") {
    return withMeta({
      intent: "smalltalk_howareyou",
      reply: "I'm doing great! How can I help you at Chuskify today?",
      stateAfter: "speaking"
    });
  }
  const smallTalk = matchSmallTalk(norm);
  if (smallTalk) return withMeta(smallTalk);

  // Exact phrasing coverage for mixed Hinglish / Hindi / Indori style examples
  if (/\b(what kar rahe ho|what kar rahi ho|what kar rahe)\b/.test(norm)) {
    return withMeta({
      intent: "smalltalk_doing",
      reply: "Bas, I'm here to help you! What do you need?",
      stateAfter: "speaking"
    });
  }
  if (/\b(bhiya|bhaiya)\b.*\bkadak chai\b.*\b(laga|lagao|chahiye)\b/.test(norm)) {
    const chaiCat = menuItems.find((m) => normalizeRaw(m.category).includes("chai"))?.category || "All";
    return withMeta({
      intent: "chai_mood",
      action: { type: "filter_category", category: chaiCat },
      reply: "Hao bhiya! Kaunsi kadak chai order karni hai?",
      stateAfter: "speaking"
    });
  }
  if (/\b(what hai delivery charge|delivery charge what)\b/.test(norm)) {
    if (storeSettings?.deliveryFee === undefined || storeSettings?.deliveryFee === null) {
      return withMeta({ intent: "delivery_charges", reply: getLocalizedPhrase("unconfirmed", activeLang, {}, activeStyle), stateAfter: "speaking" });
    }
    return withMeta({
      intent: "delivery_charges",
      reply: `Delivery charge ${formatRupee(storeSettings.deliveryFee)} hai${storeSettings?.freeDeliveryAbove ? ` (${formatRupee(storeSettings.freeDeliveryAbove)} se upar free delivery).` : "."}`,
      stateAfter: "speaking"
    });
  }
  if (/^(arey\s+)?mujhe\s+(chai|tea)\s+(chahiye|order karni hai|order karna hai)$/.test(norm)) {
    const chaiCat = menuItems.find((m) => normalizeRaw(m.category).includes("chai"))?.category || "All";
    return withMeta({
      intent: "chai_mood",
      action: { type: "filter_category", category: chaiCat },
      reply: /\btea\b/.test(norm)
        ? "Bilkul! Aap kaunsi tea order karna chahenge?"
        : "Bilkul! Kaunsi chai chahiye?",
      stateAfter: "speaking"
    });
  }

  // Extra normalized Hinglish / Indori conversational meanings (Parts 10, 11, 14)
  if (/\b(koni baba abhi nako|abhi nako|abhi nahi chahiye|nhi chahiye abhi|nako abhi)\b/.test(norm)) {
    return withMeta({
      intent: "indori_decline",
      reply: activeStyle === "indori"
        ? "Koi baat koni baba! Jab zaroorat ho tab bol dena."
        : "Koi baat nahi! Jab mann ho tab order kar lena.",
      stateAfter: "speaking"
    });
  }
  if (/\b(phir kya karna hai|ab kya karna hai|what karna hai ab)\b/.test(norm)) {
    return withMeta({
      intent: "next_step_prompt",
      reply: "Abhi aap bataiye kya karna hai—menu dikhaun, offers check karein, ya order track karein?",
      stateAfter: "speaking"
    });
  }
  if (/\b(can you change my address|change my address)\b/.test(norm)) {
    return withMeta({
      intent: "help_address",
      reply: "Sure! Let me check whether your current order allows an address change. You can update your address in checkout or from the header location picker before confirmation.",
      stateAfter: "speaking"
    });
  }
  if (/\b(what hai aaj ka offer|aaj ka offer)\b/.test(norm)) {
    const active = Array.isArray(publicCoupons) ? publicCoupons : [];
    return withMeta({
      intent: "show_offers",
      action: active.length > 0 ? { type: "show_offers", coupons: active.slice(0, 5) } : { type: "open_rewards" },
      reply: active.length > 0
        ? `Aaj ke active offers check kar liye: ${active.slice(0, 3).map((c) => c.code).join(", ")}. Checkout par code apply kar sakte hain.`
        : "Abhi koi public coupon active nahi hai, par Wallet Coins aur Tapri Club se savings available hain.",
      stateAfter: "speaking"
    });
  }

  // 2e2) Multilingual generic "want chai" (Hindi Devanagari / Indori / normalized "muje chai chye" / "bhiya ek chai laga do")
  if (/(मुझे चाय चाहिए|चाय चाहिए|चाय पीनी|\b(?:ek\s+)?(?:kadak\s+)?chai\s+laga(?:\s*do|o)\b)/.test(norm)) {
    const chaiCat = menuItems.find((m) => normalizeRaw(m.category).includes("chai"))?.category || "All";
    return withMeta({
      intent: "chai_mood",
      action: { type: "filter_category", category: chaiCat },
      reply: getLocalizedPhrase("want_chai_generic", activeLang, {}, activeStyle),
      stateAfter: "speaking"
    });
  }

  // 2f) Best-selling / sugar-free / customization live menu queries
  if (/\b(best selling|best seller|bestseller|most popular|popular combo|sabse jyada bikne)\b/.test(norm)) {
    const best = menuItems.find((m) => m.isAvailable && m.isBestSeller) || menuItems.find((m) => m.isAvailable);
    if (!best) return { intent: "best_seller", reply: UNCONFIRMED_INFO_REPLY, stateAfter: "speaking" };
    return {
      intent: "best_seller",
      action: { type: "search_and_highlight", query: best.name, product: best },
      lastProduct: best,
      pendingConfirmation: { type: "add_last_product", product: best, qty: 1, label: `Add ${best.name} to cart?` },
      reply: `Hamare current menu ka popular best-seller ${best.name} hai (${formatRupee(getEffectivePrice(best))}). Kya ise cart mein add kar doon?`,
      stateAfter: "speaking"
    };
  }
  if (/\b(sugar free|bina chini|kam chini|extra sugar|less sugar)\b/.test(norm)) {
    const hit = menuItems.find((m) => m.isAvailable && /sugar.?free|kam chini|diet/i.test(`${m.name} ${m.description || ""}`));
    if (hit) {
      return {
        intent: "show_product",
        action: { type: "search_and_highlight", query: hit.name, product: hit },
        lastProduct: hit,
        reply: `Ji haan, ${hit.name} (${formatRupee(getEffectivePrice(hit))}) available hai.`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "sugar_customization",
      reply: "Customization jaise kam chini ya extra sugar aap item ke cooking notes mein likh sakte hain. Dedicated sugar-free item abhi menu mein listed nahi hai.",
      stateAfter: "speaking"
    };
  }

  // 2f) Blueprint live menu helpers (cheapest chai, chai mood, chai price generic)
  if (/\b(sabse sasti chai|cheapest chai|lowest price chai|kam price wali chai|sasti chai|budget chai)\b/.test(norm)) {
    const chais = menuItems.filter(
      (m) => m.isAvailable && (normalizeRaw(m.category).includes("chai") || normalizeRaw(m.name).includes("chai"))
    );
    if (chais.length === 0) {
      return { intent: "cheapest_chai", reply: UNCONFIRMED_INFO_REPLY, stateAfter: "speaking" };
    }
    const sorted = [...chais].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    const lowest = sorted[0];
    return {
      intent: "cheapest_chai",
      action: { type: "search_and_highlight", query: lowest.name, product: lowest },
      lastProduct: lowest,
      pendingConfirmation: { type: "add_last_product", product: lowest, qty: 1, label: `Add ${lowest.name} to cart?` },
      reply: `Available menu mein sabse sasti chai ${lowest.name} hai — ${formatRupee(getEffectivePrice(lowest))}. Kya ise cart mein add kar doon?`,
      stateAfter: "speaking"
    };
  }
  if (/\b(mujhe chai peeni|chai peeni hai|chai pini hai|chai ka mood|chai suggest|koi chai suggest)\b/.test(norm)) {
    const chaiCat = menuItems.find((m) => normalizeRaw(m.category).includes("chai"))?.category || "All";
    return {
      intent: "chai_mood",
      action: { type: "filter_category", category: chaiCat },
      reply: "Wah! Chai ka mood ban gaya. Chaliye, hamara menu dekhte hain!",
      stateAfter: "speaking"
    };
  }
  if (/^(chai ki price kya hai|chai ki price|chai price|chai rate)$/.test(norm)) {
    return {
      intent: "generic_chai_price",
      reply: "Aap jis chai ka naam batayenge, main uski current price check karunga.",
      stateAfter: "speaking"
    };
  }

  // 3) Category F: Offers & Store Info (Live storeSettings + publicCoupons)
  if (/\b(offer|offers|coupon|coupons|discount|promo|deal|deals|code|ऑफर|कूपन|छूट)\b/.test(norm)) {
    const active = Array.isArray(publicCoupons) ? publicCoupons : [];
    if (active.length === 0) {
      return {
        intent: "show_offers",
        action: { type: "open_rewards" },
        reply: "Abhi koi public coupon active nahi hai, par aap Wallet Coins aur Tapri Club se har order par savings kar sakte hain.",
        stateAfter: "speaking"
      };
    }
    const listText = active
      .slice(0, 3)
      .map((c) => `${c.code} (${c.description || (c.discountType === "percent" ? `${c.discountValue}% off` : `₹${c.discountValue} off`)})`)
      .join(", ");
    return {
      intent: "show_offers",
      action: { type: "show_offers", coupons: active.slice(0, 5) },
      reply: `Abhi ${active.length} offer${active.length > 1 ? "s" : ""} active hain: ${listText}. Checkout par code apply kar sakte hain.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(delivery charge|delivery charges|delivery fee|shipping|delivery kitni|kitna charge|charge kya|charges kitne|free delivery)\b/.test(norm)) {
    if (storeSettings?.deliveryFee === undefined || storeSettings?.deliveryFee === null) {
      return withMeta({ intent: "delivery_charges", reply: getLocalizedPhrase("unconfirmed", activeLang), stateAfter: "speaking" });
    }
    const fee = formatRupee(storeSettings.deliveryFee);
    const freeAbove = storeSettings?.freeDeliveryAbove ? formatRupee(storeSettings.freeDeliveryAbove) : "";
    return withMeta({
      intent: "delivery_charges",
      reply: getLocalizedPhrase("delivery_charge", activeLang, { fee, freeAbove }),
      stateAfter: "speaking"
    });
  }

  if (/\b(minimum order|min order|kam se kam|minimum kitna)\b/.test(norm)) {
    const min = formatRupee(storeSettings?.minOrderSubtotal ?? 99);
    return withMeta({
      intent: "min_order",
      reply: getLocalizedPhrase("min_order", activeLang, { min }),
      stateAfter: "speaking"
    });
  }

  if (/\b(delivery timing|delivery timings|timing|timings|open time|close time|kab tak|kab khulta|hours|time kya|समय|टाइमिंग)\b/.test(norm)) {
    const open = storeSettings?.openTime || "10:00 PM";
    const close = storeSettings?.closeTime || "4:00 AM";
    return {
      intent: "delivery_timings",
      reply: `Chuskify kitchen ka delivery time ${open} se ${close} tak hai.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(indore|delivery available|area|areas|kaha delivery|kahan delivery|service area|deliver karte)\b/.test(norm)) {
    const areas = Array.isArray(storeSettings?.serviceAreas) && storeSettings.serviceAreas.length > 0
      ? storeSettings.serviceAreas.slice(0, 6).join(", ")
      : "Vijay Nagar, Bhawarkuan, Sarafa, Palasia, LIG, aur Geeta Bhawan";
    return {
      intent: "indore_delivery",
      reply: `Ji haan! Indore mein delivery available hai — ${areas} aur aas-paas ke areas mein.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(contact|phone|number|helpline|support|whatsapp|call|email|संपर्क)\b/.test(norm)) {
    const phone = storeSettings?.supportPhone || storeSettings?.upiPayeePhone || "";
    const email = storeSettings?.supportEmail || "support@chuskify.live";
    return {
      intent: "contact_info",
      reply: `Aap right corner mein Support & FAQ button se live chat kar sakte hain${phone ? `, phone: ${phone}` : ""}, ya email karein: ${email}.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(about|chuskify kya|brand|who are you|tum kaun|apne baare|story)\b/.test(norm)) {
    return {
      intent: "about_brand",
      reply: "Chuskify, Indore ka late-night fresh kulhad chai, snacks aur Charcha Hub platform hai. Har cup garma-garam deliver hota hai!",
      stateAfter: "speaking"
    };
  }

  // 4) Category E: Orders
  if (/\b(clear cart|empty cart|cart khali|bag khali|saaf karo|sab hatao|remove all)\b/.test(norm)) {
    if (cart.length === 0) {
      return {
        intent: "cart_already_empty",
        reply: "Aapka cart pehle se hi khali hai.",
        stateAfter: "speaking"
      };
    }
    return {
      intent: "confirm_request_clear_cart",
      pendingConfirmation: { type: "clear_cart", label: "Clear entire cart?" },
      reply: `Kya aap sure hain ki cart ke sabhi ${cart.reduce((s, l) => s + l.qty, 0)} items hata doon? 'Haan' ya 'Nahi' boliye.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(place my order|place order|order place|confirm order|order karo|checkout|proceed to checkout|pay now|payment karo|bill banao)\b/.test(norm)) {
    if (cart.length === 0) {
      return withMeta({
        intent: "checkout_empty",
        action: { type: "open_menu" },
        reply: "Aapka cart abhi khali hai. Pehle koi chai ya snack add kar lijiye!",
        stateAfter: "speaking"
      });
    }
    const bill = buildCartBillBreakup(cart, storeSettings, user, activeLang, activeStyle);
    return withMeta({
      intent: "confirm_request_checkout",
      pendingConfirmation: { type: "checkout", label: `Proceed to checkout (Est. ${formatRupee(bill.totalAmount)})?` },
      reply: `${bill.summary} Kya checkout open kar doon? Proceed karne ke liye 'Haan' boliye.`,
      stateAfter: "speaking"
    });
  }

  if (/\b(previous order|previous orders|past order|past orders|order history|purane order|puraane order|my orders|mere order)\b/.test(norm)) {
    return withMeta({
      intent: "previous_orders",
      action: { type: "open_orders_page" },
      reply: user
        ? "Aapke pichhle orders aur invoices khol diye hain."
        : "Orders dekhne ke liye pehle login kar lijiye — main Orders page khol raha hoon.",
      stateAfter: "speaking"
    });
  }

  if (/\b(track|order status|status batao|order kaha|order kahan|order kidhar|order detail|order details|mera order|rider kaha|delivery status|kahan tak aaya|kahan tak pahuncha|kidhar tak aayo|kidhar tak)\b/.test(norm)) {
    return withMeta({
      intent: "track_order",
      action: { type: "open_order_sidebar" },
      reply: user
        ? "Live order tracking sidebar khol diya hai. Yahan aapko kitchen status aur rider updates dikhenge."
        : "Apna order track karne ke liye pehle login kar lijiye. Sidebar khol diya hai.",
      stateAfter: "speaking"
    });
  }

  // 5) Category D: Cart Inspection & Qty Adjustments (ALWAYS full itemized bill breakup, never subtotal-as-total!)
  if (/\b(cart total|total batao|bill kitna|kitna hua|total kitna|amount batao|total amount|total price|bill breakup|bill description|charges batao|kon kon se charges|kaun kaun se charges|extra charges|final total|final bill|total payable|poora bill|pura bill|subtotal)\b/.test(norm)) {
    if (cart.length === 0) {
      return withMeta({
        intent: "cart_total",
        reply: activeLang === "en"
          ? "Your cart is currently empty. Total payable is ₹0."
          : "Aapka cart abhi khali hai. Total payable ₹0 hai.",
        stateAfter: "speaking"
      });
    }
    const bill = buildCartBillBreakup(cart, storeSettings, user, activeLang, activeStyle);
    return withMeta({
      intent: "cart_total",
      action: { type: "open_cart" },
      reply: bill.summary,
      stateAfter: "speaking"
    });
  }

  if (/\b(open cart|show cart|view cart|cart dikhao|cart kholo|my cart|bag dikhao|mera cart|mera bag)\b/.test(norm)) {
    if (cart.length === 0) {
      return withMeta({
        intent: "open_cart",
        action: { type: "open_cart" },
        reply: activeLang === "en"
          ? "I've opened your cart — it's empty right now. Add an item to get started!"
          : "Cart khol diya hai, abhi ye khali hai. Kuch add karne ke liye bole jaise 'Ek adrak chai add karo'.",
        stateAfter: "speaking"
      });
    }
    const bill = buildCartBillBreakup(cart, storeSettings, user, activeLang, activeStyle);
    return withMeta({
      intent: "open_cart",
      action: { type: "open_cart" },
      reply: activeLang === "en"
        ? `Opened your cart! ${bill.summary}`
        : `Cart khol diya hai! ${bill.summary}`,
      stateAfter: "speaking"
    });
  }

  if (/\b(increase|plus|badhao|badha|aur add|ek aur|add one more)\b/.test(norm) && (/\b(qty|quantity|item|count|cart)\b/.test(norm) || lastProduct || cart.length > 0)) {
    const matchedLine = findMatchingCartItem(norm, cart) || (lastProduct ? cart.find((l) => l.menuItem?.id === lastProduct.id) : null) || cart[cart.length - 1];
    if (!matchedLine) {
      return {
        intent: "increase_qty_empty",
        reply: "Cart abhi khali hai, quantity badhane ke liye pehle koi item add kijiye.",
        stateAfter: "speaking"
      };
    }
    return {
      intent: "increase_qty",
      action: { type: "adjust_qty", cartKey: matchedLine.cartKey, delta: qty || 1 },
      reply: `${matchedLine.menuItem.name} ki quantity ${matchedLine.qty + (qty || 1)} kar di gayi hai.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(decrease|minus|kam karo|kam kar|ghatao|reduce)\b/.test(norm)) {
    const matchedLine = findMatchingCartItem(norm, cart) || (lastProduct ? cart.find((l) => l.menuItem?.id === lastProduct.id) : null) || cart[cart.length - 1];
    if (!matchedLine) {
      return {
        intent: "decrease_qty_empty",
        reply: "Cart mein abhi koi item nahi hai.",
        stateAfter: "speaking"
      };
    }
    const newQty = matchedLine.qty - (qty || 1);
    return {
      intent: "decrease_qty",
      action: { type: "adjust_qty", cartKey: matchedLine.cartKey, delta: -(qty || 1) },
      reply: newQty > 0
        ? `${matchedLine.menuItem.name} ki quantity ${newQty} kar di gayi hai.`
        : `${matchedLine.menuItem.name} cart se hata diya gaya hai.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(remove|hatao|hata|nikalo|delete)\b/.test(norm)) {
    const matchedLine = findMatchingCartItem(norm, cart);
    if (matchedLine) {
      return {
        intent: "remove_from_cart",
        action: { type: "remove_from_cart", cartKey: matchedLine.cartKey },
        reply: `${matchedLine.menuItem.name} cart se hata diya gaya hai.`,
        stateAfter: "speaking"
      };
    }
    if (isPronounRef(norm) && lastProduct) {
      const line = cart.find((l) => l.menuItem?.id === lastProduct.id);
      if (line) {
        return {
          intent: "remove_from_cart",
          action: { type: "remove_from_cart", cartKey: line.cartKey },
          reply: `${line.menuItem.name} cart se hata diya gaya hai.`,
          stateAfter: "speaking"
        };
      }
    }
    if (cart.length > 0) {
      return {
        intent: "remove_not_found",
        action: { type: "open_cart" },
        reply: "Ye item cart mein nahi mila. Cart khol diya hai — naam bolkar ya tap karke hata sakte hain.",
        stateAfter: "speaking"
      };
    }
    return {
      intent: "remove_empty",
      reply: "Aapka cart abhi khali hai.",
      stateAfter: "speaking"
    };
  }

  // 6) Category C: Next / Previous product navigation
  if (/\b(next product|next item|agla|agli|dusra|next dikhao)\b/.test(norm)) {
    const list = lastMatchedProducts.length > 1 ? lastMatchedProducts : menuItems;
    if (list.length === 0) {
      return { intent: "no_products", reply: "Menu abhi load ho raha hai.", stateAfter: "speaking" };
    }
    const nextIdx = (lastProductIdx + 1) % list.length;
    const item = list[nextIdx];
    return {
      intent: "next_product",
      action: { type: "highlight_product", product: item },
      lastProduct: item,
      lastMatchedProducts: list,
      lastProductIdx: nextIdx,
      pendingConfirmation: item.isAvailable
        ? { type: "add_last_product", product: item, qty: 1, label: `Add ${item.name} to cart?` }
        : null,
      reply: item.isAvailable
        ? `Ye raha ${item.name} — ${formatRupee(getEffectivePrice(item))}. Kya ise cart mein add kar doon?`
        : `${item.name} abhi out of stock hai.`,
      stateAfter: "speaking"
    };
  }

  if (/\b(previous product|previous item|pichla|pichhla|pichli|prev product)\b/.test(norm)) {
    const list = lastMatchedProducts.length > 1 ? lastMatchedProducts : menuItems;
    if (list.length === 0) {
      return { intent: "no_products", reply: "Menu abhi load ho raha hai.", stateAfter: "speaking" };
    }
    const prevIdx = (lastProductIdx - 1 + list.length) % list.length;
    const item = list[prevIdx];
    return {
      intent: "prev_product",
      action: { type: "highlight_product", product: item },
      lastProduct: item,
      lastMatchedProducts: list,
      lastProductIdx: prevIdx,
      pendingConfirmation: item.isAvailable
        ? { type: "add_last_product", product: item, qty: 1, label: `Add ${item.name} to cart?` }
        : null,
      reply: item.isAvailable
        ? `Pichhla item: ${item.name} — ${formatRupee(getEffectivePrice(item))}. Kya ise cart mein add kar doon?`
        : `${item.name} abhi out of stock hai.`,
      stateAfter: "speaking"
    };
  }

  // 7) Category C: Contextual "Price batao" / "Details batao" for lastProduct
  const askingPrice = /\b(price|rate|cost|daam|dam|kitne ka|kitne ki|kitna hai|कीमत|प्राइस)\b/.test(norm);
  const askingDetails = /\b(detail|details|description|ingredients|kya hai isme|iske baare|batao iske)\b/.test(norm);
  const wantsAdd = /\b(add|daal|dal|lagao|order|chahiye|le lo|daaldo|dalo|cart mein)\b/.test(norm);

  // Check for vague chai disambiguation ("ek wali chai dikhao", "kaunsi chai hai")
  if (/\b(wali chai|kaunsi chai|kon si chai|chai options|chai batao)\b/.test(norm)) {
    const chais = menuItems.filter((m) => normalizeRaw(m.category).includes("chai") || normalizeRaw(m.name).includes("chai"));
    if (chais.length > 0) {
      const names = chais.slice(0, 4).map((c) => c.name).join(", ");
      return {
        intent: "clarify_product",
        action: { type: "filter_category", category: chais[0].category },
        lastMatchedProducts: chais,
        lastProductIdx: 0,
        reply: `Aap kaunsi chai chahte hain? Hamare paas ye options hain: ${names}.`,
        stateAfter: "speaking"
      };
    }
  }

  // Run dynamic product search
  const productMatches = findMatchingProducts(norm, menuItems);
  const bestMatch = productMatches[0]?.item || null;
  const secondScore = productMatches[1]?.score || 0;
  const isClearMatch = productMatches.length > 0 && (productMatches[0].score >= 55 || productMatches[0].score >= secondScore + 15);

  // Contextual follow-up on lastProduct ("iski price kya hai?", "details batao", "do add kar do")
  if ((askingPrice || askingDetails || wantsAdd) && !isClearMatch && lastProduct && (isPronounRef(norm) || productMatches.length === 0)) {
    if (askingPrice) {
      return {
        intent: "product_price",
        action: { type: "highlight_product", product: lastProduct },
        reply: `${lastProduct.name} ki price ${formatRupee(getEffectivePrice(lastProduct))} hai.`,
        stateAfter: "speaking"
      };
    }
    if (askingDetails) {
      return {
        intent: "product_details",
        action: { type: "highlight_product", product: lastProduct },
        reply: `${lastProduct.name} (${formatRupee(getEffectivePrice(lastProduct))}): ${lastProduct.description || "Freshly prepared at Chuskify kitchen."}`,
        stateAfter: "speaking"
      };
    }
    if (wantsAdd) {
      if (!lastProduct.isAvailable) {
        const alts = getAlternatives(lastProduct, menuItems);
        const altMsg = alts.length > 0 ? ` Iske badle ${alts.map((a) => a.name).join(" ya ")} try kar sakte hain.` : "";
        return {
          intent: "product_unavailable",
          reply: `Sorry, ${lastProduct.name} abhi available nahi hai.${altMsg}`,
          stateAfter: "speaking"
        };
      }
      return {
        intent: "add_to_cart",
        action: { type: "add_to_cart", product: lastProduct, qty: effectiveQty },
        reply: `Done! ${effectiveQty} ${lastProduct.name} cart mein add kar ${effectiveQty > 1 ? "diye" : "diya"} hai (${formatRupee(getEffectivePrice(lastProduct) * effectiveQty)}).`,
        stateAfter: "speaking"
      };
    }
  }

  // Direct Add to Cart with a matched product
  if (wantsAdd && bestMatch) {
    if (!bestMatch.isAvailable) {
      const alts = getAlternatives(bestMatch, menuItems);
      const altMsg = alts.length > 0 ? ` Iske badle ${alts.map((a) => a.name).join(", ")} available hain.` : "";
      return {
        intent: "product_unavailable",
        action: { type: "highlight_product", product: bestMatch },
        lastProduct: bestMatch,
        reply: `Sorry, ${bestMatch.name} abhi out of stock hai.${altMsg}`,
        stateAfter: "speaking"
      };
    }
    return withMeta({
      intent: "add_to_cart",
      action: { type: "add_to_cart", product: bestMatch, qty: effectiveQty },
      lastProduct: bestMatch,
      lastMatchedProducts: productMatches.map((m) => m.item),
      lastProductIdx: 0,
      reply: getLocalizedPhrase("added_to_cart", activeLang, {
        count: effectiveQty,
        name: bestMatch.name,
        price: formatRupee(getEffectivePrice(bestMatch) * effectiveQty)
      }),
      stateAfter: "speaking"
    });
  }

  // Ask price or details for a specific product
  if (askingPrice && bestMatch) {
    return {
      intent: "product_price",
      action: { type: "highlight_product", product: bestMatch },
      lastProduct: bestMatch,
      reply: `${bestMatch.name} ki price ${formatRupee(getEffectivePrice(bestMatch))} hai.${bestMatch.isAvailable ? "" : " (Abhi out of stock)"}`,
      stateAfter: "speaking"
    };
  }
  if (askingDetails && bestMatch) {
    return {
      intent: "product_details",
      action: { type: "highlight_product", product: bestMatch },
      lastProduct: bestMatch,
      reply: `${bestMatch.name} (${formatRupee(getEffectivePrice(bestMatch))}): ${bestMatch.description || "Freshly made at Chuskify."}`,
      stateAfter: "speaking"
    };
  }

  // Explicit "Search <item>"
  const searchMatch = norm.match(/\b(?:search|find|dhundo|khojo)\s+(.+)/);
  if (searchMatch && searchMatch[1]) {
    const q = searchMatch[1].trim();
    if (bestMatch && isClearMatch) {
      return {
        intent: "show_product",
        action: { type: "search_and_highlight", query: bestMatch.name, product: bestMatch },
        lastProduct: bestMatch,
        lastMatchedProducts: productMatches.map((m) => m.item),
        lastProductIdx: 0,
        pendingConfirmation: bestMatch.isAvailable
          ? { type: "add_last_product", product: bestMatch, qty: 1, label: `Add ${bestMatch.name} to cart?` }
          : null,
        reply: bestMatch.isAvailable
          ? `Ye raha ${bestMatch.name} (${formatRupee(getEffectivePrice(bestMatch))}). Kya ise cart mein add kar doon?`
          : `${bestMatch.name} mila, par ye abhi out of stock hai.`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "search_menu",
      action: { type: "search_menu", query: q },
      reply: `"${q}" ke liye menu search kar diya hai.`,
      stateAfter: "speaking"
    };
  }

  // 8) Category B: Menu & Category Filtering
  if (/\b(kya available|available items|available hai|menu mein kya|stock mein kya)\b/.test(norm)) {
    const avail = menuItems.filter((m) => m.isAvailable);
    const sample = avail.slice(0, 4).map((m) => m.name).join(", ");
    return {
      intent: "whats_available",
      action: { type: "open_menu", category: "All" },
      reply: avail.length > 0
        ? `Abhi ${avail.length} items available hain, jaise ${sample}${avail.length > 4 ? " aur bhi bahut kuch" : ""}. Menu khol diya hai!`
        : "Abhi koi item available nahi hai. Kitchen timing check karein.",
      stateAfter: "speaking"
    };
  }

  if (/\b(open menu|show menu|show me the menu|show me menu|show all|all items|menu dikhao|menu dikha|menu kholo|sab dikhao|pura menu|मेनू)\b/.test(norm)) {
    const count = menuItems.filter((m) => m.isAvailable).length;
    return withMeta({
      intent: "open_menu",
      action: { type: "open_menu", category: "All" },
      reply: getLocalizedPhrase("menu_open", activeLang, { count }, activeStyle),
      stateAfter: "speaking"
    });
  }

  // Broad category check: if the user asked for a single category word like "Chai dikhao", "Snacks dikhao", "Cold drinks dikhao"
  const matchedCat = findMatchingCategory(norm, menuItems);
  const effTokens = getEffectiveTokens(norm);
  const isPureCategoryQuery =
    matchedCat &&
    effTokens.length > 0 &&
    effTokens.every((t) =>
      ["chai", "tea", "chay", "snack", "snacks", "nashta", "nasta", "khana", "food", "bite", "bites", "cold", "drink", "drinks", "beverage", "beverages", "combo", "combos", "thanda"].includes(singularize(t)) ||
      normalizeRaw(matchedCat).includes(singularize(t))
    );

  if (isPureCategoryQuery) {
    const catItems = menuItems.filter((m) => m.category === matchedCat);
    return {
      intent: "filter_category",
      action: { type: "filter_category", category: matchedCat },
      lastMatchedProducts: catItems,
      lastProductIdx: 0,
      lastProduct: catItems[0] || null,
      reply: `${matchedCat} section khol diya hai (${catItems.filter((i) => i.isAvailable).length} items available). Kisi bhi item ka naam bolkar add kar sakte hain.`,
      stateAfter: "speaking"
    };
  }

  // If user clearly asked for a specific product (e.g., "Masala chai dikhao", "Elaichi chai")
  if (isClearMatch && bestMatch) {
    if (!bestMatch.isAvailable) {
      const alts = getAlternatives(bestMatch, menuItems);
      const altMsg = alts.length > 0 ? ` Available alternatives: ${alts.map((a) => a.name).join(", ")}.` : "";
      return {
        intent: "product_unavailable",
        action: { type: "highlight_product", product: bestMatch },
        lastProduct: bestMatch,
        reply: `${bestMatch.name} abhi available nahi hai.${altMsg}`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "show_product",
      action: { type: "search_and_highlight", query: bestMatch.name, product: bestMatch },
      lastProduct: bestMatch,
      lastMatchedProducts: productMatches.map((m) => m.item),
      lastProductIdx: 0,
      pendingConfirmation: { type: "add_last_product", product: bestMatch, qty: 1, label: `Add ${bestMatch.name} to cart?` },
      reply: `Bilkul! Ye raha ${bestMatch.name} (${formatRupee(getEffectivePrice(bestMatch))}). Kya ise cart mein add kar doon?`,
      stateAfter: "speaking"
    };
  }

  // Broad category fallback request
  if (matchedCat) {
    const catItems = menuItems.filter((m) => m.category === matchedCat);
    return {
      intent: "filter_category",
      action: { type: "filter_category", category: matchedCat },
      lastMatchedProducts: catItems,
      lastProductIdx: 0,
      lastProduct: catItems[0] || null,
      reply: `${matchedCat} section khol diya hai (${catItems.filter((i) => i.isAvailable).length} items available). Kisi bhi item ka naam bolkar add kar sakte hain.`,
      stateAfter: "speaking"
    };
  }

  // Ambiguous partial match (2+ similar items) -> ask user politely
  if (productMatches.length >= 2) {
    const names = productMatches.slice(0, 3).map((m) => m.item.name).join(", ");
    return {
      intent: "clarify_product",
      lastMatchedProducts: productMatches.map((m) => m.item),
      lastProductIdx: 0,
      reply: `Mujhe kuch matching items mile: ${names}. Aap kaunsa dekhna ya add karna chahenge?`,
      stateAfter: "speaking"
    };
  }

  // Single weak match fallback
  if (bestMatch) {
    return {
      intent: "show_product",
      action: { type: "search_and_highlight", query: bestMatch.name, product: bestMatch },
      lastProduct: bestMatch,
      lastMatchedProducts: [bestMatch],
      lastProductIdx: 0,
      pendingConfirmation: bestMatch.isAvailable
        ? { type: "add_last_product", product: bestMatch, qty: 1, label: `Add ${bestMatch.name} to cart?` }
        : null,
      reply: `Kya aap ${bestMatch.name} (${formatRupee(getEffectivePrice(bestMatch))}) ki baat kar rahe hain? Add karne ke liye 'Haan' boliye.`,
      stateAfter: "speaking"
    };
  }

  // Short, direct localized fallback
  return withMeta({
    intent: "unknown",
    reply: getLocalizedPhrase("unknown", activeLang, {}, activeStyle),
    stateAfter: "speaking"
  });
}

/**
 * Evaluate ALL SpeechRecognition alternatives and pick the first meaningful (non-unknown) match.
 * Dramatically improves 1-try Hinglish voice recognition accuracy!
 */
export function parseBestAlternative(alternatives, ctx = {}) {
  const list = Array.isArray(alternatives)
    ? alternatives.map((t) => String(t || "").trim()).filter(Boolean)
    : [];
  if (list.length === 0) {
    return { text: "", result: parseHeySipCommand("", ctx) };
  }
  let fallback = null;
  for (const candidate of list) {
    const cleaned = candidate
      .replace(/\b(?:kart)\b/gi, "cart")
      .replace(/\b(?:minu)\b/gi, "menu");
    const result = parseHeySipCommand(cleaned, ctx);
    if (!fallback) fallback = { text: candidate, result };
    if (result.intent && result.intent !== "unknown" && result.intent !== "empty") {
      return { text: candidate, result };
    }
  }
  return fallback;
}

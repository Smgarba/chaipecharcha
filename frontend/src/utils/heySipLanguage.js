// Sip — Layer 2: Language & Regional Style Detection System
// STRICTLY NO Hindi language category!
// Response languages: "en" (English) and "hinglish" (Hinglish — Roman script)
// Indori is a REGIONAL SPEAKING STYLE ("indori") of Hinglish.
// English regional varieties detected as style: "indian_english" | "us_english" | "uk_english" | "formal_english" | "normal_english"

import { normalizeHinglishText } from "./heySipNormalizer.js";

export const SUPPORTED_LANGS = ["en", "hinglish"];
export const SUPPORTED_STYLES = [
  "friendly_hinglish",
  "indori",
  "formal_hinglish",
  "normal_english",
  "formal_english",
  "indian_english",
  "us_english",
  "uk_english"
];

const EXPLICIT_LOCK_PATTERNS = [
  {
    lang: "auto",
    style: null,
    re: /\b(auto language|automatic language|language auto|default language|normal language)\b/i
  },
  {
    lang: "en",
    style: "normal_english",
    re: /\b(english mein baat karo|english me baat karo|speak in english|talk in english|switch to english|english mein bolo|english me bolo|only english|in english please|english please)\b/i
  },
  {
    lang: "hinglish",
    style: "indori",
    re: /\b(indori mein baat karo|indori me baat karo|indori mein bolo|indori me bolo|indori bol|indore ki language bol|indori language bol|indori style mein bol|malwi mein bolo|malwi bol|indori andaaz)\b/i
  },
  {
    lang: "hinglish",
    style: "friendly_hinglish",
    re: /\b(hinglish mein baat karo|hinglish me baat karo|hinglish mein bolo|hinglish me bolo|switch to hinglish|speak hinglish|hindi mein baat karo|hindi me baat karo|speak in hindi|switch to hindi|hindi mein bolo|hindi me bolo)\b/i
  }
];

// Indori / Malwi regional style indicators (applied AFTER normalization!)
const INDORI_STRONG_INDICATORS = new Set([
  "hao", "hov", "kai", "koni", "nako", "riya", "bhiya"
]);
const INDORI_SUPPORTING_INDICATORS = new Set([
  "baba", "maharaj", "guru", "bhidu", "jhakaas", "bawal", "bhankas",
  "khamma", "ghani", "poha", "sarafa", "chappan", "mahakal", "apun", "riyi"
]);
const INDORI_PHRASE_INDICATORS = [
  /\bek\s+number\b/,
  /\btension\s+nako\s+le\b/,
  /\bload\s+nako\b/,
  /\bkai\s+haal\b/,
  /\bram\s+ram\b/,
  /\bsun\s+riya\b/,
  /\bkar\s+riya\b/,
  /\bho\s+riya\b/,
  /\bchal\s+riya\b/,
  /\bja\s+riya\b/
];

const SHORT_CONTEXT_MESSAGES = new Set([
  "hello", "hi", "hey", "ok", "okay", "haan", "yes", "no", "nahi",
  "achha", "theek", "baba", "bhiya", "maharaj", "ram", "nako", "hmm", "hm"
]);

const FORMAL_HINGLISH_MARKERS = /\b(kripaya|dhanyawad|namaskar|kripya|pradan|sahayata|bataiye)\b/;
const FORMAL_ENGLISH_MARKERS = /\b(could you please|would you please|thank you very much|i would like to|please provide|may i know|appreciate)\b/;

// English regional variety markers (US / UK / Indian English)
const UK_ENGLISH_MARKERS = /\b(colour|flavour|favourite|centre|cheque|mum|flat|takeaway|fizzy|chips|biscuit|mate|cheers|brilliant|lovely|queue|quid|petrol|bloke|reckon|sorted|cuppa|biscuits|lift|loo|mobile number)\b/;
const US_ENGLISH_MARKERS = /\b(color|flavor|favorite|center|mom|apartment|takeout|soda|fries|awesome|gotta|wanna|yall|buddy|guys|totally|bucks|dollar|dollars|trash|sidewalk|vacation|truck|cookie|cookies|cell phone)\b/;
const INDIAN_ENGLISH_MARKERS = /\b(prepone|revert|do the needful|out of station|pass out|good name|same to same|one doubt|confirm once|rupees|lakh|crore|tiffin|rs\.?|inr|kindly|timings|itself|today only|veg only|now only|what is your good name|please revert|please tell fast)\b/;

const HINGLISH_GRAMMAR_MARKERS = new Set([
  "hai", "hain", "hoon", "ho", "tha", "thi", "kya", "kyun", "kaise",
  "kaisa", "kaisi", "kidhar", "kahan", "kab", "kaun", "kitna", "kitni", "kitne",
  "mujhe", "mujhko", "mera", "meri", "mere", "tum", "tumhe", "tumhara", "tumhari", "aap", "aapka",
  "aapki", "apna", "apni", "hum", "hamara", "hamari", "main", "nahi",
  "na", "mat", "haan", "ji", "abhi", "aaj", "kal", "par", "pe", "se",
  "ko", "ka", "ki", "ke", "aur", "ya", "lekin", "magar", "toh", "bhi", "bahut", "thoda",
  "batao", "bata", "bataiye", "dikhao", "dikha", "kholo", "khol", "karo", "kar",
  "chahiye", "milegi", "milega", "milta", "mil", "sakti", "sakta", "sakte", "hota", "hoti",
  "hote", "raha", "rahi", "rahe", "gaya", "gayi", "gaye", "liya", "diya", "diye", "de",
  "lagao", "laga", "daalo", "dalo", "hatao", "bhejo", "baat", "yaar", "dost", "bhai", "bilkul",
  "achha", "badhiya", "mast", "theek", "ek", "do", "teen",
  "subah", "raat", "shaam", "chai", "khana", "khaana", "neend", "bhookh", "pani",
  "sasti", "kadak", "garam", "thanda", "chini", "paisa", "paise", "kat", "band", "khula",
  "khulega", "ruko", "ruk", "chhodo", "suno", "sun", "bolo", "bol", "boliye", "samajh",
  "arey", "are", "o", "oye", "haal", "chaal", "dijiye", "karna", "karni", "karne",
  "phir", "dobara", "samjha", "tak", "pahuncha", "pata", "zaroor", "shayad", "jaldi",
  "dheere", "waise", "isliye", "kyunki", "kisliye", "filhaal", "yahan", "wahan", "kaam",
  "woh", "ye", "isko", "usko", "unko", "tera", "teri", "dekho", "chalo", "aao", "jao", "mila", "pasand", "ab", "aayo"
]);

const ENGLISH_GRAMMAR = new Set([
  "the", "is", "are", "was", "were", "am", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "can", "could", "will", "would", "shall", "should", "may", "might",
  "what", "where", "when", "who", "whom", "which", "why", "how", "this", "that", "these",
  "those", "you", "your", "yours", "we", "our", "they", "their", "she", "he", "his", "her",
  "its", "my", "mine", "for", "with", "about", "from", "into", "over", "under", "between",
  "show", "please", "tell", "give", "want", "need", "like", "know", "think", "feel", "make",
  "take", "find", "check", "open", "close", "help", "track", "cancel", "available",
  "today", "tomorrow", "morning", "evening", "night", "good", "great", "fine", "tired",
  "bored", "joke", "funny", "sorry", "thank", "thanks", "welcome", "hello", "doing", "going",
  "looking", "much", "many", "more", "some", "any", "there", "here", "now", "very", "just",
  "not", "yes", "yeah", "sure", "because", "really", "actually", "speak", "switch",
  "english", "language", "human", "manager", "complaint", "explore", "place", "answer",
  "colour", "color", "flavour", "flavor", "favourite", "favorite", "mate", "awesome",
  "cheers", "takeaway", "takeout", "chips", "fries", "soda", "fizzy", "biscuit", "cuppa",
  "apartment", "flat", "prepone", "revert", "kindly", "rupees", "lakh", "crore"
]);

// Common English loanwords frequently used inside Hinglish sentences
const NEUTRAL_LOAN_WORDS = new Set([
  "menu", "cart", "order", "orders", "offer", "offers", "coupon", "coupons", "price",
  "delivery", "charge", "charges", "status", "track", "tracking", "login", "account",
  "upi", "cod", "otp", "ipp", "club", "points", "refund", "support", "admin", "ok",
  "okay", "yes", "no", "hi", "hello", "hey", "bye", "thanks", "thank", "please",
  "tea", "coffee", "snack", "snacks", "combo", "flask", "maggi", "bun",
  "maska", "sip", "online", "offline", "website", "site", "app", "link", "code", "id",
  "slot", "slots", "schedule", "kitchen", "open", "close", "paused", "pause", "address",
  "location", "pincode", "area", "indore", "gst", "fssai", "udyam", "msme", "free",
  "discount", "bill", "total", "subtotal", "qty", "quantity", "item", "items", "product",
  "products", "next", "back", "stop", "cancel", "done", "confirm", "repeat", "help", "home",
  "joke", "payment", "rate", "time", "timing"
]);

function detectEnglishVariant(joined) {
  if (UK_ENGLISH_MARKERS.test(joined)) return { style: "uk_english", englishVariant: "uk" };
  if (US_ENGLISH_MARKERS.test(joined)) return { style: "us_english", englishVariant: "us" };
  if (INDIAN_ENGLISH_MARKERS.test(joined)) return { style: "indian_english", englishVariant: "indian" };
  if (FORMAL_ENGLISH_MARKERS.test(joined)) return { style: "formal_english", englishVariant: "standard" };
  return { style: "normal_english", englishVariant: "standard" };
}

export function matchLanguageSwitchCommand(norm) {
  for (const entry of EXPLICIT_LOCK_PATTERNS) {
    if (entry.re.test(norm)) {
      if (entry.lang === "auto") {
        return {
          intent: "language_switch",
          lockedLang: null,
          activeLang: "hinglish",
          activeStyle: "friendly_hinglish",
          englishVariant: null,
          reply: "Done! Ab main automatically aapki language aur style detect karke usi mein reply karunga.",
          stateAfter: "speaking"
        };
      }
      const key = entry.style === "indori" ? "indori" : entry.lang;
      const replies = {
        en: "Sure! I will speak in English now. Switch anytime you like!",
        indori: "Hao bhiya! Ab apun ekdum Indori andaaz mein hi baat karega!",
        hinglish: "Done! Ab Hinglish mein baat karte hain!"
      };
      return {
        intent: "language_switch",
        lockedLang: entry.lang,
        activeLang: entry.lang,
        activeStyle: entry.style,
        englishVariant: entry.lang === "en" ? "standard" : null,
        reply: replies[key],
        stateAfter: "speaking"
      };
    }
  }
  return null;
}

/**
 * Layer 2: Detect language ("en" | "hinglish" ONLY — NEVER "hi"!),
 * regional speaking style ("indori" | "friendly_hinglish" | "formal_hinglish" | "indian_english" | "us_english" | "uk_english" | "formal_english" | "normal_english"),
 * English variant ("indian" | "us" | "uk" | "standard" | null), and confidence.
 */
export function detectLanguageAndStyle(rawText, prevLang = "hinglish", prevStyle = "friendly_hinglish", lockedLang = null) {
  const safePrevLang = SUPPORTED_LANGS.includes(prevLang) ? prevLang : "hinglish";
  const safePrevStyle = SUPPORTED_STYLES.includes(prevStyle) ? prevStyle : "friendly_hinglish";

  const { originalText, normalizedText, tokens, matchedVariants } = normalizeHinglishText(rawText);
  if (!originalText) {
    return {
      originalText: "",
      normalizedText: "",
      language: safePrevLang,
      style: safePrevStyle,
      englishVariant: safePrevLang === "en" ? "standard" : null,
      confidence: 0.5,
      matchedVariants: []
    };
  }

  // Devanagari input is NEVER classified as "hi" — ALWAYS maps to "hinglish"!
  const devanagariChars = (originalText.match(/[\u0900-\u097F]/g) || []).length;
  const latinChars = (originalText.match(/[a-zA-Z]/g) || []).length;
  if (devanagariChars >= 2 && devanagariChars >= latinChars * 0.4) {
    if (lockedLang === "en") {
      return {
        originalText,
        normalizedText,
        language: "en",
        style: "normal_english",
        englishVariant: "standard",
        confidence: 0.9,
        matchedVariants
      };
    }
    return {
      originalText,
      normalizedText,
      language: "hinglish",
      style: safePrevStyle === "indori" ? "indori" : "friendly_hinglish",
      englishVariant: null,
      confidence: 0.92,
      matchedVariants
    };
  }

  if (tokens.length === 0) {
    return {
      originalText,
      normalizedText,
      language: safePrevLang,
      style: safePrevStyle,
      englishVariant: safePrevLang === "en" ? "standard" : null,
      confidence: 0.5,
      matchedVariants
    };
  }

  const joined = normalizedText;

  // Respect explicit locked preference
  if (lockedLang && SUPPORTED_LANGS.includes(lockedLang)) {
    if (lockedLang === "en") {
      const { style, englishVariant } = detectEnglishVariant(joined);
      return { originalText, normalizedText, language: "en", style, englishVariant, confidence: 0.96, matchedVariants };
    }
    return {
      originalText,
      normalizedText,
      language: "hinglish",
      style: safePrevStyle === "indori" ? "indori" : "friendly_hinglish",
      englishVariant: null,
      confidence: 0.96,
      matchedVariants
    };
  }

  let indoriStrongCount = 0;
  let indoriSupportCount = 0;
  let indoriPhraseHit = false;
  let hinglishScore = 0;
  let englishStrongScore = 0;

  for (const re of INDORI_PHRASE_INDICATORS) {
    if (re.test(joined)) indoriPhraseHit = true;
  }

  if (/\b(show me|tell me|give me|help me|can you|could you|would you|what is|where is|how are|are you|i am|i want|i need|please show|track my|change my|my order)\b/.test(joined)) {
    englishStrongScore += 1.6;
  }

  for (const tok of tokens) {
    if (INDORI_STRONG_INDICATORS.has(tok)) {
      indoriStrongCount++;
      hinglishScore += 1.1;
    } else if (INDORI_SUPPORTING_INDICATORS.has(tok)) {
      indoriSupportCount++;
      hinglishScore += 0.9;
    }
    if (HINGLISH_GRAMMAR_MARKERS.has(tok)) {
      if ((tok === "me" || tok === "the") && /\b(show|tell|give|help|for|with|to|from|is|are|can|could|would|please|want|need)\b/.test(joined)) {
        continue;
      }
      hinglishScore += 1.2;
    }
    if (!NEUTRAL_LOAN_WORDS.has(tok) && ENGLISH_GRAMMAR.has(tok)) {
      englishStrongScore += 1.3;
    }
  }

  // Regional English boost (even if a sentence uses Indian/UK/US specific terms)
  if (UK_ENGLISH_MARKERS.test(joined) || US_ENGLISH_MARKERS.test(joined)) {
    englishStrongScore += 1.5;
  }
  if (INDIAN_ENGLISH_MARKERS.test(joined) && hinglishScore === 0) {
    englishStrongScore += 1.5;
  }

  const isSingleCommonIndoriWord =
    tokens.length <= 3 &&
    indoriStrongCount === 0 &&
    indoriSupportCount <= 1 &&
    !indoriPhraseHit;

  const isTrulyIndori =
    !isSingleCommonIndoriWord &&
    (indoriPhraseHit ||
      (indoriStrongCount >= 1 && (indoriSupportCount >= 1 || tokens.length >= 3 || indoriStrongCount >= 2)) ||
      indoriSupportCount >= 2 ||
      (indoriStrongCount >= 1 && tokens.length === 1 && (tokens[0] === "hao" || tokens[0] === "hov" || tokens[0] === "nako" || tokens[0] === "koni")));

  // Short ambiguous words keep recent conversational language & style
  if (tokens.length <= 2 && !isTrulyIndori && englishStrongScore === 0) {
    const allShort = tokens.every((t) => SHORT_CONTEXT_MESSAGES.has(t) || NEUTRAL_LOAN_WORDS.has(t));
    if (allShort) {
      return {
        originalText,
        normalizedText,
        language: safePrevLang,
        style: safePrevStyle,
        englishVariant: safePrevLang === "en" ? "standard" : null,
        confidence: 0.65,
        matchedVariants
      };
    }
  }

  const hasBhiyaWithHinglish = tokens.includes("bhiya") && hinglishScore >= 2.2;
  const hasMixedHinglishOpener = /^(bhai|yaar|dost|bhaiya|arey|oye)\b/.test(joined) && tokens.length >= 3;

  // English wins ONLY when clearly dominant (prevents single loanwords or mixed Hinglish openers from flipping Hinglish!)
  if (englishStrongScore >= 1.3 && englishStrongScore > hinglishScore * 1.15 && !isTrulyIndori && !hasMixedHinglishOpener) {
    const { style, englishVariant } = detectEnglishVariant(joined);
    const confidence = Math.min(0.98, 0.72 + Math.min(0.26, (englishStrongScore - hinglishScore) * 0.08));
    return { originalText, normalizedText, language: "en", style, englishVariant, confidence, matchedVariants };
  }

  // Indori is a REGIONAL STYLE of Hinglish (language = "hinglish", style = "indori")
  if ((isTrulyIndori || hasBhiyaWithHinglish) && hinglishScore >= englishStrongScore * 0.9) {
    const confidence = indoriPhraseHit || indoriStrongCount >= 1 ? 0.94 : 0.85;
    return {
      originalText,
      normalizedText,
      language: "hinglish",
      style: "indori",
      englishVariant: null,
      confidence,
      matchedVariants
    };
  }

  // Hinglish (formal or friendly)
  if (hinglishScore > 0) {
    const isFormal = FORMAL_HINGLISH_MARKERS.test(joined);
    const confidence = Math.min(0.95, 0.72 + Math.min(0.23, hinglishScore * 0.06));
    return {
      originalText,
      normalizedText,
      language: "hinglish",
      style: isFormal ? "formal_hinglish" : "friendly_hinglish",
      englishVariant: null,
      confidence,
      matchedVariants
    };
  }

  // Fallback: preserve recent conversational language & style
  return {
    originalText,
    normalizedText,
    language: safePrevLang,
    style: safePrevStyle,
    englishVariant: safePrevLang === "en" ? "standard" : null,
    confidence: 0.55,
    matchedVariants
  };
}

export function detectMessageLanguage(rawText, prevLang = "hinglish", lockedLang = null) {
  return detectLanguageAndStyle(rawText, prevLang, "friendly_hinglish", lockedLang).language;
}

/**
 * Pick matching TTS BCP-47 lang code and browser SpeechSynthesisVoice (supports US / UK / Indian English + Hinglish!).
 */
export function pickTtsLangAndVoice(lang, voices = [], style = "friendly_hinglish") {
  const list = Array.isArray(voices) ? voices : [];
  if (lang === "en") {
    if (style === "uk_english") {
      return {
        ttsLang: "en-GB",
        voice:
          list.find((v) => /en[-_]GB/i.test(v.lang)) ||
          list.find((v) => /en[-_]IN/i.test(v.lang)) ||
          list.find((v) => /en[-_]US/i.test(v.lang)) ||
          null
      };
    }
    if (style === "us_english") {
      return {
        ttsLang: "en-US",
        voice:
          list.find((v) => /en[-_]US/i.test(v.lang)) ||
          list.find((v) => /en[-_]IN/i.test(v.lang)) ||
          list.find((v) => /en[-_]GB/i.test(v.lang)) ||
          null
      };
    }
    return {
      ttsLang: "en-IN",
      voice:
        list.find((v) => /en[-_]IN/i.test(v.lang) && /natural|neural|google|neerja|prabhat|rishi/i.test(v.name)) ||
        list.find((v) => /en[-_]IN/i.test(v.lang)) ||
        list.find((v) => /en[-_](US|GB)/i.test(v.lang)) ||
        null
    };
  }
  return {
    ttsLang: "en-IN",
    voice:
      list.find((v) => /hi[-_]IN/i.test(v.lang) && /google|swara|madhur|natural|neural/i.test(v.name)) ||
      list.find((v) => /en[-_]IN/i.test(v.lang) && /google|neerja|prabhat|natural|neural|rishi/i.test(v.name)) ||
      list.find((v) => /en[-_]IN/i.test(v.lang)) ||
      list.find((v) => /hi[-_]IN/i.test(v.lang)) ||
      null
  };
}

/**
 * Layer 3 helper: Localize standard dynamic responses using ONLY "en" (with US/UK/Indian English flavour!)
 * or "hinglish" (with Indori flavour ONLY when style === "indori").
 */
export function getLocalizedPhrase(key, lang = "hinglish", vars = {}, style = "friendly_hinglish") {
  const { name = "", price = "", open = "", close = "", fee = "", freeAbove = "", min = "", areas = "", count = 0 } = vars;
  const isIndori = lang === "hinglish" && style === "indori";

  const table = {
    unknown: {
      en: style === "uk_english" ? "Sorry mate, I didn't quite catch that." : style === "us_english" ? "Sorry, I didn't catch that!" : "Sorry, I didn't understand that.",
      indori: "Koni samjha baba! Ek baar phir bolo?",
      hinglish: "Mujhe samajh nahi aaya."
    },
    hmm_clarify: {
      en: "Take your time! Should I continue, show the menu, or cancel?",
      indori: "Hao baba, soch lo! Menu dikhaun ya aage badhein?",
      hinglish: "Hmm ka matlab clear nahi hua—kya main proceed karun, menu dikhaun, ya cancel karun?"
    },
    menu_open: {
      en:
        style === "uk_english"
          ? `Brilliant! Here's our latest menu — ${count} items are available right now.`
          : style === "us_english"
            ? `Awesome! Here's our latest menu — ${count} items are available right now.`
            : style === "indian_english"
              ? `Sure! Kindly check our latest menu — ${count} items are currently available.`
              : `Of course! I'll open the menu for you — ${count} items are currently available.`,
      indori: `Hao maharaj! Aapke liye menu khol deta hoon — abhi ${count} items ready hain!`,
      hinglish: `Bilkul! Ye raha Chai Pe Charcha menu — ${count} items available hain.`
    },
    delivery_charge: {
      en: `The standard delivery charge is ${fee}.${freeAbove ? ` Free delivery is available above ${freeAbove}.` : ""}`,
      indori: `Hao baba, standard delivery charge ${fee} hai.${freeAbove ? ` ${freeAbove} ke upar bilkul free delivery!` : ""}`,
      hinglish: `Standard delivery charge ${fee} hai.${freeAbove ? ` Aur ${freeAbove} se upar free delivery milti hai.` : ""}`
    },
    min_order: {
      en: `The minimum order value is ${min}.`,
      indori: `Minimum order ${min} hai bhiya.`,
      hinglish: `Minimum order value ${min} hai.`
    },
    kitchen_open: {
      en: `Yes! Our kitchen is open right now and accepting orders.${close ? ` Closing time is ${close}.` : ""}`,
      indori: `Hao baba! Kitchen ekdum chalu hai aur orders le riya hai!${close ? ` ${close} tak scene jam raha hai.` : ""}`,
      hinglish: `Ji haan! Hamari kitchen abhi open hai aur orders accept kar rahi hai.${close ? ` Closing time ${close} hai.` : ""} Kya aap kuch order karna chahenge?`
    },
    kitchen_closed: {
      en: `Sorry, our kitchen is currently closed.${open ? ` Next opening time is ${open}.` : ""}`,
      indori: `Nako baba, kitchen abhi band hai.${open ? ` ${open} pe wapas chalu hoga.` : ""}`,
      hinglish: `Ji, hamari kitchen abhi closed hai.${open ? ` Next opening time ${open} hai.` : ""}`
    },
    unconfirmed: {
      en: "I don't have verified information about that right now. I don't want to give you an incorrect answer.",
      indori: "Nako baba, iski confirmed jankari abhi mere paas koni. Main galat baat nahi bolunga!",
      hinglish: "Mujhe is information ka confirmed answer abhi available nahi hai. Aap hamari website par details check kar sakte hain."
    },
    want_chai_generic: {
      en: style === "uk_english" ? "Lovely! Fancy a particular cuppa from our menu?" : "Sure! Which chai would you like to order?",
      indori: "Hao bhiya! Kaunsi chai mangwana chahenge?",
      hinglish: "Bilkul! Kaunsi chai order karna chahenge?"
    },
    added_to_cart: {
      en: `Added ${count} ${name} to your cart (${price}).`,
      indori: `Ek number! ${count} ${name} cart mein daal diya (${price}).`,
      hinglish: `Bilkul! ${count} ${name} cart mein add kar ${count > 1 ? "diye" : "diya"} hai (${price}).`
    },
    indore_delivery: {
      en: `Yes, we deliver in Indore across ${areas}.`,
      indori: `Hao maharaj! Apne Indore mein delivery ek number chalti hai — ${areas} aur aas-paas ke areas mein!`,
      hinglish: `Ji haan! Indore mein delivery available hai — ${areas} aur aas-paas ke areas mein.`
    }
  };

  if (isIndori && table[key]?.indori) return table[key].indori;
  return table[key]?.[lang] || table[key]?.hinglish || "";
}

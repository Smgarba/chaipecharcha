// Sip — Updated Language & Speaking Style Detection System
// Response languages: "en" (English), "hi" (Hindi), "hinglish" (Hinglish)
// Indori is a REGIONAL SPEAKING STYLE ("indori") of Hindi — NOT a separate language!
// Speaking styles: "normal_hindi" | "indori" | "formal_hindi" | "friendly_hinglish" | "normal_english" | "formal_english"

export const SUPPORTED_LANGS = ["en", "hi", "hinglish"];
export const SUPPORTED_STYLES = [
  "normal_hindi",
  "indori",
  "formal_hindi",
  "friendly_hinglish",
  "normal_english",
  "formal_english"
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
    lang: "hi",
    style: "normal_hindi",
    re: /\b(hindi mein baat karo|hindi me baat karo|speak in hindi|switch to hindi|hindi mein bolo|hindi me bolo|shuddh hindi|only hindi)\b/i
  },
  {
    lang: "hi",
    style: "indori",
    re: /\b(indori mein baat karo|indori me baat karo|indori mein bolo|indori me bolo|indori bol|indore ki language bol|indori language bol|indori style mein bol|malwi mein bolo|malwi bol|indori andaaz)\b/i
  },
  {
    lang: "hinglish",
    style: "friendly_hinglish",
    re: /\b(hinglish mein baat karo|hinglish me baat karo|hinglish mein bolo|hinglish me bolo|switch to hinglish|speak hinglish)\b/i
  }
];

// Strong Indori regional style indicators
const INDORI_STRONG_INDICATORS = new Set([
  "hao", "hov", "kai", "koni", "nako", "riyaa", "riya", "bhiya"
]);

// Supporting Indori indicators (NEVER trigger Indori alone from a single common word like "baba" / "bhiya" / "hello")
const INDORI_SUPPORTING_INDICATORS = new Set([
  "baba", "maharaj", "guru", "bhidu", "jhakaas", "jhakas", "bawal", "bhankas",
  "khamma", "ghani", "poha", "sarafa", "chappan", "mahakal", "apun", "riyi", "ri"
]);

const INDORI_PHRASE_INDICATORS = [
  /\bek\s+number\b/,
  /\btension\s+nako\s+le\b/,
  /\bload\s+nako\b/,
  /\bkai\s+haal\b/,
  /\bram\s+ram\b/,
  /\bsun\s+riya\b/,
  /\bkar\s+riya\b/,
  /\bho\s+riya\b/
];

const SHORT_CONTEXT_MESSAGES = new Set([
  "hello", "hi", "hey", "ok", "okay", "haan", "han", "ha", "yes", "no", "nahi",
  "achha", "accha", "theek", "thik", "baba", "bhiya", "maharaj", "ram", "nako"
]);

const FORMAL_HINDI_MARKERS = /\b(kripaya|dhanyawad|aapka|aapki|kripya|pradan|jankari|upalabdha|namaskar|sahayata)\b|(कृपया|धन्यवाद|नमस्कार|उपलब्ध|सहायता|बताइए|चाहिए)/;
const FORMAL_ENGLISH_MARKERS = /\b(could you please|would you please|kindly|thank you very much|i would like to|please provide|may i know|appreciate)\b/;

const HINDI_GRAMMAR_MARKERS = new Set([
  "hai", "hain", "hoon", "hu", "ho", "tha", "thi", "kya", "kyun", "kyu", "kaise",
  "kaisa", "kaisi", "kidhar", "kahan", "kaha", "kab", "kaun", "kon", "kitna", "kitni", "kitne",
  "mujhe", "mujhko", "mera", "meri", "mere", "tum", "tumhara", "tumhari", "aap", "aapka",
  "aapki", "apna", "apni", "hum", "hamara", "hamari", "main", "mein", "nahi", "nahin",
  "nai", "na", "mat", "haan", "han", "ha", "ji", "abhi", "aaj", "kal", "par", "pe", "se",
  "ko", "ka", "ki", "ke", "aur", "ya", "lekin", "magar", "toh", "bhi", "bahut", "thoda",
  "batao", "bata", "bataiye", "dikhao", "dikha", "kholo", "khol", "karo", "kar", "kardo",
  "chahiye", "milegi", "milega", "milta", "mil", "sakti", "sakta", "sakte", "hota", "hoti",
  "hote", "raha", "rahi", "rahe", "gaya", "gayi", "gaye", "liya", "diya", "diye", "de",
  "lagao", "laga", "daalo", "dalo", "hatao", "bhejo", "baat", "yaar", "dost", "bhai", "bilkul",
  "accha", "achha", "badhiya", "badiya", "mast", "theek", "thik", "ek", "do", "teen",
  "subah", "raat", "shaam", "chai", "khana", "khaana", "neend", "bhookh", "bhook", "pani",
  "sasti", "kadak", "garam", "thanda", "chini", "paisa", "paise", "kat", "band", "khula",
  "khulega", "ruko", "ruk", "chhodo", "suno", "sun", "bolo", "bol", "boliye", "samajh",
  "arey", "are", "o", "oye", "haal", "chaal", "bata", "dijiye", "karna", "karni", "karne"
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
  "english", "language", "human", "manager", "complaint", "explore", "place", "answer"
]);

// Common English loanwords frequently used inside Hindi/Hinglish sentences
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
  "joke", "payment", "rate", "time", "timing", "timings"
]);

export function matchLanguageSwitchCommand(norm) {
  for (const entry of EXPLICIT_LOCK_PATTERNS) {
    if (entry.re.test(norm)) {
      if (entry.lang === "auto") {
        return {
          intent: "language_switch",
          lockedLang: null,
          activeLang: "hinglish",
          activeStyle: "friendly_hinglish",
          reply: "Done! Ab main automatically aapki language aur style detect karke usi mein reply karunga.",
          stateAfter: "speaking"
        };
      }
      const key = entry.style === "indori" ? "indori" : entry.lang;
      const replies = {
        en: "Sure! I will speak in English now. Switch anytime you like!",
        hi: "जी बिल्कुल! अब मैं हिंदी में बात करूँगा। आप कभी भी भाषा बदल सकते हैं।",
        indori: "Hao bhiya! Ab apun ekdum Indori andaaz mein hi baat karega!",
        hinglish: "Done! Ab friendly Hinglish mein baat karte hain!"
      };
      return {
        intent: "language_switch",
        lockedLang: entry.lang,
        activeLang: entry.lang,
        activeStyle: entry.style,
        reply: replies[key],
        stateAfter: "speaking"
      };
    }
  }
  return null;
}

/**
 * Core Language + Speaking Style detector.
 * Returns { language: "en" | "hi" | "hinglish", style: "normal_hindi" | "indori" | "formal_hindi" | "friendly_hinglish" | "normal_english" | "formal_english" }
 *
 * Rules:
 * - Indori is ALWAYS language="hi", style="indori" (NOT a separate language!)
 * - Single common word like "baba", "bhiya", or "hello" does NOT force Indori style.
 * - English loanwords inside a Hindi sentence do NOT flip language to English.
 * - Short messages preserve recent conversation context.
 */
export function detectLanguageAndStyle(rawText, prevLang = "hinglish", prevStyle = "friendly_hinglish", lockedLang = null) {
  const safePrevLang = SUPPORTED_LANGS.includes(prevLang) ? prevLang : "hinglish";
  const safePrevStyle = SUPPORTED_STYLES.includes(prevStyle) ? prevStyle : "friendly_hinglish";

  const text = String(rawText || "").trim();
  if (!text) return { language: safePrevLang, style: safePrevStyle };

  // Devanagari script -> Hindi language (check formal style)
  const devanagariChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) || []).length;
  if (devanagariChars >= 2 && devanagariChars >= latinChars * 0.4) {
    if (lockedLang && lockedLang !== "hi") {
      return { language: lockedLang, style: lockedLang === "en" ? "normal_english" : "friendly_hinglish" };
    }
    const isFormalHi = FORMAL_HINDI_MARKERS.test(text);
    return { language: "hi", style: isFormalHi ? "formal_hindi" : "normal_hindi" };
  }

  const tokens = text
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return { language: safePrevLang, style: safePrevStyle };

  const joined = tokens.join(" ");

  // Handle locked language preference
  if (lockedLang && SUPPORTED_LANGS.includes(lockedLang)) {
    if (lockedLang === "en") {
      return {
        language: "en",
        style: FORMAL_ENGLISH_MARKERS.test(joined) ? "formal_english" : "normal_english"
      };
    }
    if (lockedLang === "hi") {
      const style = safePrevStyle === "indori" ? "indori" : FORMAL_HINDI_MARKERS.test(joined) ? "formal_hindi" : "normal_hindi";
      return { language: "hi", style };
    }
    return { language: "hinglish", style: "friendly_hinglish" };
  }

  // Score Indori regional indicators carefully
  let indoriStrongCount = 0;
  let indoriSupportCount = 0;
  let indoriPhraseHit = false;
  let hindiScore = 0;
  let englishStrongScore = 0;
  let englishLoanCount = 0;

  for (const re of INDORI_PHRASE_INDICATORS) {
    if (re.test(joined)) indoriPhraseHit = true;
  }

  // Phrase-level English grammar boost ("show me the menu", "can you...", "what is...")
  if (/\b(show me|tell me|give me|help me|can you|could you|would you|what is|where is|how are|are you|i am|i want|i need|please show)\b/.test(joined)) {
    englishStrongScore += 1.6;
  }

  for (const tok of tokens) {
    if (INDORI_STRONG_INDICATORS.has(tok)) {
      indoriStrongCount++;
      hindiScore += 1.1; // Indori words are Hindi regional style
    } else if (INDORI_SUPPORTING_INDICATORS.has(tok)) {
      indoriSupportCount++;
      hindiScore += 0.9;
    }
    if (HINDI_GRAMMAR_MARKERS.has(tok)) {
      // Don't double-count English "me" / "the" inside clear English phrases
      if ((tok === "me" || tok === "the") && /\b(show|tell|give|help|for|with|to|from|is|are|can|could|would|please|want|need)\b/.test(joined)) {
        continue;
      }
      hindiScore += 1.2;
    }
    if (NEUTRAL_LOAN_WORDS.has(tok)) {
      englishLoanCount++;
    } else if (ENGLISH_GRAMMAR.has(tok)) {
      englishStrongScore += 1.3;
    }
  }

  // Rule: Do NOT classify as Indori just from ONE common word like "baba", "bhiya", or "hello"!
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

  // Short ambiguous messages ("hello", "okay", "haan", "achha", "theek hai", "baba") keep recent style/context
  if (tokens.length <= 2 && !isTrulyIndori && englishStrongScore === 0) {
    const allShort = tokens.every((t) => SHORT_CONTEXT_MESSAGES.has(t) || NEUTRAL_LOAN_WORDS.has(t));
    if (allShort) {
      return { language: safePrevLang, style: safePrevStyle };
    }
  }

  // Single "bhiya" inside a Hindi sentence (e.g. "Arey bhiya mujhe chai chahiye" or "Bhiya ek kadak chai laga do")
  const hasBhiyaWithHindi = tokens.includes("bhiya") && hindiScore >= 2.2;

  if ((isTrulyIndori || hasBhiyaWithHindi) && hindiScore >= englishStrongScore * 0.9) {
    return { language: "hi", style: "indori" };
  }

  // Clearly dominant English (requires real English grammar tokens, NOT just loanwords like "menu", "tea", "charge")
  if (englishStrongScore >= 1.3 && englishStrongScore > hindiScore * 1.15) {
    const isFormalEn = FORMAL_ENGLISH_MARKERS.test(joined);
    return { language: "en", style: isFormalEn ? "formal_english" : "normal_english" };
  }

  // Mixed Hindi + English ("Mujhe ek tea order karni hai", "What hai delivery charge?", "What kar rahe ho?")
  const hasMixedEnAndHi =
    hindiScore > 0 &&
    (englishStrongScore > 0 || (englishLoanCount > 0 && !tokens.every((t) => t === "chai" || t === "poha" || t === "samosa")));

  if (hasMixedEnAndHi) {
    return { language: "hinglish", style: "friendly_hinglish" };
  }

  // Mostly pure Hindi (Roman script, e.g. "Kya haal hai?", "Arey mujhe chai chahiye")
  if (hindiScore > 0) {
    const isFormalHi = FORMAL_HINDI_MARKERS.test(joined);
    return { language: "hi", style: isFormalHi ? "formal_hindi" : "normal_hindi" };
  }

  // Fallback: preserve recent conversational language & style (or friendly Hinglish)
  return { language: safePrevLang, style: safePrevStyle };
}

// Backwards-compatible wrapper
export function detectMessageLanguage(rawText, prevLang = "hinglish", lockedLang = null) {
  return detectLanguageAndStyle(rawText, prevLang, "friendly_hinglish", lockedLang).language;
}

/**
 * Pick matching TTS BCP-47 lang code and browser SpeechSynthesisVoice.
 */
export function pickTtsLangAndVoice(lang, voices = []) {
  const list = Array.isArray(voices) ? voices : [];
  if (lang === "hi") {
    return {
      ttsLang: "hi-IN",
      voice:
        list.find((v) => /hi[-_]IN/i.test(v.lang) && /natural|neural|google|swara|madhur|lekha/i.test(v.name)) ||
        list.find((v) => /hi[-_]IN/i.test(v.lang)) ||
        list.find((v) => /^hi/i.test(v.lang)) ||
        null
    };
  }
  if (lang === "en") {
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
 * Localize standard dynamic engine responses using BOTH `language` ("en"|"hi"|"hinglish")
 * AND `style` ("indori" adds regional flavour ONLY when style === "indori"!).
 */
export function getLocalizedPhrase(key, lang = "hinglish", vars = {}, style = "friendly_hinglish") {
  const { name = "", price = "", open = "", close = "", fee = "", freeAbove = "", min = "", areas = "", count = 0 } = vars;
  const isIndori = lang === "hi" && style === "indori";

  const table = {
    unknown: {
      en: "Sorry, I didn't understand that.",
      hi: "मुझे समझ नहीं आया।",
      indori: "Koni samjha baba! Ek baar phir bolo?",
      hinglish: "Mujhe samajh nahi aaya."
    },
    hmm_clarify: {
      en: "Take your time! Should I continue, show the menu, or cancel?",
      hi: "बताइए, क्या मैं आगे बढ़ूँ, मेनू दिखाऊँ, या कैंसल करूँ?",
      indori: "Hao baba, soch lo! Menu dikhaun ya aage badhein?",
      hinglish: "Hmm ka matlab clear nahi hua—kya main proceed karun, menu dikhaun, ya cancel karun?"
    },
    menu_open: {
      en: `Of course! I'll open the menu for you — ${count} items are currently available.`,
      hi: `बिल्कुल! आपके लिए मेनू खोल देता हूँ — अभी ${count} आइटम उपलब्ध हैं।`,
      indori: `Hao maharaj! Aapke liye menu khol deta hoon — abhi ${count} items ready hain!`,
      hinglish: `Bilkul! Ye raha Chai Pe Charcha menu — ${count} items available hain.`
    },
    delivery_charge: {
      en: `The standard delivery charge is ${fee}.${freeAbove ? ` Free delivery is available above ${freeAbove}.` : ""}`,
      hi: `सामान्य डिलीवरी चार्ज ${fee} है।${freeAbove ? ` ${freeAbove} से ऊपर फ्री डिलीवरी है।` : ""}`,
      indori: `Hao baba, standard delivery charge ${fee} hai.${freeAbove ? ` ${freeAbove} ke upar bilkul free delivery!` : ""}`,
      hinglish: `Standard delivery charge ${fee} hai.${freeAbove ? ` Aur ${freeAbove} se upar free delivery milti hai.` : ""}`
    },
    min_order: {
      en: `The minimum order value is ${min}.`,
      hi: `न्यूनतम ऑर्डर वैल्यू ${min} है।`,
      indori: `Minimum order ${min} hai bhiya.`,
      hinglish: `Minimum order value ${min} hai.`
    },
    kitchen_open: {
      en: `Yes! Our kitchen is open right now and accepting orders.${close ? ` Closing time is ${close}.` : ""}`,
      hi: `जी हाँ! हमारा किचन अभी खुला है और ऑर्डर ले रहा है।${close ? ` बंद होने का समय ${close} है।` : ""}`,
      indori: `Hao baba! Kitchen ekdum chalu hai aur orders le riya hai!${close ? ` ${close} tak scene jam raha hai.` : ""}`,
      hinglish: `Ji haan! Hamari kitchen abhi open hai aur orders accept kar rahi hai.${close ? ` Closing time ${close} hai.` : ""} Kya aap kuch order karna chahenge?`
    },
    kitchen_closed: {
      en: `Sorry, our kitchen is currently closed.${open ? ` Next opening time is ${open}.` : ""}`,
      hi: `क्षमा करें, हमारा किचन अभी बंद है।${open ? ` अगला खुलने का समय ${open} है।` : ""}`,
      indori: `Nako baba, kitchen abhi band hai.${open ? ` ${open} pe wapas chalu hoga.` : ""}`,
      hinglish: `Ji, hamari kitchen abhi closed hai.${open ? ` Next opening time ${open} hai.` : ""}`
    },
    unconfirmed: {
      en: "I don't have verified information about that right now. I don't want to give you an incorrect answer.",
      hi: "मेरे पास अभी इसकी पुष्टि की हुई जानकारी उपलब्ध नहीं है। मैं आपको गलत जानकारी नहीं देना चाहता।",
      indori: "Nako baba, iski confirmed jankari abhi mere paas koni. Main galat baat nahi bolunga!",
      hinglish: "Mujhe is information ka confirmed answer abhi available nahi hai. Aap hamari website par details check kar sakte hain."
    },
    want_chai_generic: {
      en: "Sure! Which chai would you like to order?",
      hi: "बिल्कुल! आपको कौन-सी चाय चाहिए?",
      indori: "Hao bhiya! Kaunsi chai mangwana chahenge?",
      hinglish: "Bilkul! Kaunsi chai order karna chahenge?"
    },
    added_to_cart: {
      en: `Added ${count} ${name} to your cart (${price}).`,
      hi: `${count} ${name} आपके कार्ट में जोड़ दिया गया है (${price})।`,
      indori: `Ek number! ${count} ${name} cart mein daal diya (${price}).`,
      hinglish: `Bilkul! ${count} ${name} cart mein add kar ${count > 1 ? "diye" : "diya"} hai (${price}).`
    },
    indore_delivery: {
      en: `Yes, we deliver in Indore across ${areas}.`,
      hi: `जी हाँ! हम इंदौर में ${areas} और आसपास के क्षेत्रों में डिलीवरी करते हैं।`,
      indori: `Hao maharaj! Apne Indore mein delivery ek number chalti hai — ${areas} aur aas-paas ke areas mein!`,
      hinglish: `Ji haan! Indore mein delivery available hai — ${areas} aur aas-paas ke areas mein.`
    }
  };

  if (isIndori && table[key]?.indori) return table[key].indori;
  return table[key]?.[lang] || table[key]?.hinglish || "";
}

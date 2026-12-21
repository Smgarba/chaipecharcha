// Sip — Section 37: Automatic Language Detection & Dynamic Language Switching
// Detects the dominant language/dialect of EVERY incoming message and adapts replies + TTS voice
// without resetting cart, orders, payment, or conversation state.

export const SUPPORTED_LANGS = ["en", "hi", "hinglish", "indori", "gu"];

const EXPLICIT_LOCK_PATTERNS = [
  {
    lang: "auto",
    re: /\b(auto language|automatic language|language auto|default language|normal language)\b/i
  },
  {
    lang: "en",
    re: /\b(english mein baat karo|english me baat karo|speak in english|talk in english|switch to english|english mein bolo|english me bolo|only english|in english please|english please)\b/i
  },
  {
    lang: "hi",
    re: /\b(hindi mein baat karo|hindi me baat karo|speak in hindi|switch to hindi|hindi mein bolo|hindi me bolo|shuddh hindi|only hindi)\b/i
  },
  {
    lang: "indori",
    re: /\b(indori mein baat karo|indori me baat karo|indori mein bolo|indori me bolo|indori bol|indore ki language bol|indori language bol|indori style mein bol|malwi mein bolo|malwi bol|indori andaaz)\b/i
  },
  {
    lang: "hinglish",
    re: /\b(hinglish mein baat karo|hinglish me baat karo|hinglish mein bolo|hinglish me bolo|switch to hinglish|speak hinglish)\b/i
  },
  {
    lang: "gu",
    re: /\b(gujarati mein baat karo|gujarati me baat karo|gujarati mein bolo|speak gujarati|gujarati ma bol)\b/i
  }
];

const INDORI_MARKERS = new Set([
  "hao", "baba", "bhiya", "bhaiya", "bhidu", "maharaj", "nako", "koni", "jhakaas", "jhakas",
  "bawal", "bhankas", "kai", "riya", "riyi", "ri", "khamma", "ghani", "poha", "sarafa",
  "chappan", "mahakal", "apun", "re", "guru", "load", "scene", "tapri"
]);

const GUJARATI_MARKERS = new Set([
  "mane", "joiye", "chhe", "che", "tamne", "tame", "kem", "cho", "levani", "levu",
  "aapjo", "batavo", "ketla", "ketlu", "shu", "khabar", "saras", "majama"
]);

const HINGLISH_MARKERS = new Set([
  "hai", "hain", "hoon", "hu", "ho", "tha", "thi", "the", "kya", "kyun", "kyu", "kaise",
  "kaisa", "kaisi", "kidhar", "kahan", "kaha", "kab", "kaun", "kon", "kitna", "kitni", "kitne",
  "mujhe", "mujhko", "mera", "meri", "mere", "tum", "tumhara", "tumhari", "aap", "aapka",
  "aapki", "apna", "apni", "hum", "hamara", "hamari", "main", "mein", "me", "nahi", "nahin",
  "nai", "na", "mat", "haan", "han", "ha", "ji", "abhi", "aaj", "kal", "par", "pe", "se",
  "ko", "ka", "ki", "ke", "aur", "ya", "lekin", "magar", "toh", "to", "bhi", "bahut", "thoda",
  "batao", "bata", "bataiye", "dikhao", "dikha", "kholo", "khol", "karo", "kar", "kardo",
  "chahiye", "milegi", "milega", "milta", "mil", "sakti", "sakta", "sakte", "hota", "hoti",
  "hote", "raha", "rahi", "rahe", "gaya", "gayi", "gaye", "liya", "diya", "diye", "de",
  "lagao", "daalo", "dalo", "hatao", "bhejo", "baat", "yaar", "dost", "bhai", "bilkul",
  "accha", "achha", "badhiya", "badiya", "mast", "theek", "thik", "ek", "do", "teen",
  "subah", "raat", "shaam", "chai", "khana", "khaana", "neend", "bhookh", "bhook", "pani",
  "sasti", "kadak", "garam", "thanda", "chini", "paisa", "paise", "kat", "band", "khula",
  "khulega", "ruko", "ruk", "chhodo", "suno", "sun", "bolo", "bol", "boliye", "samajh"
]);

const ENGLISH_GRAMMAR = new Set([
  "the", "is", "are", "was", "were", "am", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "can", "could", "will", "would", "shall", "should", "may", "might",
  "what", "where", "when", "who", "whom", "which", "why", "how", "this", "that", "these",
  "those", "you", "your", "yours", "we", "our", "they", "their", "she", "he", "his", "her",
  "its", "my", "mine", "for", "with", "about", "from", "into", "over", "under", "between",
  "show", "please", "tell", "give", "want", "need", "like", "know", "think", "feel", "make",
  "take", "find", "check", "open", "close", "help", "order", "track", "cancel", "price",
  "delivery", "charge", "charges", "menu", "cart", "available", "timing", "timings", "open",
  "today", "tomorrow", "morning", "evening", "night", "good", "great", "fine", "tired",
  "bored", "joke", "funny", "sorry", "thank", "thanks", "welcome", "hello", "doing", "going",
  "looking", "much", "many", "more", "some", "any", "there", "here", "now", "very", "just",
  "not", "yes", "yeah", "sure", "because", "could", "really", "actually", "please", "speak",
  "switch", "english", "language", "refund", "payment", "status", "address", "coupon", "offer",
  "offers", "schedule", "kitchen", "closed", "paused", "support", "human", "manager", "complaint"
]);

// Words shared across Hinglish & English (single word shouldn't flip conversation to English!)
const NEUTRAL_LOAN_WORDS = new Set([
  "menu", "cart", "order", "orders", "offer", "offers", "coupon", "coupons", "price",
  "delivery", "charge", "charges", "status", "track", "tracking", "login", "account",
  "upi", "cod", "otp", "ipp", "club", "points", "refund", "support", "admin", "ok",
  "okay", "yes", "no", "hi", "hello", "hey", "bye", "thanks", "thank", "please", "chai",
  "tea", "coffee", "snack", "snacks", "combo", "flask", "samosa", "poha", "maggi", "bun",
  "maska", "sip", "online", "offline", "website", "site", "app", "link", "code", "id",
  "slot", "slots", "schedule", "kitchen", "open", "close", "paused", "pause", "address",
  "location", "pincode", "area", "indore", "gst", "fssai", "udyam", "msme", "free",
  "discount", "bill", "total", "qty", "quantity", "item", "items", "product", "products",
  "next", "back", "stop", "cancel", "done", "confirm", "repeat", "help", "home", "joke"
]);

export function matchLanguageSwitchCommand(norm) {
  for (const entry of EXPLICIT_LOCK_PATTERNS) {
    if (entry.re.test(norm)) {
      if (entry.lang === "auto") {
        return {
          intent: "language_switch",
          lockedLang: null,
          activeLang: "hinglish",
          reply: "Done! Ab main automatically aapki language detect karke usi mein reply karunga.",
          stateAfter: "speaking"
        };
      }
      const replies = {
        en: "Sure! I will speak in English now. Switch anytime you like!",
        hi: "जी बिल्कुल! अब मैं हिंदी में बात करूँगा। आप कभी भी भाषा बदल सकते हैं।",
        indori: "Hao bhiya! Ab apun ekdum Indori andaaz mein hi baat karega!",
        hinglish: "Done baba! Ab apni natural Hinglish mein baat karte hain!",
        gu: "Haan baba! Have hu Gujarati ma vaat karish. Bolo shu joiye?"
      };
      return {
        intent: "language_switch",
        lockedLang: entry.lang,
        activeLang: entry.lang,
        reply: replies[entry.lang],
        stateAfter: "speaking"
      };
    }
  }
  return null;
}

/**
 * Detect language of the latest message according to Section 37 rules.
 * Never flips to English on a single English loanword inside Hinglish.
 */
export function detectMessageLanguage(rawText, prevLang = "hinglish", lockedLang = null) {
  if (lockedLang && SUPPORTED_LANGS.includes(lockedLang)) {
    return lockedLang;
  }
  const text = String(rawText || "").trim();
  if (!text) return prevLang || "hinglish";

  // Devanagari script check (strongest signal for Hindi)
  const devanagariChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) || []).length;
  if (devanagariChars >= 2 && devanagariChars >= latinChars * 0.4) {
    return "hi";
  }

  // Gujarati script check
  const gujChars = (text.match(/[\u0A80-\u0AFF]/g) || []).length;
  if (gujChars >= 2) {
    return "gu";
  }

  const tokens = text
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return prevLang || "hinglish";

  let indoriScore = 0;
  let gujScore = 0;
  let hinglishScore = 0;
  let englishStrongScore = 0;

  for (const tok of tokens) {
    if (INDORI_MARKERS.has(tok)) {
      indoriScore += tok === "bhiya" || tok === "hao" || tok === "nako" || tok === "koni" || tok === "maharaj" || tok === "riya" || tok === "jhakaas" || tok === "bawal" || tok === "bhankas" || tok === "khamma" ? 2.2 : 1.2;
    }
    if (GUJARATI_MARKERS.has(tok)) {
      gujScore += tok === "mane" || tok === "joiye" || tok === "chhe" || tok === "tamne" || tok === "levani" ? 2.5 : 1.5;
    }
    if (HINGLISH_MARKERS.has(tok)) {
      hinglishScore += 1.4;
    }
    if (ENGLISH_GRAMMAR.has(tok) && !NEUTRAL_LOAN_WORDS.has(tok)) {
      englishStrongScore += 1.3;
    }
  }

  // Strong Gujarati sentence ("mane chai joiye")
  if (gujScore >= 2.5 && gujScore > hinglishScore && gujScore > englishStrongScore) {
    return "gu";
  }

  // Strong Indori / Malwi dialect
  if (indoriScore >= 2.2 && indoriScore >= englishStrongScore * 0.8) {
    return "indori";
  }

  // Pure single/short neutral loanword keeps previous language (no jarring flip!)
  if (tokens.length <= 2 && englishStrongScore === 0 && hinglishScore === 0 && indoriScore === 0) {
    return prevLang || "hinglish";
  }

  // Equal mix -> natural Hinglish
  if (hinglishScore > 0 && englishStrongScore > 0 && Math.abs(hinglishScore - englishStrongScore) <= 0.6) {
    return "hinglish";
  }

  // Clearly dominant English sentence (requires strong non-loanword English words)
  if (englishStrongScore >= 1.3 && englishStrongScore > hinglishScore * 1.15 && englishStrongScore > indoriScore) {
    return "en";
  }

  // Clearly Hinglish
  if (hinglishScore > 0) {
    return "hinglish";
  }

  // English greeting / sentence with clear grammar tokens
  if (tokens.length >= 2 && englishStrongScore >= 1.3) {
    return "en";
  }

  return prevLang || "hinglish";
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
  if (lang === "gu") {
    return {
      ttsLang: "gu-IN",
      voice:
        list.find((v) => /gu[-_]IN/i.test(v.lang)) ||
        list.find((v) => /hi[-_]IN/i.test(v.lang)) ||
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
  // Hinglish & Indori sound best on hi-IN / en-IN Indian voices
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
 * Localize standard dynamic engine responses (menu, cart, delivery, unknown, greetings)
 * while preserving product names, ₹ prices, Order IDs, and assistant name "Sip".
 */
export function getLocalizedPhrase(key, lang = "hinglish", vars = {}) {
  const { name = "", price = "", open = "", close = "", fee = "", freeAbove = "", min = "", areas = "", count = 0 } = vars;
  const table = {
    unknown: {
      en: "Sorry, I didn't understand that.",
      hi: "मुझे समझ नहीं आया।",
      indori: "Koni samjha baba! Ek baar phir bolo?",
      gu: "Mane samjayu nahi. Fari thi kaho ne?",
      hinglish: "Mujhe samajh nahi aaya."
    },
    hmm_clarify: {
      en: "Take your time! Should I continue, show the menu, or cancel?",
      hi: "बताइए, क्या मैं आगे बढ़ूँ, मेनू दिखाऊँ, या कैंसल करूँ?",
      indori: "Hao baba, soch lo! Menu dikhaun ya aage badhein?",
      gu: "Shanti thi vicharo! Menu batavu ke aagal vadhiye?",
      hinglish: "Hmm ka matlab clear nahi hua—kya main proceed karun, menu dikhaun, ya cancel karun?"
    },
    menu_open: {
      en: `Here is our latest Chai Pe Charcha menu — ${count} items are currently available.`,
      hi: `ये रहा हमारा ताज़ा मेनू — अभी ${count} आइटम उपलब्ध हैं।`,
      indori: `Hao maharaj! Ye raha apna jhakaas menu — abhi ${count} items ready hain!`,
      gu: `Aa rahyu hamaru navu menu — haal ${count} items available chhe.`,
      hinglish: `Ye raha complete Chai Pe Charcha menu — ${count} items available hain.`
    },
    delivery_charge: {
      en: `The standard delivery charge is ${fee}.${freeAbove ? ` Free delivery is available above ${freeAbove}.` : ""}`,
      hi: `सामान्य डिलीवरी चार्ज ${fee} है।${freeAbove ? ` ${freeAbove} से ऊपर फ्री डिलीवरी है।` : ""}`,
      indori: `Baba, standard delivery charge ${fee} hai.${freeAbove ? ` ${freeAbove} ke upar bilkul free delivery!` : ""}`,
      gu: `Delivery charge ${fee} chhe.${freeAbove ? ` ${freeAbove} thi upar free delivery chhe.` : ""}`,
      hinglish: `Standard delivery charge ${fee} hai.${freeAbove ? ` Aur ${freeAbove} se upar free delivery milti hai.` : ""}`
    },
    min_order: {
      en: `The minimum order value is ${min}.`,
      hi: `न्यूनतम ऑर्डर वैल्यू ${min} है।`,
      indori: `Minimum order ${min} hai bhiya.`,
      gu: `Minimum order ${min} chhe.`,
      hinglish: `Minimum order value ${min} hai.`
    },
    kitchen_open: {
      en: `Yes! Our kitchen is open right now and accepting orders.${close ? ` Closing time is ${close}.` : ""}`,
      hi: `जी हाँ! हमारा किचन अभी खुला है और ऑर्डर ले रहा है।${close ? ` बंद होने का समय ${close} है।` : ""}`,
      indori: `Hao baba! Kitchen ekdum chalu hai aur orders le riya hai!${close ? ` ${close} tak scene jam raha hai.` : ""}`,
      gu: `Haan! Amaru kitchen haal chalu chhe.${close ? ` Closing time ${close} chhe.` : ""}`,
      hinglish: `Ji haan! Hamari kitchen abhi open hai aur orders accept kar rahi hai.${close ? ` Closing time ${close} hai.` : ""} Kya aap kuch order karna chahenge?`
    },
    kitchen_closed: {
      en: `Sorry, our kitchen is currently closed.${open ? ` Next opening time is ${open}.` : ""}`,
      hi: `क्षमा करें, हमारा किचन अभी बंद है।${open ? ` अगला खुलने का समय ${open} है।` : ""}`,
      indori: `Nako baba, kitchen abhi band hai.${open ? ` ${open} pe wapas chalu hoga.` : ""}`,
      gu: `Sorry, kitchen haal bandh chhe.${open ? ` Next opening time ${open} chhe.` : ""}`,
      hinglish: `Ji, hamari kitchen abhi closed hai.${open ? ` Next opening time ${open} hai.` : ""}`
    },
    unconfirmed: {
      en: "I don't have verified information about that right now. I don't want to give you an incorrect answer.",
      hi: "मेरे पास अभी इसकी पुष्टि की हुई जानकारी उपलब्ध नहीं है। मैं आपको गलत जानकारी नहीं देना चाहता।",
      indori: "Nako baba, iski confirmed jankari abhi mere paas koni. Main galat baat nahi bolunga!",
      gu: "Haal mane aa babat ni pakki mahiti nathi.",
      hinglish: "Mujhe is information ka confirmed answer abhi available nahi hai. Aap hamari website par details check kar sakte hain."
    },
    want_chai_generic: {
      en: "Sure! Which chai would you like to see or order?",
      hi: "बिल्कुल! आपको कौन-सी चाय चाहिए?",
      indori: "Hao baba! Ek number kadak chai ka scene banate hain! Kaunsi chai chahiye?",
      gu: "Haan baba! Kai chai levani chhe?",
      hinglish: "Wah! Chai ka mood ban gaya. Kaunsi chai dikhaun?"
    },
    added_to_cart: {
      en: `Added ${count} ${name} to your cart (${price}).`,
      hi: `${count} ${name} आपके कार्ट में जोड़ दिया गया है (${price})।`,
      indori: `Ek number! ${count} ${name} cart mein daal diya (${price}).`,
      gu: `${count} ${name} cart ma add kari didhu chhe (${price}).`,
      hinglish: `Bilkul! ${count} ${name} cart mein add kar ${count > 1 ? "diye" : "diya"} hai (${price}).`
    },
    indore_delivery: {
      en: `Yes, we deliver in Indore across ${areas}.`,
      hi: `जी हाँ! हम इंदौर में ${areas} और आसपास के क्षेत्रों में डिलीवरी करते हैं।`,
      indori: `Hao maharaj! Apne Indore mein delivery ek number chalti hai — ${areas} aur aas-paas ke areas mein!`,
      gu: `Haan! Indore ma ${areas} ma delivery available chhe.`,
      hinglish: `Ji haan! Indore mein delivery available hai — ${areas} aur aas-paas ke areas mein.`
    }
  };
  return table[key]?.[lang] || table[key]?.hinglish || "";
}

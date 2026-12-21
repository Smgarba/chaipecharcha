// Sip — Extensible Hinglish, Indori & Informal English Spelling Normalization Engine
// Layer 1 of Sip's language pipeline:
//   - Preserves originalText untouched
//   - Normalizes repeated letters, missing/extra vowels, joined/separated phrases, phonetic STT errors
//   - Fully extensible via extendHinglishDictionary() so new spellings can be added anytime

export const HINGLISH_SPELLING_MAP = {
  // Part 3A: Common Hinglish words
  fir: "phir",
  fer: "phir",
  fhir: "phir",
  phirr: "phir",
  nahin: "nahi",
  nai: "nahi",
  nhi: "nahi",
  ni: "nahi",
  nae: "nahi",
  han: "haan",
  haa: "haan",
  ha: "haan",
  haanji: "haan",
  hy: "hai",
  hei: "hai",
  hein: "hai",
  hun: "hoon",
  hu: "hoon",
  huu: "hoon",
  kyaa: "kya",
  kia: "kya",
  ky: "kya",
  kese: "kaise",
  kaisey: "kaise",
  kesee: "kaise",
  kaiso: "kaise",
  kyu: "kyun",
  kyon: "kyun",
  muje: "mujhe",
  mujhy: "mujhe",
  mjhe: "mujhe",
  tume: "tumhe",
  tmh: "tumhe",
  ap: "aap",
  aapp: "aap",
  apnaa: "apna",
  apnaaa: "apna",
  btao: "batao",
  bato: "batao",
  btana: "batana",
  batiye: "bataiye",
  acha: "achha",
  accha: "achha",
  achaa: "achha",
  thik: "theek",
  tik: "theek",
  abi: "abhi",
  abhii: "abhi",
  bohot: "bahut",
  bhot: "bahut",
  bhut: "bahut",
  lakin: "lekin",
  lkn: "lekin",
  kyuki: "kyunki",
  yha: "yahan",
  yaha: "yahan",
  wha: "wahan",
  waha: "wahan",
  chahie: "chahiye",
  chye: "chahiye",
  chaiye: "chahiye",
  kr: "kar",
  krna: "karna",
  kardo: "kar do",
  krdo: "kar do",
  hogaya: "ho gaya",
  hogya: "ho gaya",
  samjh: "samajh",
  smjh: "samajh",
  smjha: "samjha",
  samja: "samjha",
  dubara: "dobara",
  dobaara: "dobara",
  abb: "ab",
  phirse: "phir se",
  aj: "aaj",
  kaal: "kal",
  jarur: "zaroor",
  jaroor: "zaroor",
  jrur: "zaroor",
  sayad: "shayad",
  shyd: "shayad",
  shayd: "shayad",
  kaha: "kahan",
  kha: "kahan",
  kb: "kab",
  koun: "kaun",
  kitnaa: "kitna",
  kitnay: "kitne",
  kitny: "kitne",
  kiskiii: "kiski",
  kislie: "kisliye",
  islye: "isliye",
  abhitak: "abhi tak",
  filhal: "filhaal",
  vaise: "waise",
  wese: "waise",
  sachi: "sach",
  achanak: "achaanak",
  achank: "achaanak",
  jldi: "jaldi",
  dhire: "dheere",
  dhirey: "dheere",
  blkul: "bilkul",
  jaruri: "zaroori",
  jruri: "zaroori",
  badiya: "badhiya",
  bdiya: "badhiya",
  sb: "sab",
  kider: "kidhar",
  tk: "tak",
  phucha: "pahuncha",
  pohcha: "pahuncha",
  aya: "aaya",

  // Part 3B: Pronouns & people
  mein: "main",
  mai: "main",
  ham: "hum",
  hm: "hum",
  tuu: "tu",
  tm: "tum",
  vo: "woh",
  wo: "woh",
  yeh: "ye",
  mra: "mera",
  mri: "meri",
  mre: "mere",
  tra: "tera",
  tri: "teri",
  hmara: "hamara",
  apka: "aapka",
  apki: "aapki",

  // Part 3C: Conversation words
  suna: "suno",
  deko: "dekho",
  chlo: "chalo",
  ao: "aao",
  jaao: "jao",
  kro: "karo",
  dia: "diya",
  lia: "liya",
  milla: "mila",
  psnad: "pasand",
  pta: "pata",
  namstey: "namaste",
  helo: "hello",
  hlo: "hello",
  hii: "hi",
  hie: "hi",

  // Part 4: Indori & Malwi variations (preserved as Indori vocabulary tokens!)
  hau: "hao",
  haoo: "hao",
  hou: "hov",
  hovv: "hov",
  kay: "kai",
  naako: "nako",
  babaa: "baba",
  guruu: "guru",
  bhidoo: "bhidu",
  jhakas: "jhakaas",
  bawaal: "bawal",
  kaddak: "kadak",
  bhankass: "bhankas",
  appun: "apun",
  riyaa: "riya",
  ramram: "ram ram",
  halchal: "haal chaal",
  kyahaal: "kya haal",

  // Part 5: Informal / misspelled English words in Hinglish
  menue: "menu",
  menyu: "menu",
  minu: "menu",
  meenu: "menu",
  oder: "order",
  ordar: "order",
  delivary: "delivery",
  delivari: "delivery",
  paymant: "payment",
  paymnt: "payment",
  cansal: "cancel",
  kansal: "cancel",
  traking: "tracking",
  adress: "address",
  locetion: "location",
  hlp: "help",
  suport: "support",
  registar: "register",
  ofer: "offer",
  cupon: "coupon",
  chay: "chai",
  chaye: "chai",
  chaai: "chai",
  tee: "tea",
  histry: "history",
  stetus: "status",
  availble: "available",
  unavailble: "unavailable",
  kart: "cart",
  kard: "cart",

  // Part 6: Chat abbreviations
  okh: "okay",
  okk: "okay",
  kk: "okay",
  pls: "please",
  plz: "please",
  thnx: "thanks",
  thx: "thanks",
  thankyou: "thank you",
  tysm: "thank you so much",
  yr: "yaar",
  frnd: "friend",
  yess: "yes",
  yea: "yes",
  gm: "good morning",
  gn: "good night"
};

// Multi-word / joined-phrase normalizations applied before single-token normalization
const MULTI_WORD_NORMALIZATIONS = [
  [/\bhaa[-\s]*o\b/g, "hao"],
  [/\bek\s+no\b|\b1\s+number\b/g, "ek number"],
  [/\bkr\s+rha\b|\bkar\s+rha\b|\bkr\s+raha\b/g, "kar raha"],
  [/\bkr\s+rhi\b|\bkar\s+rhi\b|\bkr\s+rahi\b/g, "kar rahi"],
  [/\bho\s+gya\b|\bho\s+geya\b/g, "ho gaya"],
  [/\bfer\s+se\b|\bfir\s+se\b/g, "phir se"],
  [/\babi\s+tak\b/g, "abhi tak"],
  [/\bkyun\s+ki\b/g, "kyunki"],
  [/\bkis\s+liye\b/g, "kisliye"],
  [/\bis\s+lie\b/g, "isliye"],
  [/\bpta\s+ni\b|\bpta\s+nhi\b|\bpata\s+ni\b/g, "pata nahi"],
  [/\bkoi\s+bat\s+ni\b|\bkoi\s+bt\s+nhi\b|\bkoi\s+baat\s+ni\b/g, "koi baat nahi"],
  [/\bweb\s+site\b/g, "website"],
  [/\blog[\s-]+in\b/g, "login"],
  [/\bre[-\s]fund\b/g, "refund"],
  [/\bhaal[\s-]+chal\b|\bhaal[\s-]+chaal\b|\bhal[\s-]+chal\b/g, "haal chaal"],
  [/\bchaal\b/g, "chaal"],
  [/\bkya\s+chal\s+ra\b/g, "kya chal raha"],
  [/\bkai\s+chal\s+ra\b/g, "kai chal raha"],
  [/\braam\s+raam\b/g, "ram ram"],
  [/\bbhiya\s+ji\b/g, "bhiya"],
  [/\bkr\s+do\b/g, "kar do"],
  [/\bkr\s+de\b/g, "kar de"],
  [/\bkr\s+dijiye\b/g, "kar dijiye"]
];

// Extensible runtime dictionary hook so new spellings can be added without editing engine code
export function extendHinglishDictionary(extraEntries = {}) {
  if (!extraEntries || typeof extraEntries !== "object") return 0;
  let added = 0;
  for (const [variant, standard] of Object.entries(extraEntries)) {
    const k = String(variant || "").toLowerCase().trim();
    const v = String(standard || "").toLowerCase().trim();
    if (k && v) {
      HINGLISH_SPELLING_MAP[k] = v;
      added++;
    }
  }
  return added;
}

export function getNormalizationStats() {
  return {
    singleTokenEntries: Object.keys(HINGLISH_SPELLING_MAP).length,
    phraseRules: MULTI_WORD_NORMALIZATIONS.length
  };
}

function collapseRepeatedLetters(token) {
  // Collapse 3+ repeated letters ("kitnaaa" -> "kitna", "bilkulll" -> "bilkul", "iskooo" -> "isko")
  // Preserve "hmm" / "hmmm" as "hmm" so ambiguity guard still fires cleanly!
  if (/^hm+$/i.test(token)) return token.length >= 3 ? "hmm" : token;
  if (/^[a-z]+$/i.test(token)) {
    return token.replace(/([a-z])\1{2,}/gi, "$1$1").replace(/(oo|aa|uu|ii|ll|pp|nn)$/i, (m) => m[0]);
  }
  return token;
}

/**
 * Layer 1: Normalize informal Hinglish, Indori, and misspelled English tokens for internal understanding.
 * ALWAYS preserves `originalText` untouched.
 */
export function normalizeHinglishText(rawText) {
  const originalText = String(rawText || "").trim();
  if (!originalText) {
    return {
      originalText: "",
      normalizedText: "",
      tokens: [],
      matchedVariants: []
    };
  }

  // Lowercase and strip punctuation while keeping Devanagari, letters, numbers, spaces, hyphens
  let working = originalText
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, "")
    .replace(/[!?.,;:|/\\()[\]{}"“”।]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const matchedVariants = [];

  // Step 1: Multi-word & joined-phrase normalization
  for (const [re, replacement] of MULTI_WORD_NORMALIZATIONS) {
    if (re.test(working)) {
      re.lastIndex = 0;
      working = working.replace(re, (m) => {
        if (m !== replacement) matchedVariants.push({ from: m, to: replacement });
        return replacement;
      });
      re.lastIndex = 0;
    }
  }

  // Step 2: Single-token normalization with safe context guards
  const rawTokens = working.split(/\s+/).filter(Boolean);
  const outTokens = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const raw = rawTokens[i];
    const prev = i > 0 ? rawTokens[i - 1] : "";
    const next = i < rawTokens.length - 1 ? rawTokens[i + 1] : "";

    // Safe 1-letter context rules (never blindly replace "k" or "h" when meaningless)
    if (raw === "h" && (prev || next)) {
      outTokens.push("hai");
      matchedVariants.push({ from: "h", to: "hai" });
      continue;
    }
    if (raw === "q" && (next === "hai" || next === "ho" || next === "kar" || next === "nahi" || prev)) {
      outTokens.push("kyun");
      matchedVariants.push({ from: "q", to: "kyun" });
      continue;
    }
    if (raw === "k" && !prev && !next) {
      outTokens.push("okay");
      matchedVariants.push({ from: "k", to: "okay" });
      continue;
    }
    // Preserve standalone "hm" as hesitation sound (never convert to pronoun "hum" during confirmation!)
    if (raw === "hm" && !prev && !next) {
      outTokens.push("hm");
      continue;
    }
    // Preserve English pronoun "me" inside clear English frames ("show me", "tell me", "help me")
    if (raw === "me" && /^(show|tell|give|help|let|ask|send|bring|call|for|with|to|from)$/.test(prev)) {
      outTokens.push("me");
      continue;
    }

    const collapsed = collapseRepeatedLetters(raw);
    const mapped = HINGLISH_SPELLING_MAP[raw] || HINGLISH_SPELLING_MAP[collapsed];

    if (mapped) {
      if (mapped !== raw) matchedVariants.push({ from: raw, to: mapped });
      outTokens.push(...mapped.split(" "));
    } else if (collapsed !== raw) {
      matchedVariants.push({ from: raw, to: collapsed });
      outTokens.push(collapsed);
    } else {
      outTokens.push(raw);
    }
  }

  return {
    originalText,
    normalizedText: outTokens.join(" ").replace(/\s+/g, " ").trim(),
    tokens: outTokens,
    matchedVariants
  };
}

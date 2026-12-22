// Comprehensive Indian & global festival calendar + greetings + Q&A facts for Sip
// Strictly supports "en" and "hinglish" (no "hi" language code).

const DAY_MS = 24 * 60 * 60 * 1000;

export const FESTIVAL_CALENDAR = [
  {
    key: "christmas",
    name: "Christmas",
    aliases: ["christmas", "xmas", "crismas", "chismas", "kristmas", "bada din", "santa"],
    dates: ["2025-12-25", "2026-12-25", "2027-12-25"],
    windowBeforeDays: 4,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Merry Christmas, ${firstName}! Wishing you warm chai, joy, and festive cheer.`
        : "Merry Christmas! Wishing you warm chai, joy, and festive cheer.",
    wishHinglish: (firstName) =>
      firstName
        ? `Merry Christmas ${firstName}! Aapko aur aapke family ko garma-garam chai aur khushiyon bhari Christmas.`
        : "Merry Christmas! Aapko aur aapke family ko garma-garam chai aur khushiyon bhari Christmas.",
    factEn:
      "Christmas is celebrated every year on 25 December to mark the birth of Jesus Christ, with lights, gifts, carols, and warm festive treats.",
    factHinglish:
      "Christmas har saal 25 December ko manaya jata hai! Is din log Christmas tree sajate hain, gifts dete hain aur family ke saath warm festive vibes celebrate karte hain."
  },
  {
    key: "newyear",
    name: "New Year",
    aliases: ["new year", "happy new year", "naya saal", "nav varsh", "newyear", "2027", "new year 2027"],
    dates: ["2026-01-01", "2027-01-01", "2028-01-01"],
    windowBeforeDays: 3,
    windowAfterDays: 2,
    wishEn: (firstName) => {
      const year = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
      return firstName
        ? `Happy New Year ${year}, ${firstName}! May this year bring you great health, success, and endless good sips.`
        : `Happy New Year ${year}! May this year bring you great health, success, and endless good sips.`;
    },
    wishHinglish: (firstName) => {
      const year = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
      return firstName
        ? `Happy New Year ${year} ${firstName}! Naya saal aapke liye khushiyan, success aur garma-garam chai leke aaye.`
        : `Happy New Year ${year}! Naya saal aapke liye khushiyan, success aur garma-garam chai leke aaye.`;
    },
    factEn:
      "New Year's Day falls on 1 January in the Gregorian calendar, celebrated worldwide with countdowns, fireworks, and fresh resolutions.",
    factHinglish:
      "New Year 1 January ko manaya jata hai! Duniya bhar mein countdown, fireworks aur naye goals ke saath welcome karte hain."
  },
  {
    key: "lohri",
    name: "Lohri",
    aliases: ["lohri", "lohdi", "lori"],
    dates: ["2026-01-13", "2027-01-13", "2028-01-13"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Lohri, ${firstName}! Wishing you warmth, popcorn, revri, and bright new beginnings.`
        : "Happy Lohri! Wishing you warmth, popcorn, revri, and bright new beginnings.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Lohri ${firstName}! Bonfire ki warmth, revri-gajak aur khushiyon bhari raat ho.`
        : "Happy Lohri! Bonfire ki warmth, revri-gajak aur khushiyon bhari raat ho.",
    factEn:
      "Lohri is celebrated on 13 January to mark the winter harvest and the passing of the winter solstice, around bonfires with folk songs, sesame sweets, and peanuts.",
    factHinglish:
      "Lohri har saal 13 January ko winter harvest aur lamba din shuru hone ki khushi mein bonfire, folk songs, til-gajak aur moongfali ke saath manai jati hai."
  },
  {
    key: "makar_sankranti",
    name: "Makar Sankranti",
    aliases: ["makar sankranti", "sankranti", "sankrant", "uttarayan", "pongal", "kite festival", "patang"],
    dates: ["2026-01-14", "2027-01-14", "2028-01-14"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Makar Sankranti, ${firstName}! Wishing you soaring spirits, sweet til-gud, and sunny days ahead.`
        : "Happy Makar Sankranti! Wishing you soaring spirits, sweet til-gud, and sunny days ahead.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Makar Sankranti ${firstName}! Til-gud khao, meetha bolo aur aasman mein patang ki tarah uncha udo.`
        : "Happy Makar Sankranti! Til-gud khao, meetha bolo aur aasman mein patang ki tarah uncha udo.",
    factEn:
      "Makar Sankranti falls on 14 January when the sun enters Capricorn (Makara). In India it is celebrated with kite flying, til-gud sweets, Pongal, and holy dips.",
    factHinglish:
      "Makar Sankranti 14 January ko hoti hai jab surya Makar rashi mein pravesh karta hai. Log patang udaate hain, til-gud baantte hain aur harvest celebrate karte hain."
  },
  {
    key: "republic_day",
    name: "Republic Day",
    aliases: ["republic day", "gantantra diwas", "26 january", "26 jan"],
    dates: ["2026-01-26", "2027-01-26", "2028-01-26"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Republic Day, ${firstName}! Proud to celebrate the spirit of India with you.`
        : "Happy Republic Day! Proud to celebrate the spirit of India.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Republic Day ${firstName}! Jai Hind! Aapko Gantantra Diwas ki hardik shubhkamnayein.`
        : "Happy Republic Day! Jai Hind! Aapko Gantantra Diwas ki hardik shubhkamnayein.",
    factEn:
      "Republic Day is celebrated on 26 January to honor the day India's Constitution came into effect in 1950.",
    factHinglish:
      "Republic Day 26 January ko manaya jata hai kyunki 1950 mein isi din Bharat ka Constitution lagu hua tha."
  },
  {
    key: "maha_shivratri",
    name: "Maha Shivratri",
    aliases: ["maha shivratri", "shivratri", "mahashivratri", "bholenath"],
    dates: ["2026-02-15", "2027-03-06"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Maha Shivratri, ${firstName}! Wishing you peace, strength, and blessings.`
        : "Happy Maha Shivratri! Wishing you peace, strength, and blessings.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Maha Shivratri ${firstName}! Har Har Mahadev, aapke jeevan mein shanti aur positive energy bani rahe.`
        : "Happy Maha Shivratri! Har Har Mahadev, aapke jeevan mein shanti aur positive energy bani rahe.",
    factEn:
      "Maha Shivratri is the great night dedicated to Lord Shiva, observed with fasting, night-long prayers, and temple visits.",
    factHinglish:
      "Maha Shivratri Bhagwan Shiv ki maharatri hai, jise log vrat, puja aur bhajan ke saath manate hain."
  },
  {
    key: "holi",
    name: "Holi",
    aliases: ["holi", "dhulandi", "gulal", "rangpanchami", "rang panchami"],
    dates: ["2026-03-04", "2027-03-22"],
    windowBeforeDays: 2,
    windowAfterDays: 1,
    wishEn: (firstName) =>
      firstName
        ? `Happy Holi, ${firstName}! May your life be filled with bright colors, laughter, and sweet moments.`
        : "Happy Holi! May your life be filled with bright colors, laughter, and sweet moments.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Holi ${firstName}! Bura na mano Holi hai — rangon aur khushiyon bhari tyohar ho.`
        : "Happy Holi! Bura na mano Holi hai — rangon aur khushiyon bhari tyohar ho.",
    factEn:
      "Holi is the vibrant festival of colors celebrating spring, love, and the triumph of good over evil. Indore also famously celebrates Rangpanchami with massive Gair processions!",
    factHinglish:
      "Holi rangon aur spring ka tyohar hai jo achchai ki burai par jeet manata hai. Aur apne Indore ki Rangpanchami ki Gair toh poori duniya mein famous hai!"
  },
  {
    key: "eid",
    name: "Eid-ul-Fitr",
    aliases: ["eid", "eid mubarak", "id ul fitr", "ramzan eid", "ramadan"],
    dates: ["2026-03-20", "2027-03-10"],
    windowBeforeDays: 2,
    windowAfterDays: 1,
    wishEn: (firstName) =>
      firstName
        ? `Eid Mubarak, ${firstName}! Wishing you peace, blessings, and sweet celebrations.`
        : "Eid Mubarak! Wishing you peace, blessings, and sweet celebrations.",
    wishHinglish: (firstName) =>
      firstName
        ? `Eid Mubarak ${firstName}! Aapko aur aapke family ko khushiyan, sehat aur barkat mile.`
        : "Eid Mubarak! Aapko aur aapke family ko khushiyan, sehat aur barkat mile.",
    factEn:
      "Eid-ul-Fitr marks the joyous end of Ramadan, celebrated with morning prayers, feasts, charity, and sharing sweets like sheer khurma.",
    factHinglish:
      "Eid-ul-Fitr Ramadan ke mahine ke baad khushi aur shukrane ka tyohar hai, jisme log gale milte hain aur sheer khurma baantte hain."
  },
  {
    key: "independence_day",
    name: "Independence Day",
    aliases: ["independence day", "swatantrata diwas", "15 august", "15 aug"],
    dates: ["2026-08-15", "2027-08-15"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Independence Day, ${firstName}! Celebrating freedom, unity, and progress.`
        : "Happy Independence Day! Celebrating freedom, unity, and progress.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Independence Day ${firstName}! Jai Hind, aapko Swatantrata Diwas ki shubhkamnayein.`
        : "Happy Independence Day! Jai Hind, aapko Swatantrata Diwas ki shubhkamnayein.",
    factEn:
      "India celebrates Independence Day on 15 August each year to commemorate gaining freedom in 1947.",
    factHinglish:
      "Bharat har saal 15 August ko Independence Day manata hai — 1947 mein isi din humein azaadi mili thi."
  },
  {
    key: "raksha_bandhan",
    name: "Raksha Bandhan",
    aliases: ["raksha bandhan", "rakhi", "rakshabandhan"],
    dates: ["2026-08-28", "2027-08-17"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Raksha Bandhan, ${firstName}! Celebrating the beautiful bond of love and protection.`
        : "Happy Raksha Bandhan! Celebrating the beautiful bond of love and protection.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Raksha Bandhan ${firstName}! Bhai-behen ke pyaar aur vishwas ka yeh tyohar hamesha khushiyan laaye.`
        : "Happy Raksha Bandhan! Bhai-behen ke pyaar aur vishwas ka yeh tyohar hamesha khushiyan laaye.",
    factEn:
      "Raksha Bandhan celebrates the lifelong bond between siblings, where sisters tie a sacred rakhi thread symbolizing love and protection.",
    factHinglish:
      "Raksha Bandhan bhai-behen ke rishte ka tyohar hai jisme behen rakhi bandhkar pyaar aur raksha ka vaada share karti hai."
  },
  {
    key: "janmashtami",
    name: "Janmashtami",
    aliases: ["janmashtami", "krishna janmashtami", "gokulashtami", "kanha"],
    dates: ["2026-09-04", "2027-08-25"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Janmashtami, ${firstName}! May Lord Krishna bless you with happiness and wisdom.`
        : "Happy Janmashtami! May Lord Krishna bless you with happiness and wisdom.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Janmashtami ${firstName}! Jai Shri Krishna — aapka ghar khushiyon aur mithaas se bhara rahe.`
        : "Happy Janmashtami! Jai Shri Krishna — aapka ghar khushiyon aur mithaas se bhara rahe.",
    factEn:
      "Janmashtami celebrates the birth of Lord Krishna with midnight prayers, bhajans, and lively Dahi Handi celebrations.",
    factHinglish:
      "Janmashtami Bhagwan Shri Krishna ke janm ki khushi mein raat 12 baje puja, bhajan aur Dahi Handi ke saath manai jati hai."
  },
  {
    key: "ganesh_chaturthi",
    name: "Ganesh Chaturthi",
    aliases: ["ganesh chaturthi", "ganpati", "vinayak chaturthi", "bappa"],
    dates: ["2026-09-14", "2027-09-04"],
    windowBeforeDays: 2,
    windowAfterDays: 1,
    wishEn: (firstName) =>
      firstName
        ? `Happy Ganesh Chaturthi, ${firstName}! Wishing you wisdom, prosperity, and new beginnings.`
        : "Happy Ganesh Chaturthi! Wishing you wisdom, prosperity, and new beginnings.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Ganesh Chaturthi ${firstName}! Ganpati Bappa Morya — sab kaam aasaan aur shubh hon.`
        : "Happy Ganesh Chaturthi! Ganpati Bappa Morya — sab kaam aasaan aur shubh hon.",
    factEn:
      "Ganesh Chaturthi honors Lord Ganesha, the remover of obstacles, celebrated for 10 days with modaks, music, and community pandals.",
    factHinglish:
      "Ganesh Chaturthi Vighnaharta Bappa ka tyohar hai jo 10 din tak modak, aarti aur dhoom-dham se manaya jata hai."
  },
  {
    key: "dussehra",
    name: "Dussehra",
    aliases: ["dussehra", "vijayadashami", "dasara", "ravan dahan"],
    dates: ["2026-10-20", "2027-10-09"],
    windowBeforeDays: 2,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Dussehra, ${firstName}! Wishing you victory of goodness, positivity, and success.`
        : "Happy Dussehra! Wishing you victory of goodness, positivity, and success.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Dussehra ${firstName}! Achchai ki jeet hamesha bani rahe — happy Vijayadashami.`
        : "Happy Dussehra! Achchai ki jeet hamesha bani rahe — happy Vijayadashami.",
    factEn:
      "Dussehra (Vijayadashami) marks the victory of Lord Rama over Ravana and symbolizes good triumphing over evil.",
    factHinglish:
      "Dussehra achchai ki burai par jeet ka tyohar hai — Bhagwan Ram ki Ravan par vijay ki yaad mein manaya jata hai."
  },
  {
    key: "diwali",
    name: "Diwali",
    aliases: ["diwali", "deepavali", "deepawali", "dhanteras", "diya"],
    dates: ["2026-11-08", "2027-10-29"],
    windowBeforeDays: 3,
    windowAfterDays: 1,
    wishEn: (firstName) =>
      firstName
        ? `Happy Diwali, ${firstName}! May your life shine bright with lights, laughter, and prosperity.`
        : "Happy Diwali! May your life shine bright with lights, laughter, and prosperity.",
    wishHinglish: (firstName) =>
      firstName
        ? `Shubh Deepavali ${firstName}! Aapka ghar diyon ki roshni, khushiyon aur mithaas se chamke.`
        : "Shubh Deepavali! Aapka ghar diyon ki roshni, khushiyon aur mithaas se chamke.",
    factEn:
      "Diwali, the festival of lights, celebrates Lord Rama's return to Ayodhya with diyas, rangoli, sweets, and spending time with loved ones.",
    factHinglish:
      "Diwali roshni ka sabse bada tyohar hai jo Bhagwan Ram ke Ayodhya lautne ki khushi mein diyon, rangoli aur mithaaiyon ke saath manaya jata hai."
  },
  {
    key: "bhai_dooj",
    name: "Bhai Dooj",
    aliases: ["bhai dooj", "bhaidooj", "bhaiya dooj"],
    dates: ["2026-11-10", "2027-10-31"],
    windowBeforeDays: 1,
    windowAfterDays: 0,
    wishEn: (firstName) =>
      firstName
        ? `Happy Bhai Dooj, ${firstName}! Wishing joy and warmth to you and your siblings.`
        : "Happy Bhai Dooj! Wishing joy and warmth to you and your siblings.",
    wishHinglish: (firstName) =>
      firstName
        ? `Happy Bhai Dooj ${firstName}! Bhai-behen ka pyaar aur khushiyan hamesha bani rahein.`
        : "Happy Bhai Dooj! Bhai-behen ka pyaar aur khushiyan hamesha bani rahein.",
    factEn:
      "Bhai Dooj falls two days after Diwali and celebrates the affectionate bond between brothers and sisters.",
    factHinglish:
      "Bhai Dooj Diwali ke 2 din baad manaya jata hai aur bhai-behen ke pyaare rishte ko celebrate karta hai."
  }
];

function startOfUtcDay(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseIsoDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function formatReadableDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
}

export function extractFirstName(user) {
  const raw = String(user?.fullName || user?.name || "").trim();
  if (!raw) return "";
  return raw.split(/\s+/)[0].replace(/[^a-zA-Z0-9\u0900-\u097F]/g, "").slice(0, 24);
}

/**
 * Find the active or near-upcoming festival wish for today's date.
 * Returns { key, name, daysUntil, isToday, dateIso, wish } or null.
 */
export function getActiveFestivalWish(now = new Date(), user = null, lang = "en") {
  const todayMs = startOfUtcDay(now);
  const firstName = extractFirstName(user);
  let best = null;

  for (const fest of FESTIVAL_CALENDAR) {
    for (const dateIso of fest.dates) {
      const targetMs = parseIsoDate(dateIso);
      const diffDays = Math.round((targetMs - todayMs) / DAY_MS);
      const before = fest.windowBeforeDays ?? 3;
      const after = fest.windowAfterDays ?? 0;
      if (diffDays <= before && diffDays >= -after) {
        const absDiff = Math.abs(diffDays);
        if (!best || absDiff < best.absDiff || (absDiff === best.absDiff && diffDays >= 0)) {
          const isToday = diffDays === 0;
          const baseWish = lang === "hinglish" ? fest.wishHinglish(firstName) : fest.wishEn(firstName);
          const wish = isToday
            ? baseWish
            : diffDays > 0
              ? lang === "hinglish"
                ? `${fest.name} aa raha hai (${formatReadableDate(dateIso)})! Advance mein ${baseWish}`
                : `${fest.name} is coming up on ${formatReadableDate(dateIso)}! In advance, ${baseWish}`
              : baseWish;
          best = {
            key: fest.key,
            name: fest.name,
            daysUntil: diffDays,
            isToday,
            dateIso,
            wish,
            absDiff
          };
        }
      }
    }
  }

  return best;
}

/**
 * Get the next upcoming festival from `now`.
 */
export function getNextUpcomingFestival(now = new Date()) {
  const todayMs = startOfUtcDay(now);
  let best = null;
  for (const fest of FESTIVAL_CALENDAR) {
    for (const dateIso of fest.dates) {
      const diffDays = Math.round((parseIsoDate(dateIso) - todayMs) / DAY_MS);
      if (diffDays >= 0 && (!best || diffDays < best.daysUntil)) {
        best = {
          fest,
          dateIso,
          readableDate: formatReadableDate(dateIso),
          daysUntil: diffDays
        };
      }
    }
  }
  return best;
}

function getNextOccurrence(fest, now = new Date()) {
  const todayMs = startOfUtcDay(now);
  let best = null;
  for (const dateIso of fest.dates) {
    const diffDays = Math.round((parseIsoDate(dateIso) - todayMs) / DAY_MS);
    if (diffDays >= 0 && (!best || diffDays < best.daysUntil)) {
      best = { dateIso, readableDate: formatReadableDate(dateIso), daysUntil: diffDays };
    }
  }
  if (!best && fest.dates.length > 0) {
    const lastIso = fest.dates[fest.dates.length - 1];
    best = { dateIso: lastIso, readableDate: formatReadableDate(lastIso), daysUntil: null };
  }
  return best;
}

/**
 * Answer user questions about festivals, dates, facts, or next upcoming festival.
 * Returns { reply, festivalKey } or null if the message isn't festival-related.
 */
export function answerFestivalQuery(rawText, { lang = "hinglish", user = null, now = new Date() } = {}) {
  const text = String(rawText || "").toLowerCase().trim();
  if (!text) return null;
  const firstName = extractFirstName(user);

  // Check asking about "next festival" / "agla tyohar"
  const asksNextFestival =
    /(?:next|upcoming|agla|aanewala|aane\s+wala|kaun\s*sa|konsa)\s+(?:festival|tyohar|tyohaar|holiday|celebration)/i.test(text) ||
    /(?:festival|tyohar|tyohaar)\s+(?:kab|when|date|next|upcoming)/i.test(text);

  if (asksNextFestival) {
    const next = getNextUpcomingFestival(now);
    if (!next) return null;
    const whenEn = next.daysUntil === 0 ? "today" : next.daysUntil === 1 ? "tomorrow" : `in ${next.daysUntil} days`;
    const whenHi = next.daysUntil === 0 ? "aaj" : next.daysUntil === 1 ? "kal" : `${next.daysUntil} din baad`;
    return {
      festivalKey: next.fest.key,
      reply:
        lang === "en"
          ? `The next upcoming festival is ${next.fest.name} on ${next.readableDate} (${whenEn}). ${next.fest.factEn}`
          : `Agla festival ${next.fest.name} hai — ${next.readableDate} (${whenHi})! ${next.fest.factHinglish}`
    };
  }

  // Match a specific festival name/alias
  for (const fest of FESTIVAL_CALENDAR) {
    const matched = fest.aliases.some((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i").test(text);
    });
    if (!matched) continue;

    const asksFact = /(?:what|why|about|tell|fact|story|kyu|kyon|kya|batao|meaning|history|significance|kaise)/i.test(text);
    const asksDate = /(?:when|date|kab|kitne\s+din|how\s+many\s+days|konsi\s+date|kaunsi\s+date)/i.test(text);
    const asksWish = /(?:happy|merry|mubarak|shubh|wish|wishes)/i.test(text);

    // Avoid hijacking menu commands like "christmas special combo order karo"
    const looksLikeMenuOrder = /(?:order|cart|add|buy|price|rate|menu|combo|chai|snack|cake|poha|maggi|show|dikhao)/i.test(text);
    if (looksLikeMenuOrder && !asksDate && !asksFact && !asksWish) {
      return null;
    }

    const occ = getNextOccurrence(fest, now);
    const baseWish = lang === "hinglish" ? fest.wishHinglish(firstName) : fest.wishEn(firstName);

    if (asksWish && !asksDate && !asksFact) {
      return { festivalKey: fest.key, reply: baseWish };
    }
    if (asksDate && !asksFact) {
      const whenEn =
        occ?.daysUntil === 0
          ? "That's today!"
          : occ?.daysUntil === 1
            ? "That's tomorrow!"
            : occ?.daysUntil != null
              ? `That's in ${occ.daysUntil} days.`
              : "";
      const whenHi =
        occ?.daysUntil === 0
          ? "Aaj hi hai!"
          : occ?.daysUntil === 1
            ? "Kal hi hai!"
            : occ?.daysUntil != null
              ? `${occ.daysUntil} din baad hai.`
              : "";
      return {
        festivalKey: fest.key,
        reply:
          lang === "en"
            ? `${fest.name} is on ${occ?.readableDate}. ${whenEn} ${baseWish}`.trim()
            : `${fest.name} ${occ?.readableDate} ko hai. ${whenHi} ${baseWish}`.trim()
      };
    }

    // Default: concise fact + date
    return {
      festivalKey: fest.key,
      reply:
        lang === "en"
          ? `${fest.factEn}${occ?.readableDate ? ` Next date: ${occ.readableDate}.` : ""}`
          : `${fest.factHinglish}${occ?.readableDate ? ` Agli date: ${occ.readableDate}.` : ""}`
    };
  }

  return null;
}

/**
 * Professional login-required message when an unauthenticated user interacts with Sip.
 */
export function getLoginRequiredReply(lang = "en") {
  if (lang === "hinglish") {
    return "Namaste! Behtar aur personalized help dene ke liye, kripya pehle apne Chuskify account mein login kariye. Login karne ke baad main aapke orders, cart, offers aur voice commands mein poori madad kar paungi.";
  }
  return "Welcome to Chuskify! To assist you effectively with your orders, cart, and personalized recommendations, please sign in to your account first. Once you're logged in, I'll be happy to help you right away.";
}

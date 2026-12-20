// Sip — Complete 170-Q&A Intent Knowledge Base (with alternate Hindi/Hinglish/English phrasings)
// Live facts (menu, prices, stock, kitchen status, slots, offers) ALWAYS come from live backend state.

export const UNCONFIRMED_INFO_REPLY =
  "Mujhe is information ka confirmed answer abhi available nahi hai. Aap hamari website par details check kar sakte hain.";

export const AUTO_REPLIES = {
  notUnderstood: "Mujhe samajh nahi aaya.",
  offline: "Internet connection check karein. Filhaal main live information access nahi kar pa raha hoon.",
  backendUnavailable: "Sorry! Abhi system se information nahi mil pa rahi hai. Thodi der baad try karein.",
  productNotFound: "Sorry! Ye product abhi hamare menu mein nahi mila.",
  stillThere: "Kya aap abhi bhi mere saath hain?",
  userNo: "Koi baat nahi! Jab bhi zaroorat ho, mujhe bula lena."
};

export function matchWakeCheckPhrase(norm) {
  if (/\b(stop|band|ruk|ruko|close)\b/.test(norm)) return null;
  if (/\b(are you there|sun rahe ho|yahin ho|awake|online ho|kya tum ho)\b/.test(norm)) {
    return {
      intent: "wake_check",
      reply: "Yes! Main yahin hoon. Bataiye, Chai Pe Charcha mein aapki kya help kar sakta hoon?",
      stateAfter: "listening",
      listenNext: true
    };
  }
  if (/^(listen|suno|sun|hey listen|please listen)$/.test(norm)) {
    return {
      intent: "wake_listen",
      reply: "Ji, main sun raha hoon.",
      stateAfter: "listening",
      listenNext: true
    };
  }
  return null;
}

// Category 10 (141–146): Strict Off-Topic Restrictions
export function matchOffTopicRefusal(norm) {
  if (/\b(weather|mausam|barish|rain|raining|temperature|forecast|humidity|garmi|sardi|thandi hawa)\b/.test(norm) || /(मौसम|बारिश|तापमान)/.test(norm)) {
    return {
      intent: "off_topic_weather",
      reply: "Sorry! Main weather information provide nahi karta. Main Chai Pe Charcha se related help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(latest news|news|samachar|khabar|headlines|breaking news|aaj ki khabar|today news|aaj ki news)\b/.test(norm) || /(समाचार|खबर|न्यूज़)/.test(norm)) {
    return {
      intent: "off_topic_news",
      reply: "Main news updates provide nahi karta. Aap hamare menu ya services ke baare mein pooch sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(cricket|cricket score|live score|ipl|match score|football|world cup|sports|virat|kohli|rohit|dhoni|score kya)\b/.test(norm) || /(क्रिकेट|स्कोर|मैच)/.test(norm)) {
    return {
      intent: "off_topic_sports",
      reply: "Main sports updates handle nahi karta. Chaliye, chai ki baat karte hain!",
      stateAfter: "speaking"
    };
  }
  if (/\b(politics|political|rajneeti|election|chunav|modi|rahul gandhi|bjp|congress|prime minister|parliament|neta|sarkar|vote)\b/.test(norm) || /(राजनीति|चुनाव|सरकार)/.test(norm)) {
    return {
      intent: "off_topic_politics",
      reply: "Main political discussions handle nahi karta. Main Chai Pe Charcha se related questions mein help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(stock market|stock price|share market|sensex|nifty|bitcoin|crypto|cryptocurrency|mutual fund|trading|investment|finance|gold rate|gold price|silver price)\b/.test(norm) || /(शेयर मार्केट|स्टॉक|क्रिप्टो)/.test(norm)) {
    return {
      intent: "off_topic_finance",
      reply: "Sorry! Main financial information provide nahi karta.",
      stateAfter: "speaking"
    };
  }
  if (/\b(google kya hai|what is google|capital of|who is the president|who invented|national anthem|math problem|solve|calculate|horoscope|rashifal|astrology|movie review|box office|gk question|general knowledge)\b/.test(norm)) {
    return {
      intent: "off_topic_gk",
      reply: "Main general knowledge questions handle nahi karta. Lekin Chai Pe Charcha ki website aur services ke baare mein help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  return null;
}

// Category 11 (151–170): Live Kitchen Status (OPEN / CLOSED / PAUSED) & Scheduled Orders
export function matchKitchenAndSchedule(norm, storeSettings = {}) {
  const isOpen = storeSettings?.isKitchenOpen !== false;
  const isPaused = Boolean(storeSettings?.isPaused);
  const pauseReason = String(storeSettings?.pauseReason || "").trim();
  const openTime = storeSettings?.openTime || "";
  const closeTime = storeSettings?.closeTime || "";
  const slots = Array.isArray(storeSettings?.slots) ? storeSettings.slots : [];
  const schedulingEnabled = slots.length > 0;

  // Match requested hour like "subah 6 baje", "6 am", "11 pm", "2 baje"
  const wantsSpecificSlot = /\b(\d{1,2})\s*(?:baje|am|pm)\b/.test(norm) && /\b(chai|order|slot|delivery|schedule|mil sakti|milegi|chahiye)\b/.test(norm);
  if (wantsSpecificSlot) {
    const m = norm.match(/\b(\d{1,2})\s*(baje|am|pm)\b/);
    const hr = m ? Number(m[1]) : null;
    const period = m ? m[2] : "";
    const isMorning = /subah|morning|am/.test(norm) || period === "am";
    const h24 = hr !== null ? (isMorning ? (hr === 12 ? 0 : hr) : hr < 12 && /raat|shaam|evening|night|pm/.test(norm) ? hr + 12 : hr) : null;
    const matchedSlot = h24 !== null
      ? slots.find((s) => {
          const sm = String(s).match(/(\d{1,2}):\d{2}/);
          return sm && Number(sm[1]) === h24;
        })
      : null;

    if (matchedSlot) {
      return {
        intent: "schedule_slot_available",
        action: { type: "open_menu", category: "All" },
        reply: `Good news! ${matchedSlot} ka delivery slot available hai. Kya aap isi time ke liye order schedule karna chahenge?`,
        stateAfter: "speaking"
      };
    }
    const availText = slots.length > 0
      ? `Abhi available slots hain: ${slots.slice(0, 3).join(", ")}.`
      : "Abhi is time ka delivery slot available nahi hai.";
    return {
      intent: "schedule_slot_check",
      reply: `Main is time ka delivery slot check kar raha hoon. ${availText}`,
      stateAfter: "speaking"
    };
  }

  // 169: Cancel scheduled order
  if (/\b(scheduled order cancel|cancel scheduled|schedule cancel)\b/.test(norm)) {
    return {
      intent: "schedule_cancel",
      action: { type: "open_order_sidebar" },
      reply: "Main cancellation eligibility check karta hoon. Order status panel khol diya hai — confirmation ke baad hi cancellation request submit hogi.",
      stateAfter: "speaking"
    };
  }
  // 168 / 170: Scheduled order status / delivery time
  if (/\b(scheduled order confirm|scheduled order kab|schedule order status|mera scheduled order)\b/.test(norm)) {
    return {
      intent: "schedule_status",
      action: { type: "open_order_sidebar" },
      reply: "Main aapka latest order status aur scheduled delivery slot check karne ke liye Orders panel khol raha hoon.",
      stateAfter: "speaking"
    };
  }
  // 158 / 159 / 164 / 165: Can I schedule / Schedule an order
  if (/\b(order schedule|schedule order|schedule kar|advance order|baad mein delivery|closed hone par bhi order|paused kitchen mein order|resume hone par)\b/.test(norm)) {
    if (!schedulingEnabled) {
      return {
        intent: "schedule_disabled",
        reply: "Abhi scheduled delivery slots configured nahi hain. Aap website ke checkout par live slots check kar sakte hain.",
        stateAfter: "speaking"
      };
    }
    return {
      intent: "schedule_options",
      action: { type: "open_menu", category: "All" },
      reply: `Bilkul! Available scheduled delivery slots hain: ${slots.slice(0, 4).join(", ")}. Aap kis time delivery chahenge?`,
      stateAfter: "speaking"
    };
  }

  // 162: Why is kitchen paused?
  if (/\b(pause kyun|paused kyun|kitchen pause kyun|band kyun hai|kyun band|reason kya)\b/.test(norm) && /\b(kitchen|pause|paused|band|close|closed)\b/.test(norm)) {
    if (isPaused) {
      return {
        intent: "kitchen_pause_reason",
        reply: pauseReason
          ? `Kitchen temporarily operations pause par hai. Reason: ${pauseReason}.`
          : "Kitchen temporarily operations pause par hai. Thodi der baad dobara check karein.",
        stateAfter: "speaking"
      };
    }
    if (!isOpen) {
      return {
        intent: "kitchen_closed",
        reply: `Ji, hamari kitchen abhi closed hai.${openTime ? ` Next opening time ${openTime} hai.` : ""} ${schedulingEnabled ? "Aap apna order next available slot ke liye schedule kar sakte hain." : ""}`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "kitchen_open",
      reply: "Hamari kitchen abhi open hai aur orders accept kar rahi hai!",
      stateAfter: "speaking"
    };
  }

  // 153 / 154: Closing time
  if (/\b(kitchen kab tak open|kitchen kab close|kab close hogi|kab band hogi|closing time)\b/.test(norm)) {
    if (!closeTime) return { intent: "kitchen_closing_time", reply: UNCONFIRMED_INFO_REPLY, stateAfter: "speaking" };
    return {
      intent: "kitchen_closing_time",
      reply: `Hamari kitchen ka expected closing time ${closeTime} hai.${isOpen && !isPaused ? " Aap chahein toh abhi order place kar sakte hain." : ""}`,
      stateAfter: "speaking"
    };
  }

  // 157 / 163: When will kitchen open / resume?
  if (/\b(kitchen kab open hogi|kab start hogi|resume time|dobara kab khulegi|kab khulega|next opening)\b/.test(norm)) {
    if (!openTime) return { intent: "kitchen_open_time", reply: UNCONFIRMED_INFO_REPLY, stateAfter: "speaking" };
    if (isPaused) {
      return {
        intent: "kitchen_resume_time",
        reply: `Kitchen temporarily paused hai.${pauseReason ? ` ${pauseReason}.` : ""} Regular opening time ${openTime} hai.`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "kitchen_open_time",
      reply: `Hamari kitchen ${openTime} par open hoti hai.`,
      stateAfter: "speaking"
    };
  }

  // 151 / 152 / 156 / 161: Live Kitchen Status (alternate phrases: "kitchen band hai kya", "abhi chai milegi", "abhi chai mil jayegi", "order le rahe ho", "abhi order kar sakte hain")
  if (/\b(kitchen open|kitchen closed|kitchen band|kitchen status|kitchen chalu|kitchen paused|abhi order kar sakte|order le rahe ho|abhi chai milegi|abhi chai mil jayegi|chai mil jayegi|abhi order mil jayega|open hai kya|band hai kya|live status)\b/.test(norm)) {
    if (isPaused) {
      return {
        intent: "kitchen_paused",
        reply: `Filhaal hamari kitchen temporarily paused hai. Isliye abhi new orders accept nahi ho rahe hain.${pauseReason ? ` (${pauseReason})` : ""}${schedulingEnabled ? " Chahein toh aap next slot ke liye schedule kar sakte hain." : ""}`,
        stateAfter: "speaking"
      };
    }
    if (!isOpen) {
      return {
        intent: "kitchen_closed",
        reply: `Ji, hamari kitchen abhi closed hai.${openTime ? ` Next opening time ${openTime} hai.` : ""}${schedulingEnabled ? " Lekin aap apna order next available delivery slot ke liye schedule kar sakte hain." : ""}`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "kitchen_open",
      action: { type: "open_menu", category: "All" },
      reply: `Ji haan! Hamari kitchen abhi open hai aur orders accept kar rahi hai.${closeTime ? ` Closing time ${closeTime} hai.` : ""} Kya aap kuch order karna chahenge?`,
      stateAfter: "speaking"
    };
  }

  return null;
}

// Category 8 (111–125): Influencer Partnership Program (IPP)
export function matchIppKnowledge(norm) {
  if (/\b(option b|option two|option 2|second option)\b/.test(norm)) {
    return {
      intent: "ipp_option_b",
      reply: "Option B mein own referral orders par 1% aur eligible orders from other sources ya business channels par 1% commission milta hai. Dono alag order categories par apply hote hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(option a|option one|option 1|first option)\b/.test(norm)) {
    return {
      intent: "ipp_option_a",
      reply: "Option A mein eligible own referral orders par 5% commission milta hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(150 orders|first 150|pehle 150)\b/.test(norm)) {
    return {
      intent: "ipp_tier_1",
      reply: "First 150 successful delivered referral orders par 2% commission hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(151|151 se 300|151 to 300)\b/.test(norm)) {
    return {
      intent: "ipp_tier_2",
      reply: "151 se 300 successful delivered referral orders par 3% commission hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(300 orders complete nahi|target nahi|miss ho gaya|fail ho gaya|nahi hue toh)\b/.test(norm)) {
    return {
      intent: "ipp_miss_target",
      reply: "Agar 90 days mein 300 successful delivered referral orders achieve nahi hote, toh official terms ke according 5% referral commission model continue karne ya agreement terminate karne ka option ho sakta hai. Brand-wide Option A/B unlock nahi hota.",
      stateAfter: "speaking"
    };
  }
  if (/\b(300 orders|300 order|300 successful|ipp target|target kya|qualifying target|target rule)\b/.test(norm) && !/\b(90 days|90 din)\b/.test(norm)) {
    return {
      intent: "ipp_300_orders",
      reply: "First 90 days mein 300 successful delivered referral orders complete karne par aap remaining agreement duration ke liye Option A ya Option B unlock kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(90 days|90 din|ninety days|90 day rule)\b/.test(norm)) {
    return {
      intent: "ipp_90_days",
      reply: "Official joining date se initial 90 days ke andar 300 successful delivered referral orders achieve karne hote hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(cancelled order par commission|refund order commission|fraud order commission)\b/.test(norm)) {
    return {
      intent: "ipp_cancelled_commission",
      reply: "Nahi. Cancelled, refunded, undelivered aur fraudulent orders par commission eligible nahi hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(delivery charge|delivery charges|delivery fee)s?\s+(?:par|pe|mein)?\s*commission\b/.test(norm)) {
    return {
      intent: "ipp_delivery_commission",
      reply: "Nahi. Delivery charges commission calculation mein included nahi hote.",
      stateAfter: "speaking"
    };
  }
  if (/\b(commission kab milega|payout kab|ipp payout|weekly payout|monthly payout)\b/.test(norm)) {
    return {
      intent: "ipp_payout",
      reply: "Payout weekly ya monthly ho sakta hai, applicable agreement aur official payout schedule ke according.",
      stateAfter: "speaking"
    };
  }
  if (/\b(joining free|ipp fee|registration fee|paise lagte)\b/.test(norm) && /\b(ipp|join|influencer|partner|joining)\b/.test(norm)) {
    return {
      intent: "ipp_fee",
      reply: "Joining fee ke baare mein wahi information valid hogi jo official program terms mein clearly mention hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(agreement|duration|24 months|24 mahine|kitne time|kitne mahine|kitne saal|contract)\b/.test(norm) && /\b(ipp|partner|influencer|agreement|partnership|duration|24|contract)\b/.test(norm)) {
    return {
      intent: "ipp_duration",
      reply: "Agreement official joining date se 24 months ka hai. Initial 90-day performance period isi duration mein included hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(bina followers|without followers|followers|follower|eligible|eligibility|zero followers|kam followers)\b/.test(norm)) {
    return {
      intent: "ipp_eligibility",
      reply: "Eligibility aur selection ke liye hamare official program terms check karna best rahega.",
      stateAfter: "speaking"
    };
  }
  if (/\b(kitna commission|commission kitna|ipp commission|partner commission|influencer commission|earning kitni|commission structure|commission)\b/.test(norm)) {
    return {
      intent: "ipp_commission",
      reply: "Commission performance aur applicable agreement option ke according 2%, 3% ya eligible condition par 5% tak ho sakta hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(kaise join|how to join|join kaise|apply kaise|influencer kaise bane|partner kaise bane|join ipp|ipp apply|open ipp|ipp page|main influencer hoon)\b/.test(norm) && /\b(ipp|influencer|partner|partnership|program|apply|join)\b/.test(norm)) {
    return {
      intent: "ipp_join",
      action: { type: "navigate_ipp" },
      reply: "Aap hamare official Influencer Partnership Program page par jaakar joining details check kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(influencer partnership|partnership program|ipp kya|ipp|influencer program|partner program|creator program)\b/.test(norm)) {
    return {
      intent: "ipp_overview",
      action: { type: "navigate_ipp" },
      reply: "Ye ek program hai jisme eligible influencers apne referral orders par commission earn kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  return null;
}

// Categories 1, 3, 5, 6, 7, 9 + Trust/Udyam Registrations
export function matchIdentityOrCompany(norm, storeSettings = {}) {
  // Trust & Business Registrations (Udyam, FSSAI, GST, License)
  if (/\b(udyam|udhyam|msme|fssai|gst|license|licence|registered|registration|certificate|legal|real company|trust|fake hai|genuine)\b/.test(norm)) {
    return {
      intent: "trust_registrations",
      action: { type: "navigate_registrations" },
      reply: "Hamari official registrations aur licenses (jaise Udyam aur food safety records) aap hamare Registrations & Licenses page par verify kar sakte hain. Maine page khol diya hai.",
      stateAfter: "speaking"
    };
  }

  // Category 1: Identity (name is strictly "Sip"!)
  if (/\b(company ka naam|company name|brand name|powered by)\b/.test(norm)) {
    return {
      intent: "company_name",
      reply: "Hamara brand Chai Pe Charcha hai, powered by Indori Tea Night.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aapka naam|apka naam|tumhara naam|your name|naam kya hai|name kya)\b/.test(norm) || /(आपका नाम|तुम्हारा नाम)/.test(norm)) {
    return {
      intent: "identity_name",
      reply: "Mera naam Sip hai! Main Chai Pe Charcha ka smart voice assistant hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(who are you|tum kaun ho|aap kaun ho|kon ho|kaun ho|apna introduction|introduce yourself)\b/.test(norm)) {
    return {
      intent: "identity_who",
      reply: "I am Sip, your friendly voice assistant from Chai Pe Charcha.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap kya ho|tum kya ho|what are you)\b/.test(norm)) {
    return {
      intent: "identity_what",
      reply: "Main ek AI-powered digital voice assistant hoon, jo aapki help ke liye bana hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(kisne banaya|who made you|who created you|who built you|creator|developer|kisne develop)\b/.test(norm)) {
    return {
      intent: "identity_creator",
      reply: "Mujhe Chai Pe Charcha ki website ke liye develop kiya gaya hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aapka kaam|aapka kam|aap kya kar sakte|tum kya kar sakte|what can you do|kya kaam karte|kya kam karte|features kya)\b/.test(norm)) {
    return {
      intent: "identity_capabilities",
      reply: "Main customers ko menu, products, pricing, services aur ordering process mein help karta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap ai ho|tum ai ho|are you ai|are you an ai|kya aap ai|chatbot ho|robot ho)\b/.test(norm)) {
    return {
      intent: "identity_ai",
      reply: "Ji haan! Main AI-powered voice assistant hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap real ho|tum real ho|are you real|asli ho|insaan ho|human ho)\b/.test(norm)) {
    return {
      intent: "identity_real",
      reply: "Main ek digital assistant hoon, lekin aapse natural conversation karne ke liye bana hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(hindi bol sakte|speak hindi|hindi aati|hinglish)\b/.test(norm)) {
    return {
      intent: "identity_hindi",
      reply: "Bilkul! Main Hindi aur Hinglish mein baat kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(speak english|english bol sakte|english aati)\b/.test(norm)) {
    return {
      intent: "identity_english",
      reply: "Yes! I can communicate in English as well.",
      stateAfter: "speaking"
    };
  }
  if (/\b(mujhe samajh sakte|understand me|meri help karoge|help me please)\b/.test(norm)) {
    return {
      intent: "identity_help_promise",
      reply: "Bilkul! Bataiye, aapko kis cheez mein help chahiye?",
      stateAfter: "speaking"
    };
  }
  if (/\b(favourite kaam|favourite kam|favorite kaam|favorite kam|pasandida kaam|pasandida kam)\b/.test(norm)) {
    return {
      intent: "identity_fav_work",
      reply: "Customers ki help karna aur unki chai wali cravings ko easy banana!",
      stateAfter: "speaking"
    };
  }
  if (/\b(hey sip bula|sip bula sakta|call you sip)\b/.test(norm)) {
    return {
      intent: "identity_call_name",
      reply: "Of course! Bas Hey Sip boliye, main sunne ke liye ready hoon.",
      stateAfter: "speaking"
    };
  }

  // Category 3: Company Information
  if (/\b(owner kaun|founder kaun|malik kaun|who owns|who is the owner)\b/.test(norm)) {
    return {
      intent: "company_owner",
      reply: "Chai Pe Charcha, Indori Tea Night se powered hai. Owner ki confirmed details ke liye official company information check karein.",
      stateAfter: "speaking"
    };
  }
  if (/\b(indori tea night kya|what is indori tea night|itn kya)\b/.test(norm)) {
    return {
      intent: "company_itn",
      reply: "Indori Tea Night hamara associated brand hai, jiske under Chai Pe Charcha powered hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(purpose kya|mission kya|goal kya|aim kya)\b/.test(norm)) {
    return {
      intent: "company_purpose",
      reply: "Hamara purpose customers tak chai aur snacks ko convenient online ordering ke through pahunchana hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(24 hours|24 ghante|full day|din bhar)\b/.test(norm)) {
    return {
      intent: "company_24h",
      reply: "Main website par available reh sakta hoon, lekin kitchen aur delivery ki service fixed timing aur live status ke according hoti hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(online business|sirf online)\b/.test(norm)) {
    return {
      intent: "company_online",
      reply: "Ji haan! Customers hamari website ke through products dekh aur order kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(physical shop|dukan kaha|outlet kaha|store address|shop kahan)\b/.test(norm)) {
    return {
      intent: "company_shop",
      reply: "Hamari current ordering facility online hai. Physical outlet ki confirmed details ke liye official information check karein.",
      stateAfter: "speaking"
    };
  }
  if (/\b(social media|instagram|facebook|youtube|insta page)\b/.test(norm)) {
    return {
      intent: "company_social",
      reply: "Ji haan! Aap Chai Pe Charcha ko Instagram, Facebook aur YouTube par search karke follow kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(tagline|slogan)\b/.test(norm)) {
    return {
      intent: "company_tagline",
      reply: "Chai Pe Charcha – Ek Cup Chai Ho Jaye!",
      stateAfter: "speaking"
    };
  }
  if (/\b(company kya karti|aapki company kya karti|business kya hai|what does your company do|kya kaam karti|kya kam karti)\b/.test(norm)) {
    return {
      intent: "company_what",
      reply: "Hum customers ko chai aur snacks order karne ki online facility provide karte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(chai pe charcha kya hai|what is chai pe charcha|about chai pe charcha|about company|company ke baare)\b/.test(norm)) {
    return {
      intent: "company_about",
      reply: "Chai Pe Charcha ek chai aur snacks ordering platform hai, powered by Indori Tea Night.",
      stateAfter: "speaking"
    };
  }
  if (/\b(dusre cities|other cities|other city|dusre shehar|bahar delivery|outside indore|bhopal|delhi|mumbai|pune|ujjain|dewas|jaipur|bangalore)\b/.test(norm)) {
    return {
      intent: "company_other_cities",
      reply: "Filhaal hum Indore mein service provide kar rahe hain. Other cities mein expansion future plan hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(service kahan available|service kaha available|kahan available|kaha available|where is your service|where do you deliver|cities|city)\b/.test(norm)) {
    return {
      intent: "company_location",
      reply: "Filhaal hamari service Indore mein available hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(website kya hai|website url|website link|web address|site kya hai|domain)\b/.test(norm)) {
    return {
      intent: "company_website",
      reply: "Hamari website hai chaipecharcha-kappa.vercel.app.",
      stateAfter: "speaking"
    };
  }
  if (/\b(business kab chalta|service kab start|service timing|service timings|delivery timing|delivery timings|open time|close time|kab khulta|kab band|timing kya|timings kya|raat mein delivery|hours)\b/.test(norm) || /(समय|टाइमिंग)/.test(norm)) {
    const open = storeSettings?.openTime;
    const close = storeSettings?.closeTime;
    const reply = open && close
      ? `Hamari listed service timing ${open} se ${close} tak hai.`
      : "Hamari listed service timing raat 10 baje se subah 7:30 baje tak hai.";
    return { intent: "delivery_timings", reply, stateAfter: "speaking" };
  }

  // Category 5: Area / Delivery checks (dynamic against storeSettings.serviceAreas!)
  if (/\b(vijay nagar|palasia|geeta bhawan|bhawarkuan|sarafa|lig)\b/.test(norm) && /\b(delivery|available|milegi|hai|aayegi)\b/.test(norm)) {
    const areas = Array.isArray(storeSettings?.serviceAreas) ? storeSettings.serviceAreas : [];
    const hit = areas.find((a) => norm.includes(String(a).toLowerCase()));
    if (hit) {
      return {
        intent: "delivery_area_check",
        reply: `Ji haan! ${hit} hamare service areas mein listed hai. Exact availability ke liye checkout par apna address daalein.`,
        stateAfter: "speaking"
      };
    }
    return {
      intent: "delivery_area_check",
      reply: "Is area ke liye current delivery availability aap website ke checkout par check kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(ghar par delivery|ghar pe delivery|home delivery|ghar mein delivery)\b/.test(norm)) {
    return { intent: "delivery_home", reply: "Ji haan! Aap website ke through order karke home delivery availability check kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(office mein delivery|office delivery|office par delivery|office pe delivery|workplace)\b/.test(norm)) {
    return { intent: "delivery_office", reply: "Ji! Aap apna office address enter karke delivery availability check kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(friends ke liye|birthday party|party ke liye|party order|bulk order|group order|hostel party|bahut saari chai)\b/.test(norm)) {
    return { intent: "delivery_party", reply: "Bilkul! Aap party aur friends ke liye multiple products select karke order kar sakte hain. Bulk orders ke liye support se connect karein.", stateAfter: "speaking" };
  }
  if (/\b(kitni der|eta|kitna time lagega|delivery time kitna)\b/.test(norm)) {
    return { intent: "delivery_eta", reply: "Delivery estimate aapke location aur current order conditions par depend karta hai.", stateAfter: "speaking" };
  }
  if (/\b(mere area mein delivery|pin code|pincode)\b/.test(norm)) {
    return { intent: "delivery_pincode", reply: "Aap apna area ya header location selector mein address enter karke delivery availability check kar sakte hain.", stateAfter: "speaking" };
  }

  // Category 6: Ordering & Payment (81–100)
  if (/\b(order kaise karna|kaise order kare|how to order|order process)\b/.test(norm)) {
    return { intent: "order_howto", reply: "Website par menu open karein, product select karein, cart mein add karein aur checkout complete karein.", stateAfter: "speaking" };
  }
  if (/\b(cart kya hota|what is cart)\b/.test(norm)) {
    return { intent: "cart_explain", reply: "Cart ek shopping basket ki tarah hota hai, jahan aap apne selected products rakh sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(order id kya|what is order id)\b/.test(norm)) {
    return { intent: "order_id_explain", reply: "Order ID aapke order ka unique identification number hota hai.", stateAfter: "speaking" };
  }
  if (/\b(online payment safe|payment safe|otp|upi pin)\b/.test(norm)) {
    return { intent: "payment_safety", reply: "Payment hamesha website par diye gaye official payment option ke through karein. Apna OTP, UPI PIN ya password kisi ke saath share na karein.", stateAfter: "speaking" };
  }
  if (/\b(payment ho gaya|payment kat gaya|order confirm nahi hua|money deducted)\b/.test(norm)) {
    return { intent: "payment_issue", reply: "Pareshan mat hoiye! Apni order ID aur payment reference details Support & FAQ chat par share karein. OTP ya UPI PIN kabhi share na karein.", stateAfter: "speaking" };
  }
  if (/\b(upi payment|upi available|gpay|phonepe|paytm)\b/.test(norm)) {
    return { intent: "payment_upi", reply: "Checkout par UPI option available hone par aap usse payment kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(cash on delivery|cod available|cod hai)\b/.test(norm)) {
    return { intent: "payment_cod", reply: "Cash on Delivery ki current availability checkout par check kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(payment kaise|payment method|payment options)\b/.test(norm)) {
    return { intent: "payment_methods", reply: "Checkout par jo payment methods available hain, unmein se aap apna preferred method choose kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(order cancel|cancel my order|cancel order)\b/.test(norm)) {
    return { intent: "order_cancel_info", action: { type: "open_order_sidebar" }, reply: "Order cancellation current order status aur cancellation policy par depend karti hai. Orders panel khol diya hai.", stateAfter: "speaking" };
  }

  // Category 7: Offers info (102–110)
  if (/\b(coupon code kya|what is coupon)\b/.test(norm)) {
    return { intent: "coupon_explain", reply: "Coupon code ek special code hota hai jise eligible order par discount lene ke liye apply kiya ja sakta hai.", stateAfter: "speaking" };
  }
  if (/\b(coupon kaise apply|how to apply coupon)\b/.test(norm)) {
    return { intent: "coupon_howto", reply: "Checkout page par coupon section mein apna valid coupon code enter karein aur apply par click karein.", stateAfter: "speaking" };
  }
  if (/\b(coupon work nahi|coupon invalid|coupon error)\b/.test(norm)) {
    return { intent: "coupon_issue", reply: "Coupon ki expiry, minimum order value aur terms check karein. Agar issue rahe toh support se contact karein.", stateAfter: "speaking" };
  }
  if (/\b(free chai)\b/.test(norm)) {
    return { intent: "free_chai_info", reply: "Free chai ki eligibility active offers aur referral program ki terms par depend karti hai.", stateAfter: "speaking" };
  }
  if (/\b(offers combine|multiple coupon|do coupon)\b/.test(norm)) {
    return { intent: "offers_combine", reply: "Multiple offers ek saath apply honge ya nahi, ye unke individual terms par depend karta hai.", stateAfter: "speaking" };
  }
  if (/\b(referral offer|friends ko invite|invite reward)\b/.test(norm)) {
    return { intent: "referral_info", reply: "Current referral offers aur unki conditions website ke referral & wallet section par check kar sakte hain.", stateAfter: "speaking" };
  }

  // Category 9: Website Help & Troubleshooting (126–140)
  if (/\b(website open nahi|site slow|website slow|load nahi ho)\b/.test(norm)) {
    return { intent: "help_site_issue", reply: "Apna internet connection check karein aur browser refresh karein. Issue continue ho toh hamari support team se contact karein.", stateAfter: "speaking" };
  }
  if (/\b(product search kaise|search kaise)\b/.test(norm)) {
    return { intent: "help_search", reply: "Website ke search option mein product ka naam type karein, ya mujhe bol dein.", stateAfter: "speaking" };
  }
  if (/\b(login kaise|how to login|sign in kaise)\b/.test(norm)) {
    return { intent: "help_login", reply: "Website par login option open karein aur apni registered details enter karein.", stateAfter: "speaking" };
  }
  if (/\b(account kaise|register kaise|sign up kaise)\b/.test(norm)) {
    return { intent: "help_register", reply: "Register option par click karein aur required details fill karke account create karein.", stateAfter: "speaking" };
  }
  if (/\b(password bhool|forgot password|reset password)\b/.test(norm)) {
    return { intent: "help_password", reply: "Login page par Forgot Password option available ho toh uska use karein.", stateAfter: "speaking" };
  }
  if (/\b(bina account|guest checkout|without login)\b/.test(norm)) {
    return { intent: "help_guest", reply: "Guest checkout available hai ya nahi, ye website ke current checkout options par depend karta hai.", stateAfter: "speaking" };
  }
  if (/\b(cart empty ho gaya|cart gayab)\b/.test(norm)) {
    return { intent: "help_cart_empty", reply: "Ho sakta hai session expire ho gaya ho. Menu se products dobara add karke check karein.", stateAfter: "speaking" };
  }
  if (/\b(address change|update address)\b/.test(norm)) {
    return { intent: "help_address", reply: "Order confirm hone se pehle checkout par ya upar header location picker se address update kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(feedback|complaint|shikayat|mujhe support chahiye)\b/.test(norm)) {
    return { intent: "help_feedback", reply: "Bilkul! Right corner mein Support & FAQ chat se hamari team ko feedback ya complaint share kar sakte hain.", stateAfter: "speaking" };
  }
  if (/\b(naye products|new launch|upcoming)\b/.test(norm)) {
    return { intent: "company_launches", reply: "Naye products aur offers ki updates ke liye hamari website aur social media follow karein.", stateAfter: "speaking" };
  }

  return null;
}

// Category 2 (16–30): Greetings & Friendly Small Talk
export function matchSmallTalk(norm) {
  if (/^(hello|helo|hallo|नमस्ते)$/.test(norm)) {
    return { intent: "smalltalk_hello", reply: "Hello! Welcome to Chai Pe Charcha. Kaise hain aap?", stateAfter: "speaking" };
  }
  if (/^(hi|hii|hey|heyy|yo|sup|hi sip|hello sip)$/.test(norm)) {
    return { intent: "smalltalk_hi", reply: "Hey! Main yahin hoon. Bataiye, kya help chahiye?", stateAfter: "speaking" };
  }
  if (/\b(aaj aap kaise ho|aap kaise ho|aap kaise hain|tum kaise ho|kaise ho|kaisa hai|how are you|whats up|what is up|kya haal|haal chaal)\b/.test(norm)) {
    return { intent: "smalltalk_howareyou", reply: "Main bilkul ready hoon aapse baat karne ke liye! Aap kaise hain?", stateAfter: "speaking" };
  }
  if (/\b(i am fine|im fine|i am good|im good|main theek|main thik|theek hoon|thik hoon|badhiya hoon|mast hoon)\b/.test(norm)) {
    return { intent: "smalltalk_fine", reply: "Ye sunkar achha laga! Toh bataiye, aaj chai ho jaye?", stateAfter: "speaking" };
  }
  if (/\b(i am bored|im bored|i am bore|im bore|i am bor|im bor|bored|bore ho raha|bore ho rahi|bor ho raha|bor ho rahi|bore|bor|boring|man nahi lag raha)\b/.test(norm)) {
    return { intent: "smalltalk_bored", reply: "Toh chaliye thodi Chai Pe Charcha karte hain! Kuch interesting baat karein?", stateAfter: "speaking" };
  }
  if (/\b(i am tired|im tired|thak gaya|thak gayi|tired|sleepy|neend aa rahi)\b/.test(norm)) {
    return { intent: "smalltalk_tired", reply: "Lagta hai ek chai break ki zaroorat hai! Kya main aapko menu dikhaun?", stateAfter: "speaking" };
  }
  if (/\b(aapko chai pasand|tumhe chai pasand|do you like chai|do you like tea|chai pasand hai|chai peete ho)\b/.test(norm)) {
    return { intent: "smalltalk_like_chai", reply: "Main chai taste nahi kar sakta, lekin chai ke baare mein baat karna mujhe bahut pasand hai!", stateAfter: "speaking" };
  }
  if (/\b(favourite chai|favorite chai|fav chai|pasandida chai|best chai kya|aapki favourite|tumhari favourite)\b/.test(norm)) {
    return { intent: "smalltalk_fav_chai", reply: "Agar mujhe choose karna hota toh Masala Chai try karta! Waise aapki favourite kaunsi hai?", stateAfter: "speaking" };
  }
  if (/\b(aap funny ho|tum funny ho|you are funny|funny ho|mazaak|hasaa diya|cute ho|smart ho|cool ho)\b/.test(norm)) {
    return { intent: "smalltalk_funny", reply: "Haha! Thank you! Chai ke saath thodi masti bhi zaroori hai.", stateAfter: "speaking" };
  }
  if (/\b(mujhe hasi dilao|hindi joke|chai joke)\b/.test(norm)) {
    return { intent: "smalltalk_joke_hi", reply: "Ek joke suno: Chai ne coffee se kaha, tum expensive ho sakti ho, par dil toh main hi jeetti hoon!", stateAfter: "speaking" };
  }
  if (/\b(tell me a joke|joke sunao|ek joke|joke|chutkula|comedy)\b/.test(norm)) {
    return { intent: "smalltalk_joke", reply: "Why did the tea apply for a job? Because it wanted to make a little extra brew!", stateAfter: "speaking" };
  }
  if (/\b(good night|shubh ratri|gn|so raha hoon|sone ja raha)\b/.test(norm)) {
    return { intent: "smalltalk_goodnight", reply: "Good night! Aapki raat achhi guzre. Phir milenge!", stateAfter: "speaking" };
  }
  if (/\b(good morning|suprabhat|gm)\b/.test(norm)) {
    return { intent: "smalltalk_morning", reply: "Good morning! Aapka din chai ki tarah fresh rahe!", stateAfter: "speaking" };
  }
  if (/\b(good afternoon)\b/.test(norm)) {
    return { intent: "smalltalk_afternoon", reply: "Good afternoon! Kaise chal raha hai aapka din?", stateAfter: "speaking" };
  }
  if (/\b(good evening)\b/.test(norm)) {
    return { intent: "smalltalk_evening", reply: "Good evening! Shaam ho ya raat, chai ka mood kabhi bhi ban sakta hai!", stateAfter: "speaking" };
  }
  if (/\b(thank you|thanks|shukriya|dhanyawad|dhanyavad|thnx|ty)\b/.test(norm) || /(धन्यवाद|शुक्रिया)/.test(norm)) {
    return { intent: "thanks", reply: "You're most welcome! Jab bhi zaroorat ho, mujhe bula lena.", stateAfter: "speaking" };
  }
  return null;
}

// Hey Sip — Structured Knowledge Base & Strict Off-Topic Guardrails
// Covers: Identity, Company, Services, IPP Partnership, Friendly Small Talk, Off-Topic Refusals.
// All product/price/stock/offer facts are ALWAYS pulled dynamically from live website state in heySipEngine.js.

export const UNCONFIRMED_INFO_REPLY =
  "Mujhe is information ka confirmed answer abhi available nahi hai. Aap hamari website par details check kar sakte hain.";

export function matchWakeCheckPhrase(norm) {
  if (/\b(stop|band|ruk|ruko)\b/.test(norm)) return null;
  if (/\b(are you there|sun rahe ho|yahin ho|awake|listening|online ho)\b/.test(norm)) {
    return {
      intent: "wake_check",
      reply: "Yes! Main yahin hoon. Bataiye, kya help chahiye?",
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

export function matchOffTopicRefusal(norm) {
  // Weather
  if (/\b(weather|mausam|barish|rain|raining|temperature|forecast|humidity|garmi|sardi|thandi hawa)\b/.test(norm) || /(मौसम|बारिश|तापमान)/.test(norm)) {
    return {
      intent: "off_topic_weather",
      reply: "Sorry! Main weather information provide nahi karta. Main Chai Pe Charcha se related help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  // News
  if (/\b(latest news|news|samachar|khabar|headlines|breaking news|aaj ki khabar|today news)\b/.test(norm) || /(समाचार|खबर|न्यूज़)/.test(norm)) {
    return {
      intent: "off_topic_news",
      reply: "Main news provide nahi karta. Aap hamare menu ya services ke baare mein pooch sakte hain.",
      stateAfter: "speaking"
    };
  }
  // Sports
  if (/\b(cricket|cricket score|live score|ipl|match score|football|world cup|sports|virat|kohli|rohit|dhoni|score kya)\b/.test(norm) || /(क्रिकेट|स्कोर|मैच)/.test(norm)) {
    return {
      intent: "off_topic_sports",
      reply: "Main sports updates provide nahi karta. Chaliye chai ki baat karte hain!",
      stateAfter: "speaking"
    };
  }
  // Politics
  if (/\b(politics|political|rajneeti|election|chunav|modi|rahul gandhi|bjp|congress|aap party|prime minister|parliament|neta|sarkar|vote)\b/.test(norm) || /(राजनीति|चुनाव|सरकार)/.test(norm)) {
    return {
      intent: "off_topic_politics",
      reply: "Main political discussions handle nahi karta. Main Chai Pe Charcha se related questions mein help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  // Finance / Stock market
  if (/\b(stock market|stock price|share market|sensex|nifty|bitcoin|crypto|cryptocurrency|mutual fund|trading|investment|finance|gold rate|gold price|silver price)\b/.test(norm) || /(शेयर मार्केट|स्टॉक|क्रिप्टो)/.test(norm)) {
    return {
      intent: "off_topic_finance",
      reply: "Sorry! Main financial information provide nahi karta.",
      stateAfter: "speaking"
    };
  }
  // General knowledge / unrelated trivia
  if (/\b(capital of|who is the president|who invented|national anthem|who won|math problem|solve|calculate|horoscope|rashifal|astrology|movie review|box office|gk question|general knowledge)\b/.test(norm)) {
    return {
      intent: "off_topic_gk",
      reply: "Main mainly Chai Pe Charcha aur friendly conversations ke liye bana hoon.",
      stateAfter: "speaking"
    };
  }
  return null;
}

export function matchIppKnowledge(norm) {
  // Option B (check specific option before general commission question!)
  if (/\b(option b|option two|option 2|second option)\b/.test(norm)) {
    return {
      intent: "ipp_option_b",
      reply: "Own referrals par 1% aur other eligible business channels ke orders par 1% commission, respective source ke according.",
      stateAfter: "speaking"
    };
  }
  // Option A
  if (/\b(option a|option one|option 1|first option)\b/.test(norm)) {
    return {
      intent: "ipp_option_a",
      reply: "Eligible own referral orders par 5% commission.",
      stateAfter: "speaking"
    };
  }
  // 90 days / 300 orders rule
  if (/\b(90 days|90 din|ninety days|300 orders|300 successful|300 order|90 day rule)\b/.test(norm)) {
    return {
      intent: "ipp_90_days",
      reply: "Initial 90 days mein 300 successful delivered referral orders achieve karne par remaining duration ke liye available commission options unlock hote hain.",
      stateAfter: "speaking"
    };
  }
  // Agreement duration (24 months)
  if (/\b(agreement|duration|24 months|24 mahine|kitne time|kitne mahine|kitne saal|contract)\b/.test(norm) && /\b(ipp|partner|influencer|agreement|partnership|duration|24|contract)\b/.test(norm)) {
    return {
      intent: "ipp_duration",
      reply: "Agreement duration official joining date se 24 months hai.",
      stateAfter: "speaking"
    };
  }
  // Eligibility / without followers
  if (/\b(bina followers|without followers|followers|follower|eligible|eligibility|zero followers|kam followers)\b/.test(norm)) {
    return {
      intent: "ipp_eligibility",
      reply: "Eligibility aur selection ke liye hamare official program terms check karna best rahega.",
      stateAfter: "speaking"
    };
  }
  // Commission question
  if (/\b(kitna commission|commission kitna|ipp commission|partner commission|influencer commission|earning kitni|commission structure|commission)\b/.test(norm)) {
    return {
      intent: "ipp_commission",
      reply: "Commission program ke performance rules aur selected option par depend karta hai.",
      stateAfter: "speaking"
    };
  }
  // How to join IPP
  if (/\b(kaise join|how to join|join kaise|apply kaise|influencer kaise bane|partner kaise bane|join ipp|ipp apply|open ipp|ipp page)\b/.test(norm) && (/\b(ipp|influencer|partner|partnership|program|apply|join)\b/.test(norm) || /influencer|partner/.test(norm))) {
    return {
      intent: "ipp_join",
      action: { type: "navigate_ipp" },
      reply: "Aap hamare Influencer Partnership Program page par details check karke joining process follow kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  // What is IPP?
  if (/\b(influencer partnership|partnership program|ipp kya|ipp|influencer program|partner program|creator program)\b/.test(norm)) {
    return {
      intent: "ipp_overview",
      action: { type: "navigate_ipp" },
      reply: "Ye hamara partnership program hai jisme eligible influencers apne referral orders ke through commission earn kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  return null;
}

export function matchIdentityOrCompany(norm, storeSettings = {}) {
  // 2. Assistant Identity & Brand Name (check company name before personal name!)
  if (/\b(company ka naam|company name|brand name|powered by)\b/.test(norm)) {
    return {
      intent: "company_name",
      reply: "Chai Pe Charcha, powered by Indori Tea Night!",
      stateAfter: "speaking"
    };
  }
  if (/\b(aapka naam|apka naam|tumhara naam|your name|naam kya hai|name kya)\b/.test(norm) || /(आपका नाम|तुम्हारा नाम)/.test(norm)) {
    return {
      intent: "identity_name",
      reply: "Mera naam Hey Sip hai! Main Chai Pe Charcha ka smart voice assistant hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(who are you|tum kaun ho|aap kaun ho|kon ho|kaun ho|apna introduction|introduce yourself)\b/.test(norm)) {
    return {
      intent: "identity_who",
      reply: "I am Hey Sip, your friendly voice assistant from Chai Pe Charcha.",
      stateAfter: "speaking"
    };
  }
  if (/\b(kisne banaya|who made you|who created you|who built you|creator|developer|kisne develop)\b/.test(norm)) {
    return {
      intent: "identity_creator",
      reply: "Mujhe Chai Pe Charcha ki website ke liye develop kiya gaya hai, taaki main customers ki help kar sakun.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap kya kar sakte|tum kya kar sakte|what can you do|kya kaam karte|features kya)\b/.test(norm)) {
    return {
      intent: "identity_capabilities",
      reply: "Main aapko hamari company, menu, products, services aur ordering process ke baare mein help kar sakta hoon.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap ai ho|tum ai ho|are you ai|are you an ai|kya aap ai|chatbot ho|robot ho)\b/.test(norm)) {
    return {
      intent: "identity_ai",
      reply: "Ji haan! Main ek AI-powered voice assistant hoon.",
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

  // 3. Company Information
  if (/\b(company kya karti|aapki company kya karti|business kya hai|what does your company do|kya kaam karti)\b/.test(norm)) {
    return {
      intent: "company_what",
      reply: "Chai Pe Charcha customers ko chai aur snacks order karne ki facility provide karta hai.",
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
      reply: "Abhi hum Indore mein service provide kar rahe hain. Other cities mein expansion future plan hai.",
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
      reply: "Hamari website chaipecharcha-kappa.vercel.app hai.",
      stateAfter: "speaking"
    };
  }
  if (/\b(business kab chalta|service timing|service timings|delivery timing|delivery timings|open time|close time|kab khulta|kab band|timing kya|timings kya|hours)\b/.test(norm) || /(समय|टाइमिंग)/.test(norm)) {
    const open = storeSettings?.openTime;
    const close = storeSettings?.closeTime;
    const reply = open && close
      ? `Hamari service timing ${open} se ${close} tak hai.`
      : "Hamari service timing raat 10 baje se subah 7:30 baje tak hai.";
    return {
      intent: "delivery_timings",
      reply,
      stateAfter: "speaking"
    };
  }
  if (/\b(ghar par delivery|ghar pe delivery|home delivery|ghar mein delivery)\b/.test(norm)) {
    return {
      intent: "delivery_home",
      reply: "Ji haan! Aap website se available products order kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(office mein delivery|office delivery|office par delivery|office pe delivery|workplace)\b/.test(norm)) {
    return {
      intent: "delivery_office",
      reply: "Ji, aap apne office ke address par bhi delivery availability check kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  if (/\b(party ke liye|party order|bulk order|friends ke liye|group order|hostel party|event order)\b/.test(norm)) {
    return {
      intent: "delivery_party",
      reply: "Bilkul! Aap friends aur parties ke liye bhi order kar sakte hain.",
      stateAfter: "speaking"
    };
  }
  return null;
}

export function matchSmallTalk(norm) {
  if (/^(hello|helo|hallo|नमस्ते)$/.test(norm)) {
    return {
      intent: "smalltalk_hello",
      reply: "Hello! Kaise hain aap?",
      stateAfter: "speaking"
    };
  }
  if (/^(hi|hii|hey|heyy|yo|sup)$/.test(norm)) {
    return {
      intent: "smalltalk_hi",
      reply: "Hey! Welcome to Chai Pe Charcha.",
      stateAfter: "speaking"
    };
  }
  if (/\b(aaj aap kaise ho|aap kaise ho|aap kaise hain|tum kaise ho|kaise ho|kaisa hai|how are you|whats up|what is up|kya haal|haal chaal)\b/.test(norm)) {
    return {
      intent: "smalltalk_howareyou",
      reply: "Main bilkul ready hoon aapse baat karne ke liye! Aap kaise ho?",
      stateAfter: "speaking"
    };
  }
  if (/\b(i am fine|im fine|i am good|im good|main theek|main thik|theek hoon|thik hoon|badhiya hoon|sab badhiya|mast hoon)\b/.test(norm)) {
    return {
      intent: "smalltalk_fine",
      reply: "That's great! Aaj chai ho jaye?",
      stateAfter: "speaking"
    };
  }
  if (/\b(i am bored|im bored|bored|bore ho raha|bore ho rahi|boring|man nahi lag raha)\b/.test(norm)) {
    return {
      intent: "smalltalk_bored",
      reply: "Toh chaliye kuch interesting karte hain! Kya main aapko chai suggest karun?",
      stateAfter: "speaking"
    };
  }
  if (/\b(aapko chai pasand|tumhe chai pasand|do you like chai|do you like tea|chai pasand hai)\b/.test(norm)) {
    return {
      intent: "smalltalk_like_chai",
      reply: "Main chai taste nahi kar sakta, lekin chai ke baare mein baat karna mujhe zaroor pasand hai!",
      stateAfter: "speaking"
    };
  }
  if (/\b(favourite chai|favorite chai|fav chai|pasandida chai|best chai kya|aapki favourite|tumhari favourite)\b/.test(norm)) {
    return {
      intent: "smalltalk_fav_chai",
      reply: "Agar mujhe choose karna hota toh Masala Chai try karta! Waise aapki favourite kaunsi hai?",
      stateAfter: "speaking"
    };
  }
  if (/\b(aap funny ho|tum funny ho|you are funny|funny ho|mazaak|hasaa diya|cute ho|smart ho|cool ho)\b/.test(norm)) {
    return {
      intent: "smalltalk_funny",
      reply: "Haha! Thank you. Chai ke saath thodi masti bhi zaroori hai!",
      stateAfter: "speaking"
    };
  }
  if (/\b(tell me a joke|joke sunao|ek joke|joke|chutkula|comedy)\b/.test(norm)) {
    return {
      intent: "smalltalk_joke",
      reply: "Ek cup chai aur ek achha joke — dono mood fresh kar dete hain!",
      stateAfter: "speaking"
    };
  }
  if (/\b(good night|shubh ratri|gn|so raha hoon|sone ja raha)\b/.test(norm)) {
    return {
      intent: "smalltalk_goodnight",
      reply: "Good night! Aapki raat chai ke saath achhi guzre.",
      stateAfter: "speaking"
    };
  }
  if (/\b(good morning|suprabhat|gm)\b/.test(norm)) {
    return {
      intent: "smalltalk_morning",
      reply: "Good morning! Chai Pe Charcha mein aapka swagat hai. Aaj chai ho jaye?",
      stateAfter: "speaking"
    };
  }
  if (/\b(good afternoon)\b/.test(norm)) {
    return {
      intent: "smalltalk_afternoon",
      reply: "Good afternoon! Kaise hain aap? Aaj chai ho jaye?",
      stateAfter: "speaking"
    };
  }
  if (/\b(good evening)\b/.test(norm)) {
    return {
      intent: "smalltalk_evening",
      reply: "Good evening! Shaam ki chai ka mood ban raha hai kya?",
      stateAfter: "speaking"
    };
  }
  if (/\b(thank you|thanks|shukriya|dhanyawad|dhanyavad|thnx|ty)\b/.test(norm) || /(धन्यवाद|शुक्रिया)/.test(norm)) {
    return {
      intent: "thanks",
      reply: "You're most welcome! Kabhi bhi bula lena.",
      stateAfter: "speaking"
    };
  }
  return null;
}

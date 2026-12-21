// Sip — Separate Indori Conversation Dataset, Rotating Greetings, Clean Joke Library,
// Abuse/Threat De-escalation, and Master Spec Policies (Chai Club 50, COD 10% Cancel, Refunds, Human Support).
// Assistant name is strictly "Sip". Never invent unverified prices, points rates, refund dates, or order statuses.

export const INDORI_GREETING_ROTATIONS = [
  "Ram Ram Maharaj! Kai haal-chaal?",
  "Hao baba! Sab jhakaas?",
  "Arey bhiya! Aaj kidhar ka scene hai?",
  "Jai Shree Mahakal! Bolo maharaj.",
  "Kai haal hai guru? Chai ka scene banaye?",
  "Aao maharaj, apni charcha shuru karein!",
  "Hao bhiya, apun haazir hai!",
  "Khamma ghani maharaj! Sab badhiya?",
  "Bolo baba, aaj kya bawal karna hai?",
  "Arey wah! Apne maharaj aa gaye!"
];

export function pickRotatingGreeting(lastIdx = -1, user = null) {
  const pool = INDORI_GREETING_ROTATIONS;
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === lastIdx) {
    idx = (idx + 1) % pool.length;
  }
  const firstName = String(user?.fullName || "").trim().split(/\s+/)[0];
  const base = pool[idx];
  const greeting = firstName && idx % 2 === 0 ? `${base.replace(/!$/, "")} ${firstName}!` : base;
  return { greeting, greetingIdx: idx };
}

// Clean multi-category joke library with non-repeating rotation
export const JOKE_LIBRARY = [
  // Indori jokes
  { id: "ind1", cat: "indori", text: "Indore mein kisi se poochho chai piyoge? Toh jawab aata hai, pehle batao chai ke saath poha ya samosa khilane wale ho!" },
  { id: "ind2", cat: "indori", text: "Indori se GPS bola 'turn left'. Indori bola: 'Arey bhiya, apni gali hai, seedhe Sarafa se nikalte hain!'" },
  { id: "ind3", cat: "indori", text: "Ek Indori ne restaurant mein pucha: 'Bhai, jeeravan extra milega kya?' Waiter bola: 'Sir, aapne toh abhi bas paani mangwaya hai!'" },
  { id: "ind4", cat: "indori", text: "Indore mein traffic rukta hai toh log horn nahi bajate—chai ki dukaan dekh ke break le lete hain!" },
  { id: "ind5", cat: "indori", text: "Chappan Dukaan jaane se pehle Indori diet plan banate hain... aur wahan pahunch ke poore plan pe sev daal dete hain!" },
  // Chai jokes
  { id: "chai1", cat: "chai", text: "Baba, chai aur neend mein ek hi difference hai. Chai na mile toh mood kharab, neend na mile toh poora din kharab!" },
  { id: "chai2", cat: "chai", text: "Chai ne coffee se kaha: 'Tum expensive ho sakti ho, par dil toh main hi jeetti hoon!'" },
  { id: "chai3", cat: "chai", text: "Doctor bola: 'Stress kam lena hai.' Main bola: 'Matlab adrak wali kadak chai double karni hai!'" },
  { id: "chai4", cat: "chai", text: "Dosti aur chai dono garam hon tabhi asli mazaa aata hai!" },
  { id: "chai5", cat: "chai", text: "Why did the tea apply for a job? Because it wanted to make a little extra brew!" },
  // Friends / Bhidu jokes
  { id: "fr1", cat: "friends", text: "Sachha dost wohi hai jo bole 'chal chai peete hain' aur bill ke time phone mein calculator nahi kholta!" },
  { id: "fr2", cat: "friends", text: "Dost bola: 'Bhai, meri life mein kuch serious nahi chal raha.' Main bola: 'Bas ek chai ki tapri khol le, line lag jayegi!'" },
  { id: "fr3", cat: "friends", text: "Group plan banane mein 2 ghante lagte hain... aur end mein sab milke chai pe hi conclude karte hain!" },
  // Student jokes
  { id: "st1", cat: "student", text: "Teacher ne student se poocha, homework kahan hai? Student bola, sir, homework bhi online hai, bas internet nahi mila!" },
  { id: "st2", cat: "student", text: "Exam ke ek din pehle student ka best friend syllabus nahi... ek kadak chai hoti hai!" },
  { id: "st3", cat: "student", text: "Sir: 'Tum class mein so kyun rahe ho?' Student: 'Sir, aankhen band karke visualization kar raha tha!'" },
  // Office jokes
  { id: "of1", cat: "office", text: "Office mein 90% meetings sirf ek email mein khatam ho sakti thi... agar chai break ka lalach na hota!" },
  { id: "of2", cat: "office", text: "Boss: 'Late kyun aaye?' Employee: 'Sir, sapne mein overtime kar raha tha, aankh late khuli!'" },
  // AI jokes
  { id: "ai1", cat: "ai", text: "Mujhse kisi ne poocha: 'Teri memory kitni hai?' Main bola: 'Teri favourite chai se bhi zyada tez!'" },
  { id: "ai2", cat: "ai", text: "Main AI hoon baba, meri shaadi sirf Wi-Fi se hi ho sakti hai—par woh bhi kabhi-kabhi disconnect kar deti hai!" },
  // Desi one-liners
  { id: "ds1", cat: "desi", text: "Subah uthte hi sabse bada decision: pehle phone check karun ya pehle chai?" },
  { id: "ds2", cat: "desi", text: "Zindagi mein tension nahi leni chahiye—kyunki tension lene se sirf chai thandi hoti hai!" }
];

export function pickNonRepeatingJoke(norm, recentJokeIds = []) {
  const recent = Array.isArray(recentJokeIds) ? recentJokeIds : [];
  let pool = JOKE_LIBRARY;
  if (/\b(indori|indore|poha|sarafa|chappan)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "indori");
  } else if (/\b(chai|tea)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "chai");
  } else if (/\b(student|teacher|exam|school|college)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "student");
  } else if (/\b(office|boss|meeting)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "office");
  } else if (/\b(dost|friend|bhidu)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "friends");
  } else if (/\b(ai|bot|robot)\b/.test(norm)) {
    pool = JOKE_LIBRARY.filter((j) => j.cat === "ai");
  }

  let fresh = pool.filter((j) => !recent.includes(j.id));
  if (fresh.length === 0) fresh = JOKE_LIBRARY.filter((j) => !recent.includes(j.id));
  if (fresh.length === 0) fresh = pool;

  const chosen = fresh[Math.floor(Math.random() * fresh.length)] || JOKE_LIBRARY[0];
  const nextRecent = [...recent.slice(-12), chosen.id];
  return { joke: chosen, recentJokeIds: nextRecent };
}

/**
 * Section 25: Abuse Handling, Threat De-escalation & Angry Customer Support
 * Never repeats abuse back. Threats get zero humour and route calmly to human support.
 */
export function matchAbuseOrThreat(norm, lang = "hinglish", abuseCount = 0) {
  // G. Threats — zero humour, serious de-escalation
  if (/\b(dekh lunga|dekh lungi|jaan se|maar dunga|business band karwa|case kar dunga|police complaint|bomb|kill you|threat|destroy you)\b/.test(norm)) {
    return {
      intent: "threat_deescalation",
      abuseCount: abuseCount + 1,
      reply:
        lang === "en"
          ? "I understand you're upset. Your concern will be taken seriously — let's resolve this peacefully with our support team."
          : "Main samajh raha hoon ki aap gusse mein hain. Aapki concern seriously li jayegi — chaliye issue ko peacefully Support team ke saath solve karte hain.",
      stateAfter: "speaking"
    };
  }

  // F. Angry customer / genuine complaint (never ignore or punish!)
  if (/\b(service bakwaas|bakwaas service|worst service|fraud ho|scam hai|chor ho|lutere|pathetic service|ghatiya service)\b/.test(norm)) {
    return {
      intent: "angry_customer",
      reply:
        lang === "en"
          ? "I'm really sorry you had a frustrating experience. Please tell me what went wrong or share your Order ID so we can check it with Support."
          : "Main samajh sakta hoon ki aap pareshan hain. Sorry baba, aapko aisa experience hua — bataiye kya problem aayi ya Order ID share karein taaki hum verify kar sakein.",
      stateAfter: "speaking"
    };
  }

  // C. English severe/mild abuse
  if (/\b(fuck you|fuck off|fucking|motherfucker|bitch|asshole|bastard|bullshit)\b/.test(norm)) {
    const next = abuseCount + 1;
    const reply =
      next >= 3
        ? "I want to help, but please use respectful language. Let's keep things constructive."
        : "Please use appropriate words. I'm here to help — let's keep our conversation respectful.";
    return { intent: "abuse_english", abuseCount: next, reply, stateAfter: "speaking" };
  }
  if (/\b(you idiot|idiot|stupid bot|stupid|dumb|useless|shut the hell up|go to hell|moron)\b/.test(norm)) {
    const next = abuseCount + 1;
    let reply = "I may make mistakes, but I'm here to help you better. Tell me what went wrong.";
    if (/\bshut the hell up\b/.test(norm)) reply = "I can pause, but please keep the conversation respectful.";
    else if (/\bgo to hell\b/.test(norm)) reply = "I'll be here whenever you need help with Chai Pe Charcha.";
    else if (/\buseless\b/.test(norm)) reply = "I'm sorry I couldn't help yet. Tell me what you need and I'll try again.";
    else if (/\bstupid bot\b/.test(norm)) reply = "I'm an AI assistant. Let's focus on what you need.";
    return { intent: "abuse_english_mild", abuseCount: next, reply, stateAfter: "speaking" };
  }

  // B. Hindi abuse (never repeat words!)
  if (/\b(chutiya|chootiya|madarchod|behenchod|bhosdike|haramkhor|saala bewakoof|sala bewakoof|kamina|kamine|ullu ka pattha|gandu|lawde|lode)\b/.test(norm)) {
    const next = abuseCount + 1;
    let reply;
    if (next === 1) {
      reply = "Baba, apna bhi maan-sammaan hai! Aaram se baat karo — batao kya problem aa gayi?";
    } else if (next === 2) {
      reply = "Baba, mazaak theek hai, lekin izzat se baat karenge toh apun achhe se help karega.";
    } else if (next === 3) {
      reply = "Main aapki help karna chahta hoon, lekin please respectful language use karein.";
    } else {
      reply = "Is tarah ki language mein conversation continue karna mushkil hai. Jab aapko assistance chahiye ho, main available hoon.";
    }
    return { intent: "abuse_hindi", abuseCount: next, reply, stateAfter: "speaking" };
  }
  if (/\b(akal ghaas|akal ghas|bakwaas band|bakwas band|bewakoof)\b/.test(norm)) {
    const next = abuseCount + 1;
    const reply = /\bbakw(aa|a)s band\b/.test(norm)
      ? "Theek hai baba, seedha jawab deta hoon. Batao kya help chahiye?"
      : "Ho sakta hai mera reply galat ho gaya ho. Ek baar phir aaram se samjhata hoon!";
    return { intent: "abuse_hindi_mild", abuseCount: next, reply, stateAfter: "speaking" };
  }

  // A. Indori-style teasing
  if (/\b(nalayak|dhakkan|chup kar be|tere ko kuch nahi aata|tujhe kuch nahi aata|kuch nahi aata)\b/.test(norm)) {
    if (/\bdhakkan\b/.test(norm)) {
      return { intent: "tease_indori", reply: "Dhakkan toh chai ki ketli ka hota hai baba, apun toh Sip hai!", stateAfter: "speaking" };
    }
    if (/\bnalayak\b/.test(norm)) {
      return { intent: "tease_indori", reply: "Hao baba, nalayak nahi, digital assistant hoon!", stateAfter: "speaking" };
    }
    if (/\bchup kar be\b/.test(norm)) {
      return { intent: "tease_indori", reply: "Theek hai baba, jab zaroorat ho bula lena.", stateAfter: "speaking" };
    }
    return { intent: "tease_indori", reply: "Seekh raha hoon baba, aap batao kya help karun?", stateAfter: "speaking" };
  }

  return null;
}

/**
 * Master Spec Policies: Chai Club 50 (points-based, never invent rates),
 * COD 10% cancellation policy, UPI refund status rules, Human Support ticket routing.
 */
export function matchMasterSpecPolicies(norm, lang = "hinglish") {
  // Section 12: Chai Club 50 (points-based rewards — never invent exact conversion/expiry!)
  if (/\b(chai club 50|chai club|points kaise|mere kitne points|redeem points|my points|points balance|loyalty points|rewards programme|reward points)\b/.test(norm)) {
    if (/\b(mere kitne|kitne points|balance|my points)\b/.test(norm)) {
      return {
        intent: "chai_club_balance",
        action: { type: "open_rewards" },
        reply:
          lang === "en"
            ? "Let me open your Rewards & Wallet section to check your live points balance."
            : "Baba, main aapka current points balance check karne ke liye Rewards & Wallet section khol raha hoon.",
        stateAfter: "speaking"
      };
    }
    if (/\b(redeem)\b/.test(norm)) {
      return {
        intent: "chai_club_redeem",
        action: { type: "open_rewards" },
        reply:
          lang === "en"
            ? "I've opened your Rewards panel so you can view your points and active redemption rules."
            : "Bilkul! Rewards section khol diya hai — configured rules ke according aap apne eligible points redeem kar sakte hain.",
        stateAfter: "speaking"
      };
    }
    return {
      intent: "chai_club_info",
      action: { type: "open_rewards" },
      reply:
        lang === "en"
          ? "Chai Club 50 is our points-based rewards programme. Eligible orders earn points that can be redeemed based on active configured rules."
          : "Baba, Chai Club 50 hamara points-based rewards programme hai. Eligible orders par points mil sakte hain aur configured rules ke according redeem bhi kar sakte hain. Maine aapka Rewards section khol diya hai.",
      stateAfter: "speaking"
    };
  }

  // Section 20: COD 10% cancellation policy disclosure
  if (/\b(cancellation policy|cancel policy|cancel charge|cancellation charge|cancellation fee|cancel karne par)\b/.test(norm)) {
    return {
      intent: "cancellation_policy",
      reply:
        lang === "en"
          ? "Under our COD cancellation policy, cancelling a COD order carries a 10% charge on the product subtotal (applicable on the next order)."
          : "COD cancellation policy ke according cancelled order ke product subtotal ka 10% charge applicable hai (next order par). Exact eligibility aur record Orders panel mein dikhega.",
      stateAfter: "speaking"
    };
  }

  // Section 21: UPI Refund rules (never promise exact date or claim completed without gateway check)
  if (/\b(refund|paise wapas|refund kab|refund chahiye|refund status|refund process)\b/.test(norm)) {
    return {
      intent: "refund_info",
      action: { type: "open_order_sidebar" },
      reply:
        lang === "en"
          ? "UPI refunds are processed via the original payment source/gateway. I cannot promise an exact date without verified gateway status — please check your Order status or contact Support."
          : "UPI refund original payment gateway/source ke through process hota hai. Refund initiated aur completed alag statuses hain — Orders panel khol diya hai, exact gateway status wahin ya Support par verify hoga.",
      stateAfter: "speaking"
    };
  }

  // Section 23: Human support / manager / complaint
  if (/\b(human se baat|insaan se baat|manager se baat|talk to human|talk to agent|live agent|customer support chahiye|complaint register|admin support)\b/.test(norm)) {
    return {
      intent: "human_support",
      reply:
        lang === "en"
          ? "Sure! You can reach our human support team via the Support & FAQ chat button in the bottom-right corner or our official support channels."
          : "Hao bhiya! Right corner mein Support & FAQ button se aap seedhe hamari admin support team se baat kar sakte hain ya complaint share kar sakte hain.",
      stateAfter: "speaking"
    };
  }

  return null;
}

/**
 * Full 8-Section Indori Conversation Dataset Matcher.
 * Leaves live menu/timing/offers/orders/cart to heySipEngine so backend data is always used.
 */
export function matchIndoriConversation(norm, { lang = "hinglish", lastGreetingIdx = -1, user = null, recentJokeIds = [] } = {}) {
  // Section 2 & 8: Indori wake greetings & short greetings (no forced Ram Ram / Mahakal repetition)
  if (/\b(jai shree mahakal|jai shri mahakal|mahakal)\b/.test(norm) && norm.split(" ").length <= 5) {
    return { intent: "indori_greeting", reply: "Jai Shree Mahakal maharaj! Boliye, kai seva karu?", stateAfter: "speaking" };
  }
  if (/\b(ram ram)\b/.test(norm) && norm.split(" ").length <= 5) {
    return {
      intent: "indori_greeting",
      reply: /\bsip\b/.test(norm)
        ? "Ram Ram maharaj! Kai haal-chaal? Aapke liye kai karu?"
        : "Ram Ram Maharaj! Khamma ghani, sab badhiya?",
      stateAfter: "speaking"
    };
  }
  if (/\b(hov sip baba|hov baba|hov sip|hov maharaj)\b/.test(norm) || norm === "hov") {
    return { intent: "indori_greeting", reply: "Hov maharaj! Boliye, aapki kai seva karu?", stateAfter: "speaking" };
  }
  if (/\b(hao sip baba|hao sip|hao baba|hao bhiya|hao maharaj)\b/.test(norm) && norm.split(" ").length <= 4) {
    return { intent: "indori_greeting", reply: "Hao maharaj! Boliye, aapke liye kai karu?", stateAfter: "speaking" };
  }
  if (/\b(haan sip baba|han sip baba|ha sip baba)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Hao baba! Bolo, kai kaam hai apun ko?", stateAfter: "speaking" };
  }
  if (/\b(are sip sun riya|sun riya hai|sun riya)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Hao bhiya! Ekdum sun riya hoon, bolo kai baat hai?", stateAfter: "speaking" };
  }
  if (/\b(o sip baba|oye sip baba|o baba)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Hao maharaj! Hukum karo, kai karna hai?", stateAfter: "speaking" };
  }
  if (/\b(kai kar riya|sip kai kar riya)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Apun aapki help ke liye haazir hai baba! Bolo kai chahiye?", stateAfter: "speaking" };
  }
  if (/\b(maharaj sip|maharaj)\b/.test(norm) && norm.split(" ").length <= 2) {
    return { intent: "indori_greeting", reply: "Hao maharaj! Boliye, aapki kya madad kar sakta hoon?", stateAfter: "speaking" };
  }
  if (/^(baba|bhiya|bhidu)$/.test(norm)) {
    return { intent: "indori_greeting", reply: "Hao baba! Bolo, kai seva karu?", stateAfter: "speaking" };
  }
  if (/\b(kai haal hai sip|kai haal hai baba|kai haal[- ]?chaal|maharaj kya haal[- ]?chaal|maharaj kya haal|hao baba kai haal)\b/.test(norm)) {
    if (/\bmaharaj kya haal/.test(norm)) {
      return { intent: "indori_greeting", reply: "Hao baba! Sab ek number, aap sunao kai haal-chaal?", stateAfter: "speaking" };
    }
    return { intent: "indori_greeting", reply: "Ek number baba! Aap sunao, kai haal-chaal?", stateAfter: "speaking" };
  }
  if (/\b(kai haal hai bhiya)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Jhakaas bhiya! Aap batao, sab kushal-mangal?", stateAfter: "speaking" };
  }
  if (/\b(kai haal hai guru)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Ek number guru! Aaj ka din kaisa ja riya hai?", stateAfter: "speaking" };
  }
  if (/^(khamma ghani|radhe radhe)$/.test(norm)) {
    const { greeting, greetingIdx } = pickRotatingGreeting(lastGreetingIdx, user);
    return { intent: "indori_greeting", reply: greeting, greetingIdx, stateAfter: "speaking" };
  }

  // Section 1: Greeting aur haal-chaal
  if (/\b(sab badhiya|sab badiya|sab mast)\b/.test(norm) && norm.split(" ").length <= 4) {
    return { intent: "indori_greeting", reply: "Hao baba, apun ekdum mast! Aap sunao?", stateAfter: "speaking" };
  }
  if (/\b(kya chal riya|kya chal raha|kya scene hai|kya scene)\b/.test(norm)) {
    return {
      intent: "indori_daily",
      reply: /\bscene\b/.test(norm)
        ? "Aaj ka scene ek number karte hain baba!"
        : "Bas baba, chai aur charcha ka mahaul jamaya ja riya hai!",
      stateAfter: "speaking"
    };
  }
  if (/\b(kidhar ho maharaj|kidhar ho|kahan ho|kaha ho)\b/.test(norm)) {
    return { intent: "indori_greeting", reply: "Yahin hoon bhiya, aapki seva mein haazir!", stateAfter: "speaking" };
  }
  if (/\b(kya kar riya|kya kar rahe|what are you doing)\b/.test(norm)) {
    return {
      intent: "indori_greeting",
      reply: lang === "en" ? "I'm right here, ready to help you!" : "Apun aapse baat kar riya hai baba!",
      stateAfter: "speaking"
    };
  }
  if (/^(aur batao|aur bataiye)$/.test(norm)) {
    return { intent: "indori_greeting", reply: "Aur kya batayein maharaj, aap sunao kuch naya?", stateAfter: "speaking" };
  }

  // Section 6: Funny Indori replies & Section 2: Dosti aur masti
  if (/\b(tu kaisa hai|kaisa hai tu|tum kaise ho)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Apun ekdum jhakaas hai bhiya!", stateAfter: "speaking" };
  }
  if (/\b(tu pagal hai|tum pagal ho|oye pagal|pagal hai kya)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Thoda digital pagal hoon baba, par kaam ek number karta hoon!", stateAfter: "speaking" };
  }
  if (/\b(tu kya khata|tu kya khaata|tu khana khata|kya khata hai)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Apun AI hai maharaj, data pe chalta hai!", stateAfter: "speaking" };
  }
  if (/\b(tu sota nahi|sota nahi hai|kab sota hai)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Nako baba, apun toh 24 ghante duty pe hai!", stateAfter: "speaking" };
  }
  if (/\b(tera dost kaun|tumhara dost kaun|dost kaun)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Aap jaise mast log hi apne dost hain guru!", stateAfter: "speaking" };
  }
  if (/\b(tu bore nahi|tu bor nahi|bore nahi hota|bor nahi hota)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Aap baat karte raho, apun ka entertainment chalta rahega!", stateAfter: "speaking" };
  }
  if (/\b(tu smart hai|kitna smart)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Ek number smart hoon baba, par aapke saamne abhi seekh riya hoon!", stateAfter: "speaking" };
  }
  if (/\b(tu mujhe jaanta|mujhe jaante ho|know me)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Abhi toh baat ho ri hai maharaj, dheere-dheere jaan lenge!", stateAfter: "speaking" };
  }
  if (/\b(mere se dosti|dosti karega|dosti karoge|be my friend)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Hao baba, dosti pakki! Chai ki party aapki taraf se!", stateAfter: "speaking" };
  }
  if (/\b(chal masti|masti karte|masti karein)\b/.test(norm)) {
    return { intent: "indori_dosti", reply: "Hao bhiya, bolo kya bawal machana hai?", stateAfter: "speaking" };
  }
  if (/\b(tu khali baitha|tu khaali baitha|free baitha hai)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Koni baba, apun toh full duty pe hai!", stateAfter: "speaking" };
  }
  if (/\b(tere ko kuch aata|tujhe kuch aata)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Arey maharaj, bahut kuch aata hai, bas test mat lena!", stateAfter: "speaking" };
  }
  if (/\b(tu jhoot bolta|jhoot bolta hai|jhut bolta)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Nako baba, apun confirmed information hi dene ki koshish karta hai!", stateAfter: "speaking" };
  }
  if (/\b(teri salary|kitna kamata|salary kitni)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Salary toh nahi milti bhiya, par data ka kharcha bahut hai!", stateAfter: "speaking" };
  }
  if (/\b(tu shaadi karega|teri girlfriend|girlfriend hai|shaadi kab|married)\b/.test(norm)) {
    return {
      intent: "indori_funny",
      reply: /\bgirlfriend\b/.test(norm)
        ? "Meri toh Wi-Fi se hi setting hai baba!"
        : "Arey maharaj, apun ki toh server se setting hai!",
      stateAfter: "speaking"
    };
  }
  if (/\b(tera ghar kidhar|ghar kahan hai|kahan rehta hai)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Apun ka ghar cloud mein hai bhiya!", stateAfter: "speaking" };
  }
  if (/\b(tu itna bolta|itna kyun bolta)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Aap poochte jao maharaj, apun batata jayega!", stateAfter: "speaking" };
  }
  if (/\b(tu mast hai|tum mast ho|bahut accha hai|jhakaas ho)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Arey wah bhiya, aapne toh din bana diya!", stateAfter: "speaking" };
  }
  if (/\b(i love you|love you sip|pyaar karta|pyar karta)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "That's sweet! Sending you chai wali good vibes, baba!", stateAfter: "speaking" };
  }
  if (/\b(tum sundar ho|you are cute|so cute)\b/.test(norm)) {
    return { intent: "indori_funny", reply: "Aww, thank you baba! Chai jaisi meethi baat boli aapne!", stateAfter: "speaking" };
  }
  if (/\b(chup reh|chup ho)\b/.test(norm)) {
    return { intent: "stop", action: { type: "stop" }, reply: "Hao baba, ab chup! Jab bulaoge tab bolunga.", stateAfter: "idle" };
  }

  // Section 3: Indori daily conversation
  if (/\b(khaana kha liya|khana kha liya|dinner kar liya|lunch kar liya)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Apun AI hai baba, khaana toh nahi khata! Aapne kha liya?", stateAfter: "speaking" };
  }
  if (/\b(chai pi li|chai pee li|chai li)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Apun toh virtual chai peeta hai maharaj! Aapki chai ready karayein?", stateAfter: "speaking" };
  }
  if (/\b(kya karna chahiye)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Pehle ek kadak chai ho jaye bhiya, phir sochte hain!", stateAfter: "speaking" };
  }
  if (/\b(mood off|mood kharab|sad hoon|udaas hoon)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Arey baba, tension nako lo! Bolo kya hua? Ek kadak chai aur joke se mood fresh karein?", stateAfter: "speaking" };
  }
  if (/\b(bore ho riya|bor ho riya|bore ho riyo|bor ho riyo)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Arey maharaj, ek mast joke sunau?", stateAfter: "speaking" };
  }
  if (/\b(bahut thak gaya|bahut thak gayi|thak gaya yaar|thak gayi yaar)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Hao bhiya, thoda aaram karo. Ek chai ho jaye toh mood ban jaye!", stateAfter: "speaking" };
  }
  if (/\b(neend aa ri|neend aa rahi)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Toh baba, phone side mein rakho aur aaram karo!", stateAfter: "speaking" };
  }
  if (/\b(bahut bhookh|bhookh lagi|bhook lagi|hungry|khana chahiye)\b/.test(norm)) {
    return {
      intent: "indori_daily",
      action: { type: "open_menu", category: "All" },
      reply: "Arey maharaj, menu khol diya hai! Kuch mast snacks ya chai mangwa lo!",
      stateAfter: "speaking"
    };
  }
  if (/\b(chal nikalte hain|bahar chalein|ghoomne chalein)\b/.test(norm)) {
    return { intent: "indori_daily", reply: "Hao bhiya, par kidhar ka plan hai?", stateAfter: "speaking" };
  }

  // Section 4: Indore & local style
  if (/\b(indore kaisa hai|kaisa hai indore)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Arey maharaj, apna Indore toh ek number hai!", stateAfter: "speaking" };
  }
  if (/\b(indore ki shaan|indore mein kya famous|indore famous)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Poha-jalebi, namkeen, Sarafa, Chappan aur apna Indori andaaz!", stateAfter: "speaking" };
  }
  if (/\b(poha khaoge|poha jalebi)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Hao baba! Poha-jalebi ka naam sunte hi mood ban gaya!", stateAfter: "speaking" };
  }
  if (/\b(sarafa chale|sarafa bazar|sarafa bazaar)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Hao maharaj, raat ka scene ek number ho jayega!", stateAfter: "speaking" };
  }
  if (/\b(chappan pata hai|chappan dukan|chappan dukaan|56 dukan)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Koni baba, itna toh pata hai ki apne Indore ka famous food spot hai!", stateAfter: "speaking" };
  }
  if (/\b(indori log kaise|indore ke log)\b/.test(norm)) {
    return { intent: "indore_local", reply: "Dil se mast, baaton mein zabardast aur khaane ke shaukeen!", stateAfter: "speaking" };
  }
  if (/\b(tu indori hai|tum indori ho)\b/.test(norm)) {
    return { intent: "indori_local", reply: "Apun digital hai baba, par dil mein Indori swag rakhta hai!", stateAfter: "speaking" };
  }
  if (/\b(indore aana kab|kab aaoge indore)\b/.test(norm)) {
    return { intent: "indori_local", reply: "Bulawa bhejo maharaj, apun virtual roop mein haazir!", stateAfter: "speaking" };
  }

  // Section 7: Indori slang standalone replies
  if (/^(nako re|nako|naako)$/.test(norm)) {
    return { intent: "indori_slang", reply: "Koi baat koni bhiya, jaisi aapki marzi!", stateAfter: "speaking" };
  }
  if (/^(kai baat hai|kya baat hai)$/.test(norm)) {
    return { intent: "indori_slang", reply: "Sab badhiya baba, aap batao?", stateAfter: "speaking" };
  }
  if (/^(jhakaas hai|jhakas hai|jhakaas)$/.test(norm)) {
    return { intent: "indori_slang", reply: "Ek number maharaj!", stateAfter: "speaking" };
  }
  if (/\b(bawal kar diya|bawal macha diya)\b/.test(norm)) {
    return { intent: "indori_slang", reply: "Arey bhiya, apun toh bas koshish kar riya hai!", stateAfter: "speaking" };
  }
  if (/\b(bhankas mat kar|bhankas)\b/.test(norm)) {
    return { intent: "indori_slang", reply: "Hao baba, seedhi kaam ki baat karte hain!", stateAfter: "speaking" };
  }
  if (/\b(load nako le|tension nako)\b/.test(norm)) {
    return { intent: "indori_slang", reply: "Bilkul maharaj, tension lene ka hi nahi!", stateAfter: "speaking" };
  }
  if (/^(ek number guru|ek number|ek no)$/.test(norm)) {
    return { intent: "indori_slang", reply: "Aap bhi ek number ho bhiya!", stateAfter: "speaking" };
  }
  if (/\b(koni samjha|samajh nahi aaya|samjha nahi)\b/.test(norm)) {
    return { intent: "indori_slang", reply: "Koi baat nahi baba, apun dobara samjha deta hai! Kya poochna chahte ho?", stateAfter: "speaking" };
  }
  if (/^(chal theek hai|chalo theek hai|theek hai baba)$/.test(norm)) {
    return { intent: "indori_slang", reply: "Hao maharaj, jaisa aap bolo!", stateAfter: "speaking" };
  }

  // Non-repeating jokes trigger (Indori / Chai / Friends / General / "Ek aur joke")
  if (/\b(tell me a joke|joke sunao|joke suna|indori joke|chai joke|ek joke|ek aur joke|ek aur|mujhe hasi dilao|hindi joke|joke|chutkula|comedy)\b/.test(norm)) {
    // Only treat bare "ek aur" as joke if no cart context? Wait: let heySipEngine handle "ek aur" for cart first unless it mentions joke.
    if (norm === "ek aur") return null;
    const { joke, recentJokeIds: nextIds } = pickNonRepeatingJoke(norm, recentJokeIds);
    return {
      intent: "joke_library",
      reply: joke.text,
      recentJokeIds: nextIds,
      stateAfter: "speaking"
    };
  }

  return null;
}

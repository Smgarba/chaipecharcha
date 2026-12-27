import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from "lucide-react";

const TOUR_STORAGE_KEY = "chuskify_onboarding_done_v1";

export function isOnboardingDone() {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === "1";
  } catch {
    return true;
  }
}

export function markOnboardingDone() {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
  } catch {
    // ignore
  }
}

const TOUR_STEPS = [
  {
    title: "Welcome to Chuskify",
    body: "Late-night chai, sandwiches, combos aur snacks — sab seedha aapke doorstep par. Press Ctrl + K anytime for instant search & shortcuts."
  },
  {
    title: "Smart Menu Filters",
    body: "Menu me category chips ke saath ab Under ₹20, Under ₹50, Under ₹100 aur price sort filters se turant apna snack dhoondho."
  },
  {
    title: "First 20 Offer & Wallet",
    body: "Pehle 20 unique registrations ko FIRST20 coupon milta hai (₹99+ par FREE delivery). Apne Wallet me coins aur rewards track karo."
  },
  {
    title: "Logged-In Devices Security",
    body: "Wallet open karke 'Logged-In Devices' section me dekh sakte ho aapka account kis device par login hai, aur unknown device se 1-click logout kar sakte ho."
  },
  {
    title: "Voice Ordering — Hey Sip",
    body: "Bas bolo 'Hey Sip' ya niche mic button dabao — haath free rakhke chai, order status aur menu poochho."
  }
];

export function OnboardingTour({ open, onClose }) {
  const [step, setStep] = useState(0);
  if (!open) return null;

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  const finish = () => {
    markOnboardingDone();
    setStep(0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/65 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/45 bg-[#0D0D10] p-5 text-[#F5F0E6] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Guided Tour · Step {step + 1} of {TOUR_STEPS.length}
              </p>
              <h3 className="font-display text-base font-bold text-[#F5F0E6]">{current.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={finish}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-amber-300"
            aria-label="Skip tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-stone-300">{current.body}</p>
        <div className="mt-4 flex items-center gap-1.5">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition ${
                idx <= step ? "bg-amber-400" : "bg-stone-800"
              }`}
            />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (step === 0 ? finish() : setStep((s) => s - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-700 px-3 py-2 text-xs font-semibold text-stone-300 hover:bg-stone-900"
          >
            {step === 0 ? (
              "Skip Tour"
            ) : (
              <>
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400"
          >
            {isLast ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Got It!
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

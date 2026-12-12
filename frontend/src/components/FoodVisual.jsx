function FoodVisual({ visualKey, className = "h-36 w-full" }) {
  switch (visualKey) {
    case "flask-chai":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-950 via-stone-900 to-amber-900 text-amber-200 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <rect x="64" y="22" width="52" height="76" rx="10" stroke="currentColor" strokeWidth="2.5" fill="rgba(245,158,11,0.12)" />
            <rect x="74" y="12" width="32" height="10" rx="3" fill="currentColor" />
            <path d="M64 46H116" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 4" />
            <circle cx="90" cy="68" r="10" stroke="currentColor" strokeWidth="2" />
            <path d="M126 74H142L139 96H129L126 74Z" stroke="currentColor" strokeWidth="2" fill="rgba(245,158,11,0.18)" />
          </svg>
        </div>;
    case "bun-maska":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-100 via-orange-50 to-amber-200 text-amber-900 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M40 72C40 46 62 32 90 32C118 32 140 46 140 72H40Z" fill="#D97706" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.5" />
            <rect x="44" y="72" width="92" height="16" rx="6" fill="#FDE68A" stroke="currentColor" strokeWidth="2.2" />
            <path d="M68 54L78 48M95 50L106 46M83 62L96 58" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>;
    case "indori-poha":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-yellow-50 via-amber-100 to-lime-50 text-amber-950 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M38 64H142C138 88 118 100 90 100C62 100 42 88 38 64Z" fill="#F59E0B" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.5" />
            <circle cx="72" cy="56" r="5" fill="#D97706" />
            <circle cx="92" cy="52" r="6" fill="#B45309" />
            <circle cx="110" cy="57" r="4.5" fill="#DC2626" />
            <path d="M58 60C70 46 112 46 124 60" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>;
    case "tadka-maggi":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-orange-950 via-stone-900 to-red-950 text-amber-300 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M44 60H136C132 86 114 98 90 98C66 98 48 86 44 60Z" fill="rgba(251,191,36,0.16)" stroke="currentColor" strokeWidth="2.5" />
            <path d="M56 54C66 44 76 62 86 52C96 42 106 62 118 50" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M62 42C70 34 80 48 92 38C104 28 114 44 122 36" stroke="#F87171" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>;
    case "cold-coffee":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-stone-900 via-amber-950 to-stone-800 text-amber-200 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <rect x="68" y="28" width="44" height="72" rx="8" fill="rgba(217,119,6,0.22)" stroke="currentColor" strokeWidth="2.4" />
            <path d="M90 12L98 56" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="76" y="42" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <rect x="92" y="54" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </div>;
    case "samosa-duo":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-50 via-orange-100 to-yellow-50 text-amber-900 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M52 88L78 36L104 88H52Z" fill="#D97706" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M84 88L110 42L134 88H84Z" fill="#B45309" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </div>;
    case "charcha-combo":
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-stone-950 via-amber-950 to-stone-900 text-amber-300 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M48 48H84L79 88H53L48 48Z" fill="rgba(245,158,11,0.2)" stroke="currentColor" strokeWidth="2.2" />
            <path d="M96 48H132L127 88H101L96 48Z" fill="rgba(245,158,11,0.2)" stroke="currentColor" strokeWidth="2.2" />
            <path d="M62 34C60 26 68 22 65 16M114 34C112 26 120 22 117 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>;
    default:
      return <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-900 via-stone-900 to-orange-950 text-amber-200 ${className}`}>
          <svg viewBox="0 0 180 120" className="h-28 w-44" fill="none">
            <path d="M60 44H120L112 94H68L60 44Z" fill="rgba(245,158,11,0.22)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M64 62H116" stroke="currentColor" strokeWidth="1.8" />
            <path d="M82 32C78 24 88 20 84 12M100 32C96 24 106 20 102 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>;
  }
}
export {
  FoodVisual
};

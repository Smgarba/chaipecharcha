function BrandLogo({ className = "h-8 w-8" }) {
  return <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
      {
    /* Minimalist Kulhad cup base + idea steam spark in single currentColor */
  }
      <path
    d="M9 17.5C9 16.6716 9.67157 16 10.5 16H27.5C28.3284 16 29 16.6716 29 17.5L26.6 31.2C26.35 32.65 25.1 33.7 23.62 33.7H14.38C12.9 33.7 11.65 32.65 11.4 31.2L9 17.5Z"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinejoin="round"
  />
      <path
    d="M28.3 20H30.5C32.433 20 34 21.567 34 23.5C34 25.433 32.433 27 30.5 27H27.4"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
  />
      <path
    d="M15 12.2C14.2 10.2 16.3 8.8 15.5 6.8"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
  />
      <path
    d="M20.5 12.5L22 9.5L24.5 8.5L22 7.5L20.5 4.5L19 7.5L16.5 8.5L19 9.5L20.5 12.5Z"
    fill="currentColor"
  />
      <path d="M12.5 22.5H25.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>;
}
function BrandedLoader({ label = "Brewing Tapri Hub..." }) {
  return <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div className="animate-steam text-amber-700 dark:text-amber-400">
        <BrandLogo className="h-12 w-12" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          CHAI PE CHARCHA — POWERED BY ITN
        </p>
        <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
      </div>
    </div>;
}
export {
  BrandLogo,
  BrandedLoader
};

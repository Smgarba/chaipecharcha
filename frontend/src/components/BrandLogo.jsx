function BrandLogo({ className = "h-8 w-8", variant = "auto", alt = "Chuskify" }) {
  if (variant === "dark") {
    return (
      <img
        src="/assets/chuskify/logo-mark-dark.png"
        alt={alt}
        className={`object-contain select-none ${className}`}
        draggable="false"
      />
    );
  }
  if (variant === "light") {
    return (
      <img
        src="/assets/chuskify/logo-mark.png"
        alt={alt}
        className={`object-contain select-none ${className}`}
        draggable="false"
      />
    );
  }
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${className}`}>
      <img
        src="/assets/chuskify/logo-mark.png"
        alt={alt}
        className="h-full w-full object-contain select-none dark:hidden"
        draggable="false"
      />
      <img
        src="/assets/chuskify/logo-mark-dark.png"
        alt={alt}
        className="hidden h-full w-full object-contain select-none dark:block"
        draggable="false"
      />
    </span>
  );
}

function ChuskifyWordmark({ className = "h-8 w-auto", variant = "auto", alt = "Chuskify" }) {
  if (variant === "dark") {
    return (
      <img
        src="/assets/chuskify/logo-dark.png"
        alt={alt}
        className={`object-contain select-none ${className}`}
        draggable="false"
      />
    );
  }
  if (variant === "light") {
    return (
      <img
        src="/assets/chuskify/logo.png"
        alt={alt}
        className={`object-contain select-none ${className}`}
        draggable="false"
      />
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center">
      <img
        src="/assets/chuskify/logo.png"
        alt={alt}
        className={`object-contain select-none dark:hidden ${className}`}
        draggable="false"
      />
      <img
        src="/assets/chuskify/logo-dark.png"
        alt={alt}
        className={`hidden object-contain select-none dark:block ${className}`}
        draggable="false"
      />
    </span>
  );
}

function BrandedLoader({ label = "Brewing Chuskify..." }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div className="animate-pulse">
        <ChuskifyWordmark className="h-10 w-auto sm:h-12" />
      </div>
      <p className="text-sm font-medium text-stone-500 dark:text-stone-400">{label}</p>
    </div>
  );
}

export { BrandLogo, BrandedLoader, ChuskifyWordmark };

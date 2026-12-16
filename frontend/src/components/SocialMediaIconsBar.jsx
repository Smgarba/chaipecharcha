import { Globe } from "lucide-react";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";

function safeExternalUrl(rawUrl) {
  const str = String(rawUrl || "").trim();
  if (!str || /^(javascript|data|vbscript|file):/i.test(str)) return "";
  const candidate = /^https?:\/\//i.test(str) ? str : str.includes(".") ? `https://${str}` : "";
  if (!candidate) return "";
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname.includes(".")) {
      return parsed.toString();
    }
  } catch {
  }
  return "";
}

function SocialPlatformIcon({ platform, className = "h-4 w-4" }) {
  switch (platform) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V11H7.8v3h2.6v8h3.1z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6A12 12 0 0 0 12 24c6.6 0 12-5.4 12-12 0-3.2-1.3-6.2-3.5-8.5zM12 21.8c-1.8 0-3.6-.5-5.2-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 21.8 12c0 5.4-4.4 9.8-9.8 9.8zm5.4-7.4c-.3-.2-1.8-.9-2-.9-.3-.1-.5-.2-.7.2-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-1.6-.8-2.7-1.5-3.8-3.3-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5-.1-.2-.7-1.6-.9-2.2-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 1.8.8 2.5.9 3.4.7.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4z" />
        </svg>
      );
    case "twitter":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M18.2 2.25h3.3l-7.2 8.23L22.8 21.75h-6.6l-5.2-6.77-5.9 6.77H1.8l7.7-8.8L1.3 2.25h6.8l4.7 6.18 5.4-6.18zm-1.2 17.5h1.8L7.2 4.1H5.2l11.8 15.65z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12a7 7 0 1 1-2.5-5.35M15.5 11.5c0-2-1.5-3.5-3.5-3.5s-3.5 1.5-3.5 3.5S10 15 12 15c1.7 0 3.2-1 3.5-2.7.2-1.2.2-2.3.1-3.3" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M21.9 3.6a1.2 1.2 0 0 0-1.3-.2L2.6 10.6a1.1 1.1 0 0 0 .1 2.1l4.5 1.5 1.7 5.2a1 1 0 0 0 1.7.4l2.5-2.5 4.9 3.6a1.2 1.2 0 0 0 1.9-.7l2.5-15.4a1.2 1.2 0 0 0-.5-1.2zM9.2 14.3l8.6-5.7-6.8 6.8-.3 2.8-1.5-3.9z" />
        </svg>
      );
    default:
      return <Globe className={className} />;
  }
}

function SocialMediaIconsBar({ variant = "footer", testId = "social-links-bar" }) {
  const { storeSettings } = useStoreBootstrap();
  const socialLinks = (Array.isArray(storeSettings?.socialLinks) ? storeSettings.socialLinks : [])
    .map((item) => ({
      ...item,
      safeUrl: safeExternalUrl(item?.url)
    }))
    .filter((item) => Boolean(item.safeUrl));

  if (socialLinks.length === 0) return null;

  if (variant === "hero") {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1" data-testid={testId}>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
          Follow Us:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {socialLinks.map((soc) => (
            <a
              key={soc.id || `${soc.platform}-${soc.safeUrl}`}
              href={soc.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={soc.label || soc.platform}
              title={soc.label || soc.platform}
              className="inline-flex h-10 min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-300/35 bg-black/35 px-2.5 text-amber-200 backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-500 hover:text-stone-950 active:scale-95"
            >
              <SocialPlatformIcon platform={soc.platform} className="h-4 w-4 shrink-0" />
              <span className="hidden text-[11px] font-semibold sm:inline">{soc.label || soc.platform}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pt-2">
      <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-widest text-stone-400">
        Follow Chai Pe Charcha
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-start" data-testid={testId}>
        {socialLinks.map((soc) => (
          <a
            key={soc.id || `${soc.platform}-${soc.safeUrl}`}
            href={soc.safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={soc.label || soc.platform}
            title={soc.label || soc.platform}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-stone-800 bg-stone-900 text-amber-300 transition hover:-translate-y-0.5 hover:border-amber-500/70 hover:bg-amber-500 hover:text-stone-950 active:scale-95 md:h-9 md:w-9"
          >
            <SocialPlatformIcon platform={soc.platform} className="h-4 w-4" />
          </a>
        ))}
      </div>
    </div>
  );
}

export { SocialMediaIconsBar, SocialPlatformIcon, safeExternalUrl };

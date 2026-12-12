import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
function TapriStoriesSection({ onOpenReferralModal }) {
  const { banners } = useStoreBootstrap();
  if (!banners || banners.length === 0) return null;
  return <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-4 md:grid-cols-2">
        {banners.map((banner) => <div
    key={banner.id}
    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
  >
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                {banner.badgeText}
              </span>
              <h3 className="mt-1 font-display text-xl font-bold text-stone-900 dark:text-stone-100">
                {banner.title}
              </h3>
              <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">{banner.subtitle}</p>
            </div>
            <div className="mt-4">
              {banner.ctaRoute === "#refer-earn" ? <button
    type="button"
    onClick={onOpenReferralModal}
    className="btn-3d-bevel inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
  >
                  <Sparkles className="h-3.5 w-3.5" />
                  {banner.ctaLabel}
                </button> : <Link
    to={banner.ctaRoute}
    className="btn-3d-bevel inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
                  {banner.ctaLabel}
                </Link>}
            </div>
          </div>)}
      </div>
    </section>;
}
export {
  TapriStoriesSection
};

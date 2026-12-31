import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Users
} from "lucide-react";
import { FAQS } from "../components/FloatingSupportChat.jsx";
import { HelpSupportSection } from "../components/HelpSupportSection.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { TapriStoriesSection } from "../components/TapriStoriesSection.jsx";
import { MenuCinematicShowcase } from "../components/menu/MenuCinematicShowcase.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { withMediaSize } from "../utils/menuHelpers.js";
import heroKulhadChaiImg from "../assets/images/hero_kulhad_chai_1796997193832.jpg";
import heroBunMaskaComboImg from "../assets/images/hero_bun_maska_combo_1796997193591.jpg";
import heroCharchaHubImg from "../assets/images/hero_charcha_hub_1796997196184.jpg";

const HERO_SLIDE_FALLBACK_IMAGES = {
  sld_1: heroBunMaskaComboImg,
  sld_2: heroKulhadChaiImg,
  sld_3: heroCharchaHubImg,
  "charcha-combo": heroBunMaskaComboImg,
  "kulhad-chai": heroKulhadChaiImg,
  "flask-chai": heroCharchaHubImg
};

function useAnimatedCount(targetValue, initialDisplay = 0, durationMs = 750) {
  const [displayValue, setDisplayValue] = useState(initialDisplay);
  const currentRef = useRef(initialDisplay);
  useEffect(() => {
    const end = Math.max(0, Number(targetValue) || 0);
    const start = currentRef.current;
    if (start === end) return;
    let rafId = 0;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(start + (end - start) * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targetValue, durationMs]);
  return displayValue;
}

function CustomerStorefront({
  cart = [],
  favoriteIds = [],
  onToggleFavorite,
  onAddLine,
  onUpdateQty,
  onOpenDetail,
  onOpenReferral
}) {
  const {
    loading: bootstrapLoading,
    storeSettings,
    festivalTheme,
    festivalStyles,
    menuItems,
    heroSlides,
    userStats
  } = useStoreBootstrap();

  const [slideIdx, setSlideIdx] = useState(0);
  const [liveSeedBase] = useState(() => 205 + Math.floor(Math.random() * 45));
  const [liveTickBoost, setLiveTickBoost] = useState(0);
  const [countFlash, setCountFlash] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const step = Math.random() > 0.45 ? 1 : 2;
      setLiveTickBoost((prev) => prev + step);
      setCountFlash(true);
      setTimeout(() => setCountFlash(false), 450);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const targetActiveUsers = liveSeedBase + liveTickBoost + (userStats?.activeUsersNow || 1);
  const animatedActiveUsers = useAnimatedCount(targetActiveUsers, 180, 900);
  const animatedTotalUsers = useAnimatedCount(userStats?.totalUsers ?? 0, 0, 700);

  const activeSlides = useMemo(() => {
    const filtered = heroSlides.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder);
    return filtered.length > 0
      ? filtered
      : [
          {
            id: "fallback-slide",
            title: "Kadak Kulhad Chai Delivered Till 4 AM",
            subtitle:
              "Steaming Indori adrak chai & charcoal bun maska across Vijay Nagar, Bhawarkuan & Sarafa.",
            badgeText: "10 PM – 4 AM LIVE KITCHEN",
            ctaLabel: "Order Chai Now",
            ctaRoute: "#menu-catalog",
            visualTheme: "kulhad-chai",
            imageUrl: heroKulhadChaiImg
          }
        ];
  }, [heroSlides]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const t = setInterval(() => {
      setSlideIdx((p) => (p + 1) % activeSlides.length);
    }, 6000);
    return () => clearInterval(t);
  }, [activeSlides.length]);

  const currentSlide = activeSlides[slideIdx] || activeSlides[0];
  const currentSlidePhoto =
    currentSlide.imageUrl ||
    HERO_SLIDE_FALLBACK_IMAGES[currentSlide.id] ||
    HERO_SLIDE_FALLBACK_IMAGES[currentSlide.visualTheme] ||
    heroKulhadChaiImg;
  const isChristmasTheme =
    festivalTheme.presetKey === "christmas" || festivalTheme.accentTone === "christmas";
  const isNewYear2027Theme =
    festivalTheme.presetKey === "newyear2027" || festivalTheme.accentTone === "newyear2027";

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden ${
        festivalStyles.pageCanvas || "bg-[#09090B] text-[#F5F0E6]"
      }`}
    >
      <SeoHead
        title="Chuskify | Late-Night Chai Indore & Collaboration Hub"
        description="Order hot kulhad chai, charcoal bun maska & Indori poha across Indore (10 PM – 4 AM) or collaborate on projects at Charcha Hub. Sirf Charcha Nahi, Ab Kuch Karna Hai!"
        keywords="late night chai indore, chai delivery vijay nagar, bhawarkuan midnight chai, sarafa poha, chuskify"
        canonicalPath="/"
        schema={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "FoodEstablishment",
              name: "Chuskify",
              description:
                "Late-night kulhad chai & Indori snacks delivered 10 PM – 4 AM in Indore, paired with an open idea-to-execution hub.",
              servesCuisine: ["Indian", "Tea", "Indori Street Food", "Late-Night Snacks"],
              priceRange: "₹",
              areaServed: storeSettings.serviceAreas,
              hasMenu: "https://www.chuskify.live/menu"
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.a
                }
              }))
            }
          ]
        }}
      />
      <h1 className="sr-only">Chuskify — Late-Night Kulhad Chai &amp; Indori Snacks Delivery in Indore</h1>

      {festivalTheme.presetKey !== "default" && (
        <div className={`px-4 py-2 text-center text-xs font-medium ${festivalStyles.bannerBar}`}>
          {festivalTheme.motifLabel ? `${festivalTheme.motifLabel} · ` : ""}
          {festivalTheme.taglineBanner}
        </div>
      )}

      {isChristmasTheme && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {[
            { left: "5%", size: 5, duration: "13s", delay: "0s" },
            { left: "18%", size: 6, duration: "16s", delay: "-5s" },
            { left: "33%", size: 4, duration: "12s", delay: "-2s" },
            { left: "48%", size: 7, duration: "17s", delay: "-8s" },
            { left: "64%", size: 5, duration: "14s", delay: "-3s" },
            { left: "78%", size: 6, duration: "15s", delay: "-7s" },
            { left: "92%", size: 4, duration: "11.5s", delay: "-4s" }
          ].map((f, i) => (
            <span
              key={i}
              className="chuskify-snowflake"
              style={{
                left: f.left,
                width: `${f.size}px`,
                height: `${f.size}px`,
                animationDuration: f.duration,
                animationDelay: f.delay
              }}
            />
          ))}
        </div>
      )}

      {isNewYear2027Theme && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {[
            { left: "7%", top: "14%", size: 4 },
            { left: "21%", top: "28%", size: 3 },
            { left: "36%", top: "11%", size: 5 },
            { left: "54%", top: "22%", size: 3 },
            { left: "69%", top: "16%", size: 4 },
            { left: "83%", top: "30%", size: 5 },
            { left: "93%", top: "12%", size: 3 },
            { left: "14%", top: "68%", size: 4 },
            { left: "88%", top: "74%", size: 4 }
          ].map((s, i) => (
            <span
              key={i}
              className="absolute animate-pulse rounded-full bg-amber-300/70 shadow-[0_0_12px_rgba(252,211,77,0.75)]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: `${i * 0.35}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Clean Image-Only Hero Slider with Single Compact Left Button */}
      <section className="relative z-10 mx-auto max-w-7xl px-3.5 pt-3.5 sm:px-6 sm:pt-4">
        <div className={`relative overflow-hidden rounded-2xl sm:rounded-3xl ${festivalStyles.heroBackdrop}`}>
          {isChristmasTheme && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-emerald-500 via-amber-300 to-rose-400"
            />
          )}
          {isNewYear2027Theme && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-amber-300 via-yellow-100 to-emerald-400"
            />
          )}

          <div
            className={`relative aspect-[16/8] w-full overflow-hidden sm:aspect-[24/9] lg:max-h-[340px] ${
              isNewYear2027Theme ? "bg-[#090F28]" : "bg-[#0D0D10]"
            }`}
          >
            <img
              src={withMediaSize(currentSlidePhoto, 1440, 82)}
              alt={currentSlide.title || "Chuskify featured slide"}
              width={1440}
              height={540}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-opacity duration-500"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/50 via-black/10 to-transparent"
            />

            <div className="absolute bottom-3 left-3 z-10 sm:bottom-5 sm:left-6">
              {String(currentSlide.ctaRoute || "#menu-catalog").startsWith("#") ? (
                <a
                  href={currentSlide.ctaRoute || "#menu-catalog"}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap shadow-lg transition ${festivalStyles.primaryBtn}`}
                >
                  <span>{currentSlide.ctaLabel || "Order Now"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link
                  to={currentSlide.ctaRoute}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap shadow-lg transition ${festivalStyles.primaryBtn}`}
                >
                  <span>{currentSlide.ctaLabel || "Order Now"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {activeSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p - 1 + activeSlides.length) % activeSlides.length)}
                  aria-label="Previous slide"
                  className="absolute top-1/2 left-2.5 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:left-4 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p + 1) % activeSlides.length)}
                  aria-label="Next slide"
                  className="absolute top-1/2 right-2.5 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-[#F5F0E6] backdrop-blur-xs transition hover:bg-[#D4AF37] hover:text-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] sm:right-4 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                <div className="absolute right-4 bottom-4 z-10 flex items-center gap-1.5 sm:right-8 sm:bottom-8">
                  {activeSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setSlideIdx(idx)}
                      className="flex min-h-[28px] items-center px-0.5"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all ${
                          idx === slideIdx
                            ? "w-7 bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.75)]"
                            : "w-2 bg-[#F5F0E6]/45 hover:bg-[#F0CA65]/90"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live Active Users Bar */}
        <div
          className={`mt-3.5 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3.5 sm:mt-4 sm:px-6 sm:py-4 ${
            festivalStyles.activeUsersBar ||
            "border border-[#D4AF37]/25 bg-[#111114] text-[#F5F0E6] shadow-lg"
          }`}
        >
          <div className="flex flex-wrap items-center gap-5 sm:gap-8">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F0CA65] ring-1 ring-[#D4AF37]/35">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-baseline gap-2">
                  <span
                    className={`font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#F0CA65] transition-transform duration-300 sm:text-3xl ${
                      countFlash ? "scale-105 text-[#FFE590]" : "scale-100"
                    }`}
                  >
                    {animatedActiveUsers}+
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Online Now
                  </span>
                </div>
                <p className="text-xs font-medium text-[#C2B89F]">
                  Active Chuskify users browsing right now
                </p>
              </div>
            </div>

            <div className="hidden h-9 w-px bg-current opacity-15 sm:block" />

            <div>
              <p className="font-mono text-xl font-extrabold tabular-nums text-amber-300 sm:text-2xl">
                {animatedTotalUsers}
              </p>
              <p className="text-xs font-medium opacity-75">Registered members</p>
            </div>
          </div>

          <div className="text-xs font-medium opacity-80">
            <span>
              Indore · {storeSettings.openTime}–{storeSettings.closeTime}
            </span>
            {storeSettings.isKitchenOpen && !storeSettings.isPaused && (
              <span className="ml-2 font-semibold text-emerald-300">Kitchen Open</span>
            )}
          </div>
        </div>
      </section>

      {/* Auto-Sliding Single-Dish Carousel (All Menu opens dedicated /menu page) */}
      <MenuCinematicShowcase
        menuItems={menuItems}
        loading={bootstrapLoading}
        cart={cart}
        favoriteIds={favoriteIds}
        onToggleFavorite={onToggleFavorite}
        onAddLine={onAddLine}
        onUpdateQty={onUpdateQty}
        onOpenDetail={onOpenDetail}
      />

      <HelpSupportSection storeSettings={storeSettings} />

      <TapriStoriesSection onOpenReferralModal={onOpenReferral} />

      <StoreFooter onOpenReferralModal={onOpenReferral} />
    </div>
  );
}

export { CustomerStorefront };

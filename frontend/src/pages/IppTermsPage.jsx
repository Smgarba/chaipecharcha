import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, FileText, Printer } from "lucide-react";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { INDIAN_LANG_TERMS_NOTE, getTermsByLanguage } from "../data/ippTranslations.js";

function IppTermsPage() {
  const { language, t } = useLanguage();
  const sections = getTermsByLanguage(language);
  const localizedNote = INDIAN_LANG_TERMS_NOTE[language];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-5 dark:border-stone-800">
          <Link
            to="/influencer-partnership"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Partnership Program</span>
          </Link>
          <div className="flex items-center gap-2 print:hidden">
            <LanguageSelector />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <header className="mt-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
            <FileText className="h-4 w-4" />
            <span>Chai Pe Charcha — Powered by ITN</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-stone-950 sm:text-4xl dark:text-white">
            {t("termsTitle")}
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{t("termsSubtitle")}</p>
        </header>

        {localizedNote && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            {localizedNote}
          </div>
        )}

        {/* Section Index */}
        <nav aria-label="Terms sections" className="mt-6 rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900 print:hidden">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Quick Jump (23 Sections)</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {sections.map((sec) => (
              <a
                key={sec.num}
                href={`#sec-${sec.num}`}
                className="rounded border border-stone-200 bg-stone-50 px-2 py-1 font-mono text-[11px] font-semibold text-stone-700 hover:border-amber-500 hover:text-amber-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
              >
                {sec.num}. {sec.title}
              </a>
            ))}
          </div>
        </nav>

        <article className="mt-8 space-y-5">
          {sections.map((sec) => (
            <section
              key={sec.num}
              id={`sec-${sec.num}`}
              className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
            >
              <h2 className="text-base font-bold text-stone-950 dark:text-white">
                <span className="mr-2 font-mono text-amber-800 dark:text-amber-400">{sec.num}.</span>
                {sec.title}
              </h2>
              <div className="mt-2.5 space-y-2 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                {sec.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>
          ))}
        </article>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900 print:hidden">
          <p className="text-xs text-stone-600 dark:text-stone-300">
            Last Updated: December 2026 · Jurisdiction: Indore, Madhya Pradesh, India.
          </p>
          <Link
            to="/ipp/apply"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-stone-950"
          >
            <span>I Agree — {t("applyNow")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <StoreFooter />
    </div>
  );
}

export { IppTermsPage };

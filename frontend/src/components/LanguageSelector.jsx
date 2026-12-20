import { Globe } from "lucide-react";
import { useLanguage } from "../context/LanguageContext.jsx";

function LanguageSelector({ variant = "light", className = "" }) {
  const { language, setLanguage, languages, t } = useLanguage();
  const isDark = variant === "dark";

  return (
    <label
      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
        isDark
          ? "border-stone-700 bg-stone-900 text-stone-200"
          : "border-stone-300 bg-white text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
      } ${className}`}
    >
      <Globe className={`h-3.5 w-3.5 shrink-0 ${isDark ? "text-amber-400" : "text-amber-700 dark:text-amber-400"}`} />
      <span className="sr-only">{t("languageLabel")}</span>
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label={t("languageLabel")}
        className={`cursor-pointer bg-transparent text-xs font-semibold outline-none ${
          isDark ? "text-stone-100 [&>option]:bg-stone-900 [&>option]:text-stone-100" : "text-stone-900 dark:text-stone-100 dark:[&>option]:bg-stone-900"
        }`}
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.native}
          </option>
        ))}
      </select>
    </label>
  );
}

export { LanguageSelector };

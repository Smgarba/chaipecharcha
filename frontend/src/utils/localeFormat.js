import { useEffect, useState } from "react";

const LOCALE_STORAGE_KEY = "chuskify_display_locale_v1";
const LOCALE_EVENT = "chuskify:locale-change";

export const SUPPORTED_CURRENCY_LOCALES = [
  { code: "INR", locale: "en-IN", symbol: "₹", label: "India (INR ₹)", rateFromInr: 1 },
  { code: "USD", locale: "en-US", symbol: "$", label: "USA (USD $)", rateFromInr: 0.012 },
  { code: "EUR", locale: "de-DE", symbol: "€", label: "Europe (EUR €)", rateFromInr: 0.011 },
  { code: "GBP", locale: "en-GB", symbol: "£", label: "UK (GBP £)", rateFromInr: 0.0095 },
  { code: "AED", locale: "en-AE", symbol: "AED", label: "UAE (AED)", rateFromInr: 0.044 }
];

export function getDisplayCurrencyCode() {
  try {
    const saved = String(window.localStorage.getItem(LOCALE_STORAGE_KEY) || "INR").toUpperCase();
    if (SUPPORTED_CURRENCY_LOCALES.some((c) => c.code === saved)) return saved;
  } catch {
    // ignore
  }
  return "INR";
}

export function setDisplayCurrencyCode(code) {
  const next = SUPPORTED_CURRENCY_LOCALES.some((c) => c.code === code) ? code : "INR";
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch {
    // ignore
  }
  try {
    window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: { code: next } }));
  } catch {
    // ignore
  }
  return next;
}

export function getLocaleMeta(code) {
  const target = code || getDisplayCurrencyCode();
  return SUPPORTED_CURRENCY_LOCALES.find((c) => c.code === target) || SUPPORTED_CURRENCY_LOCALES[0];
}

export function formatMoney(amountInInr, code) {
  const meta = getLocaleMeta(code);
  const num = Number(amountInInr) || 0;
  const converted = num * meta.rateFromInr;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency: meta.code,
      maximumFractionDigits: meta.code === "INR" ? (Number.isInteger(converted) ? 0 : 2) : 2
    }).format(converted);
  } catch {
    return `${meta.symbol}${converted.toFixed(meta.code === "INR" ? 0 : 2)}`;
  }
}

export function formatLocalDate(dateInput, code) {
  if (!dateInput) return "";
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (!Number.isFinite(d.getTime())) return "";
  const meta = getLocaleMeta(code);
  try {
    return new Intl.DateTimeFormat(meta.locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function useDisplayLocale() {
  const [currencyCode, setCurrencyCode] = useState(getDisplayCurrencyCode);
  useEffect(() => {
    const onChange = (e) => {
      if (e?.detail?.code) setCurrencyCode(e.detail.code);
      else setCurrencyCode(getDisplayCurrencyCode());
    };
    window.addEventListener(LOCALE_EVENT, onChange);
    return () => window.removeEventListener(LOCALE_EVENT, onChange);
  }, []);
  return {
    currencyCode,
    meta: getLocaleMeta(currencyCode),
    setCurrency: setDisplayCurrencyCode,
    formatMoney: (amount) => formatMoney(amount, currencyCode),
    formatDate: (dateInput) => formatLocalDate(dateInput, currencyCode)
  };
}

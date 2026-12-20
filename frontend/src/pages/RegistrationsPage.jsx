import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  FileCheck2,
  ShieldCheck
} from "lucide-react";
import { apiRequest } from "../services/api.js";
import { StoreFooter } from "../components/StoreFooter.jsx";

export function RegistrationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/api/registrations");
        if (active) {
          setItems(Array.isArray(res?.registrations) ? res.registrations : []);
        }
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (id, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-stone-950">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 transition hover:text-amber-700 dark:text-stone-400 dark:hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Store
        </Link>

        <header className="mt-5 rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-stone-950 via-emerald-950 to-stone-900 p-6 text-white shadow-xl sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Business Credentials
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
            Business Registrations &amp; Licenses
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-stone-300 sm:text-sm">
            Transparency and customer trust come first at <strong className="text-white">Chai Pe Charcha — Powered by Indori Tea Night</strong>. Verify our official government registrations, Udyam MSME record, food safety licenses, and compliance links below.
          </p>
        </header>

        <section className="mt-8">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white/70 dark:border-stone-800 dark:bg-stone-900/60"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-800 dark:bg-stone-900">
              <FileCheck2 className="mx-auto h-10 w-10 text-stone-400" />
              <h2 className="mt-3 text-base font-bold text-stone-900 dark:text-white">
                Official Records Updating Soon
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs text-stone-500 dark:text-stone-400">
                Our team is publishing verified registration links here. For any immediate verification request, please reach out via the Support &amp; FAQ widget.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-700"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {item.category}
                      </span>
                      {item.isVerified && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <BadgeCheck className="h-4 w-4" /> Verified
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 text-lg font-extrabold text-stone-900 dark:text-white">
                      {item.title}
                    </h2>

                    {item.registrationNumber && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 dark:border-stone-700 dark:bg-stone-950">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                            Registration Number
                          </p>
                          <p className="truncate font-mono text-xs font-bold text-stone-900 dark:text-amber-300">
                            {item.registrationNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, item.registrationNumber)}
                          aria-label="Copy registration number"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {item.description && (
                      <p className="mt-3 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                        {item.description}
                      </p>
                    )}

                    <div className="mt-3 space-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                      {item.issuingAuthority && (
                        <p className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                          <span>{item.issuingAuthority}</span>
                        </p>
                      )}
                      {(item.issuedDate || item.validUntil) && (
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                          <span>
                            {item.issuedDate ? `Issued: ${item.issuedDate}` : ""}
                            {item.issuedDate && item.validUntil ? " · " : ""}
                            {item.validUntil ? `Valid: ${item.validUntil}` : ""}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {item.documentUrl && (
                    <a
                      href={item.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                    >
                      View Certificate / Verify Link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="mt-8 rounded-2xl border border-stone-200 bg-white/80 p-4 text-[11px] leading-relaxed text-stone-500 dark:border-stone-800 dark:bg-stone-900/60 dark:text-stone-400">
          Note: External certificate links open the official verification portal or hosted document in a new tab. Please never share OTPs, UPI PINs, or passwords with anyone.
        </p>
      </div>
      <StoreFooter />
    </div>
  );
}

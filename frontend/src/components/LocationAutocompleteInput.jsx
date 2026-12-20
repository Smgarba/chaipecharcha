import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import { apiRequest } from "../services/api.js";
import { useUserLocation } from "../context/LocationContext.jsx";

function LocationAutocompleteInput({
  value,
  onChange,
  onSelectSuggestion,
  placeholder = "Search area, hostel, street, landmark...",
  multiline = false,
  rows = 2,
  showGpsButton = true,
  dark = false,
  className = "",
  inputClassName = ""
}) {
  const { detectGpsLocation, detecting } = useUserLocation();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const q = String(value || "").trim();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/api/location/search?q=${encodeURIComponent(q)}`);
        setSuggestions(Array.isArray(res?.suggestions) ? res.suggestions : []);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, q.length < 2 ? 40 : 280);
    return () => window.clearTimeout(timer);
  }, [value, open]);

  const handlePick = (item) => {
    setOpen(false);
    if (onSelectSuggestion) {
      onSelectSuggestion(item);
    } else if (onChange) {
      onChange(item.address || item.displayName || item.label);
    }
  };

  const handleGps = async () => {
    const resolved = await detectGpsLocation();
    if (resolved) {
      setOpen(false);
      if (onSelectSuggestion) {
        onSelectSuggestion(resolved);
      } else if (onChange) {
        onChange(resolved.address || resolved.label || resolved.area);
      }
    }
  };

  const baseInput = dark
    ? "w-full rounded-xl border border-white/15 bg-[#272b30] py-2.5 pr-10 pl-9 text-sm text-white placeholder:text-white/50 outline-none focus:border-amber-400"
    : "w-full rounded-lg border border-stone-300 bg-white py-2.5 pr-10 pl-9 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15 sm:text-xs dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <Search className={`pointer-events-none absolute top-3 left-3 h-4 w-4 ${dark ? "text-white/50" : "text-stone-400"}`} />
        {multiline ? (
          <textarea
            rows={rows}
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange?.(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder={placeholder}
            className={`${baseInput} resize-none ${inputClassName}`}
          />
        ) : (
          <input
            type="text"
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange?.(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder={placeholder}
            autoComplete="off"
            className={`${baseInput} ${inputClassName}`}
          />
        )}
        {showGpsButton && (
          <button
            type="button"
            onClick={handleGps}
            disabled={detecting}
            title="Use Current GPS Location"
            aria-label="Use current GPS location"
            className={`absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-md transition ${
              dark
                ? "text-amber-400 hover:bg-white/10"
                : "text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
            }`}
          >
            {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          </button>
        )}
      </div>

      {open && (loading || suggestions.length > 0 || showGpsButton) && (
        <div
          className={`absolute right-0 left-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border shadow-xl ${
            dark
              ? "border-white/15 bg-[#1c1f24] text-white"
              : "border-stone-200 bg-white text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          }`}
        >
          {showGpsButton && (
            <button
              type="button"
              onClick={handleGps}
              disabled={detecting}
              className={`flex w-full items-center gap-2.5 border-b px-3 py-2.5 text-left text-xs font-semibold transition ${
                dark
                  ? "border-white/10 text-amber-400 hover:bg-white/5"
                  : "border-stone-100 text-amber-800 hover:bg-amber-50 dark:border-stone-800 dark:text-amber-400 dark:hover:bg-amber-950/30"
              }`}
            >
              {detecting ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <LocateFixed className="h-4 w-4 shrink-0" />}
              <span>{detecting ? "Detecting location..." : "Use My Current Location (GPS)"}</span>
            </button>
          )}

          {loading && suggestions.length === 0 && (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-stone-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Searching Indore locations...</span>
            </div>
          )}

          {suggestions.map((item, idx) => (
            <button
              key={`${item.address}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
              }}
              onClick={() => handlePick(item)}
              className={`flex w-full items-start gap-2.5 border-b px-3 py-2.5 text-left last:border-0 transition ${
                dark
                  ? "border-white/5 hover:bg-white/10"
                  : "border-stone-100 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800/70"
              }`}
            >
              <MapPin className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${dark ? "text-amber-400" : "text-amber-700 dark:text-amber-400"}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">{item.label || item.displayName}</p>
                <p className={`truncate text-[11px] ${dark ? "text-white/60" : "text-stone-500 dark:text-stone-400"}`}>
                  {item.address}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  dark
                    ? "bg-white/10 text-amber-300"
                    : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                }`}
              >
                {item.area}
              </span>
            </button>
          ))}

          {!loading && suggestions.length === 0 && String(value || "").trim().length >= 3 && (
            <p className={`px-3 py-2.5 text-xs ${dark ? "text-white/55" : "text-stone-500"}`}>
              Koi exact suggestion nahi mila — aap apna address manually type kar sakte hain.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export { LocationAutocompleteInput };

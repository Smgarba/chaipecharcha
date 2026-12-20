import { useState } from "react";
import { Check, Loader2, LocateFixed, MapPin, X } from "lucide-react";
import { useUserLocation } from "../context/LocationContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { LocationAutocompleteInput } from "./LocationAutocompleteInput.jsx";

function LocationPickerModal() {
  const { location, pickerOpen, closePicker, setLocation, detectGpsLocation, detecting, geoError } = useUserLocation();
  const { storeSettings } = useStoreBootstrap();
  const [query, setQuery] = useState("");

  if (!pickerOpen) return null;

  const serviceAreas = Array.isArray(storeSettings?.serviceAreas) && storeSettings.serviceAreas.length > 0
    ? storeSettings.serviceAreas
    : ["Vijay Nagar", "Bhawarkuan", "Sarafa", "Palasia", "LIG", "Geeta Bhawan"];

  const handleSelect = (item) => {
    setLocation({
      area: item.area || item.label || "Indore",
      label: item.label || item.area || "Indore",
      address: item.address || "",
      lat: item.lat ?? 22.7196,
      lng: item.lng ?? 75.8577,
      source: item.source === "browser_permission" ? "browser_permission" : "manual_search",
      geoGranted: item.source === "browser_permission"
    });
    setQuery("");
    closePicker();
  };

  const handleQuickArea = (areaName) => {
    setLocation({
      area: areaName,
      label: areaName,
      address: `${areaName}, Indore, Madhya Pradesh`,
      source: "quick_area",
      geoGranted: false
    });
    setQuery("");
    closePicker();
  };

  const handleDetect = async () => {
    const resolved = await detectGpsLocation();
    if (resolved) {
      setQuery("");
      closePicker();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={closePicker}
    >
      <div
        className="w-full max-w-md rounded-t-2xl border border-stone-200 bg-white p-5 shadow-2xl sm:rounded-2xl dark:border-stone-800 dark:bg-stone-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-stone-950 dark:text-white">
              <MapPin className="h-5 w-5 text-amber-700 dark:text-amber-400" />
              Apni Delivery Location Chunein
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Abhi selected: <strong className="text-stone-800 dark:text-stone-200">{location.label || location.area}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={closePicker}
            aria-label="Close location picker"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <LocationAutocompleteInput
            value={query}
            onChange={setQuery}
            onSelectSuggestion={handleSelect}
            placeholder="Search Vijay Nagar, Bhawarkuan, hostel, street..."
            showGpsButton={false}
          />
        </div>

        <button
          type="button"
          onClick={handleDetect}
          disabled={detecting}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950"
        >
          {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          <span>{detecting ? "Location detect ho rahi hai..." : "Use My Current Location (GPS)"}</span>
        </button>

        {geoError && (
          <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {geoError}
          </p>
        )}

        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Indore Popular Delivery Areas
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {serviceAreas.map((areaName) => {
              const active = location.area === areaName;
              return (
                <button
                  key={areaName}
                  type="button"
                  onClick={() => handleQuickArea(areaName)}
                  className={`flex min-h-[40px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-300"
                      : "border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200"
                  }`}
                >
                  <span className="truncate">{areaName}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export { LocationPickerModal };

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api.js";
import { useAuth } from "./AuthContext.jsx";

const STORAGE_KEY = "cpc_user_location_v1";

const DEFAULT_LOCATION = {
  area: "Vijay Nagar",
  label: "Vijay Nagar",
  address: "",
  lat: 22.7533,
  lng: 75.8937,
  source: "default",
  geoGranted: false
};

const LocationContext = createContext({
  location: DEFAULT_LOCATION,
  pickerOpen: false,
  detecting: false,
  geoError: "",
  openPicker: () => {},
  closePicker: () => {},
  setLocation: () => {},
  detectGpsLocation: async () => null
});

function LocationProvider({ children }) {
  const { user } = useAuth();
  const [location, setLocationState] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved.area === "string" && saved.area.trim()) {
        return { ...DEFAULT_LOCATION, ...saved };
      }
    } catch {
      // ignore storage failures
    }
    return DEFAULT_LOCATION;
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState("");

  // Sync saved user delivery area when user logs in and location is still default
  useEffect(() => {
    if (user?.savedArea && location.source === "default") {
      setLocationState((prev) => {
        const next = {
          ...prev,
          area: user.savedArea,
          label: user.savedArea,
          address: user.savedAddress || prev.address,
          source: "saved_profile"
        };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [user?.savedArea, user?.savedAddress, location.source]);

  const setLocation = useCallback((nextPartial) => {
    setGeoError("");
    setLocationState((prev) => {
      const next = {
        ...prev,
        ...nextPartial,
        area: nextPartial?.area || prev.area || "Indore",
        label: nextPartial?.label || nextPartial?.area || prev.label || "Indore"
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const detectGpsLocation = useCallback(async () => {
    setGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Is browser me GPS location support nahi hai. Upar search karke area select karein.");
      return null;
    }
    setDetecting(true);
    try {
      const coords = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      });
      const res = await apiRequest(
        `/api/location/reverse?lat=${encodeURIComponent(coords.latitude)}&lng=${encodeURIComponent(coords.longitude)}`
      );
      const resolved = {
        area: res.area || "Indore",
        label: res.label || res.area || "Indore",
        address: res.address || "",
        lat: Number(coords.latitude.toFixed(5)),
        lng: Number(coords.longitude.toFixed(5)),
        source: "browser_permission",
        geoGranted: true
      };
      setLocation(resolved);
      return resolved;
    } catch (err) {
      const denied = err && (err.code === 1 || err.code === "PERMISSION_DENIED");
      setGeoError(
        denied
          ? "Location permission denied. Search box se apna area ya hostel choose karein."
          : "Current location fetch nahi ho paayi. Please search box se area select karein."
      );
      return null;
    } finally {
      setDetecting(false);
    }
  }, [setLocation]);

  const value = useMemo(
    () => ({
      location,
      pickerOpen,
      detecting,
      geoError,
      openPicker: () => {
        setGeoError("");
        setPickerOpen(true);
      },
      closePicker: () => setPickerOpen(false),
      setLocation,
      detectGpsLocation
    }),
    [location, pickerOpen, detecting, geoError, setLocation, detectGpsLocation]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

function useUserLocation() {
  return useContext(LocationContext);
}

export { LocationProvider, useUserLocation };

import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUserLocation } from "../context/LocationContext.jsx";
import { apiRequest } from "../services/api.js";

const SESSION_KEY = "cpc_visitor_sid_v1";
const REF_STORAGE_KEY = "cpc_ipp_ref";
const ATTRIBUTION_KEY = "cpc_traffic_attr_v1";

function getOrCreateSessionId() {
  try {
    let sid = window.localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `vs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `vs_mem_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const ATTR_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function readSavedAttribution() {
  try {
    const rawSession = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    if (rawSession) {
      return JSON.parse(rawSession);
    }
  } catch {
    // ignore
  }
  try {
    const rawLocal = window.localStorage.getItem(ATTRIBUTION_KEY);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal);
      if (!parsed.savedAt || Date.now() - Number(parsed.savedAt) <= ATTR_TTL_MS) {
        return parsed;
      }
      window.localStorage.removeItem(ATTRIBUTION_KEY);
    }
  } catch {
    // ignore
  }
  return null;
}

function saveAttribution(obj) {
  const payload = JSON.stringify({ ...obj, savedAt: Date.now() });
  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, payload);
  } catch {
    // ignore
  }
  try {
    window.localStorage.setItem(ATTRIBUTION_KEY, payload);
  } catch {
    // ignore
  }
}

function getStoredTrafficAttribution() {
  const saved = readSavedAttribution() || {};
  return {
    sessionId: getOrCreateSessionId(),
    source: saved.source || "",
    utmSource: saved.utmSource || "",
    utmMedium: saved.utmMedium || "",
    utmCampaign: saved.utmCampaign || "",
    refCode: saved.refCode || "",
    qr: saved.qr || "",
    referrer: saved.referrer || ""
  };
}

function captureAttribution(search) {
  const params = new URLSearchParams(search);
  const src = (params.get("src") || "").trim().toLowerCase();
  const utmSource = (params.get("utm_source") || "").trim().toLowerCase();
  const utmMedium = (params.get("utm_medium") || "").trim().toLowerCase();
  const utmCampaign = (params.get("utm_campaign") || "").trim();
  const refCode = (params.get("ref") || "").trim().toUpperCase();
  const qr = (params.get("qr") || "").trim();
  const docRef = typeof document !== "undefined" ? document.referrer || "" : "";

  const hasExplicitParam = Boolean(src || utmSource || utmMedium || refCode || qr);

  if (hasExplicitParam) {
    const fresh = { source: src, utmSource, utmMedium, utmCampaign, refCode, qr, referrer: docRef };
    saveAttribution(fresh);
    return { ...fresh, isLanding: true };
  }

  const saved = readSavedAttribution();
  if (saved) {
    return { ...saved, isLanding: false };
  }

  const initial = { source: "", utmSource: "", utmMedium: "", utmCampaign: "", refCode: "", qr: "", referrer: docRef };
  saveAttribution(initial);
  return { ...initial, isLanding: true };
}

function VisitorTracker() {
  const { pathname, search } = useLocation();
  const { user } = useAuth();
  const { location: userLoc } = useUserLocation();
  const lastTrackedRef = useRef("");
  const landedRef = useRef(false);

  // Capture ?ref=CODE and persist for checkout attribution + backend click tracking
  useEffect(() => {
    const params = new URLSearchParams(search);
    const ref = (params.get("ref") || "").trim().toUpperCase();
    if (!ref) return;
    try {
      window.localStorage.setItem(REF_STORAGE_KEY, ref);
    } catch {
      // ignore
    }
    const key = `${ref}:${pathname}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    apiRequest("/api/ipp/track-click", {
      method: "POST",
      body: JSON.stringify({ refCode: ref, path: pathname })
    }).catch(() => {});
  }, [pathname, search]);

  // Lightweight ₹0 live visitor + traffic source heartbeat (QR Scan, Instagram, Direct, Search, etc.)
  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    const attr = captureAttribution(search);
    const firstPingLanding = !landedRef.current || attr.isLanding;
    landedRef.current = true;

    const sendPing = (isLandingFlag = false) => {
      apiRequest("/api/analytics/ping", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          path: pathname,
          area: userLoc?.area || user?.savedArea || "",
          lat: userLoc?.geoGranted ? userLoc.lat : undefined,
          lng: userLoc?.geoGranted ? userLoc.lng : undefined,
          geoGranted: Boolean(userLoc?.geoGranted),
          source: attr.source || undefined,
          utmSource: attr.utmSource || undefined,
          utmMedium: attr.utmMedium || undefined,
          utmCampaign: attr.utmCampaign || undefined,
          refCode: attr.refCode || undefined,
          qr: attr.qr || undefined,
          referrer: attr.referrer || undefined,
          isLanding: isLandingFlag
        })
      }).catch(() => {});
    };

    sendPing(firstPingLanding);
    const timer = window.setInterval(() => sendPing(false), 60000);
    return () => window.clearInterval(timer);
  }, [pathname, search, user?.savedArea, userLoc?.area, userLoc?.geoGranted, userLoc?.lat, userLoc?.lng]);

  return null;
}

export { REF_STORAGE_KEY, VisitorTracker, getStoredTrafficAttribution };

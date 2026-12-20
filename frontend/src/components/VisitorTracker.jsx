import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUserLocation } from "../context/LocationContext.jsx";
import { apiRequest } from "../services/api.js";

const SESSION_KEY = "cpc_visitor_sid_v1";
const REF_STORAGE_KEY = "cpc_ipp_ref";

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

function VisitorTracker() {
  const { pathname, search } = useLocation();
  const { user } = useAuth();
  const { location: userLoc } = useUserLocation();
  const lastTrackedRef = useRef("");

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

  // Lightweight ₹0 live visitor heartbeat (syncs with header location picker / GPS permission)
  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    const sendPing = () => {
      apiRequest("/api/analytics/ping", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          path: pathname,
          area: userLoc?.area || user?.savedArea || "",
          lat: userLoc?.geoGranted ? userLoc.lat : undefined,
          lng: userLoc?.geoGranted ? userLoc.lng : undefined,
          geoGranted: Boolean(userLoc?.geoGranted)
        })
      }).catch(() => {});
    };
    sendPing();
    const timer = window.setInterval(sendPing, 60000);
    return () => window.clearInterval(timer);
  }, [pathname, user?.savedArea, userLoc?.area, userLoc?.geoGranted, userLoc?.lat, userLoc?.lng]);

  return null;
}

export { REF_STORAGE_KEY, VisitorTracker };

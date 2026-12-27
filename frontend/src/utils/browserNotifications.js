import { apiRequest } from "../services/api.js";

const PROMPT_DISMISS_KEY = "cpc_notif_prompt_dismissed_at";
let swRegistration = null;

function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

function getBrowserPermission() {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

function detectDeviceLabel() {
  if (typeof navigator === "undefined") return "Web Browser";
  const ua = navigator.userAgent || "";
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Device";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
      ? "Chrome"
      : /Firefox/i.test(ua)
        ? "Firefox"
        : /Safari/i.test(ua)
          ? "Safari"
          : "Browser";
  return `${browser} on ${os}`;
}

async function ensureServiceWorker() {
  if (swRegistration) return swRegistration;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return swRegistration;
  } catch {
    return null;
  }
}

async function syncPermissionToServer(status) {
  try {
    await apiRequest("/api/notifications/push/subscribe", {
      method: "POST",
      body: JSON.stringify({
        status,
        deviceLabel: detectDeviceLabel()
      })
    });
  } catch {
    // Non-blocking if user is not signed in yet
  }
}

async function requestNotificationPermission(isAuthenticated = false) {
  if (!isNotificationSupported()) return "unsupported";
  let result = Notification.permission;
  if (result === "default") {
    try {
      result = await Notification.requestPermission();
    } catch {
      return "default";
    }
  }
  if (result === "granted") {
    await ensureServiceWorker();
  }
  if (isAuthenticated) {
    await syncPermissionToServer(result);
  }
  return result;
}

async function showNativeNotification({ title, body, route = "/", tag }) {
  if (!isNotificationSupported() || Notification.permission !== "granted") return false;
  const options = {
    body: body || "",
    icon: "/icon-192x192.png",
    badge: "/favicon-96x96.png",
    tag: tag || `cpc-${Date.now()}`,
    data: { url: route || "/" }
  };
  try {
    const reg = await ensureServiceWorker();
    if (reg && typeof reg.showNotification === "function") {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {
    // Fall through to window Notification constructor
  }
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      if (route && route.startsWith("/") && window.location.pathname !== route) {
        window.location.href = route;
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

function shouldShowPermissionPrompt() {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== "default") return false;
  try {
    const dismissedAt = Number(localStorage.getItem(PROMPT_DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < 3 * 24 * 60 * 60 * 1000) {
      return false;
    }
  } catch {
    // Ignore storage errors
  }
  return true;
}

function dismissPermissionPrompt() {
  try {
    localStorage.setItem(PROMPT_DISMISS_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export {
  dismissPermissionPrompt,
  ensureServiceWorker,
  getBrowserPermission,
  isNotificationSupported,
  requestNotificationPermission,
  shouldShowPermissionPrompt,
  showNativeNotification,
  syncPermissionToServer
};

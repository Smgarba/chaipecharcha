import { io } from "socket.io-client";

const AUTH_TOKEN_STORAGE_KEY = "cpc_auth_token_v1";

function readStoredToken() {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

let inMemoryToken = readStoredToken();
let sharedSocket = null;
const API_BASE = (import.meta.env?.VITE_API_URL || "").replace(/\/+$/, "");

let lastSocketToken = inMemoryToken || "";
function setAuthToken(token) {
  inMemoryToken = token || null;
  try {
    if (typeof localStorage !== "undefined") {
      if (token) {
        localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
  }
  if (sharedSocket) {
    const nextToken = token || "";
    sharedSocket.auth = nextToken ? { token: nextToken } : {};
    if (nextToken !== lastSocketToken) {
      lastSocketToken = nextToken;
      if (sharedSocket.connected) {
        sharedSocket.disconnect().connect();
      }
    }
  }
}

function getAuthToken() {
  if (!inMemoryToken) {
    inMemoryToken = readStoredToken();
  }
  return inMemoryToken;
}

function canConnectSocket() {
  return !(
    !API_BASE &&
    typeof window !== "undefined" &&
    window.location.hostname.endsWith(".vercel.app")
  );
}

function getSocket() {
  if (!sharedSocket) {
    const token = getAuthToken();
    lastSocketToken = token || "";
    sharedSocket = io(API_BASE || undefined, {
      withCredentials: true,
      auth: token ? { token } : {},
      transports: ["websocket", "polling"],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
      autoConnect: false,
    });
    if (canConnectSocket() && typeof window !== "undefined") {
      const startConnect = () => {
        if (sharedSocket && !sharedSocket.connected) {
          sharedSocket.connect();
        }
      };
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(startConnect, { timeout: 3000 });
      } else {
        setTimeout(startConnect, 2500);
      }
    }
  }
  return sharedSocket;
}

function ensureSocketConnected() {
  const socket = getSocket();
  if (canConnectSocket() && !socket.connected) {
    socket.connect();
  }
  return socket;
}

async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  const activeToken = getAuthToken();
  if (activeToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${activeToken}`);
  }

  const targetUrl = API_BASE && url.startsWith("/") ? `${API_BASE}${url}` : url;
  const res = await fetch(targetUrl, {
    ...options,
    headers,
    credentials: "include",
  });

  const text = await res.text();
  let data = {};
  let parseError = false;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    parseError = true;
    data = { error: text || "Unexpected server response" };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  if (parseError && url.startsWith("/api")) {
    throw new Error(
      "API returned HTML instead of JSON. Please set VITE_API_URL to your Render backend URL and redeploy."
    );
  }

  return data;
}

export { apiRequest, ensureSocketConnected, getAuthToken, getSocket, setAuthToken };

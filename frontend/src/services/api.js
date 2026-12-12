import { io } from "socket.io-client";

let inMemoryToken = null;
let sharedSocket = null;
const API_BASE = (import.meta.env?.VITE_API_URL || "").replace(/\/+$/, "");

function setAuthToken(token) {
  inMemoryToken = token;
}

function getSocket() {
  if (!sharedSocket) {
    const isVercelWithoutApiUrl =
      !API_BASE &&
      typeof window !== "undefined" &&
      window.location.hostname.endsWith(".vercel.app");

    sharedSocket = io(API_BASE || undefined, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: !isVercelWithoutApiUrl,
    });
  }
  return sharedSocket;
}

async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  if (inMemoryToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${inMemoryToken}`);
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
    throw new Error(data?.error || `Request failed (${res.status})`);
  }

  if (parseError && url.startsWith("/api")) {
    throw new Error(
      "API returned HTML instead of JSON. Please set VITE_API_URL to your Render backend URL and redeploy."
    );
  }

  return data;
}

export { apiRequest, getSocket, setAuthToken };

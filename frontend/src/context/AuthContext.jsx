import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, getSocket, setAuthToken } from "../services/api.js";
import { getStoredTrafficAttribution } from "../components/VisitorTracker.jsx";
const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "owner",
  "manager",
  "order_manager",
  "kitchen_manager",
  "chef",
  "finance_manager",
  "accountant",
  "support_staff",
  "support_agent",
  "delivery_manager",
  "delivery_staff"
];
const AuthContext = createContext(null);
const AUTH_USER_STORAGE_KEY = "cpc_auth_user_v1";

function readCachedUser() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(AUTH_USER_STORAGE_KEY) : null;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (typeof localStorage !== "undefined") {
      if (user) {
        localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      }
    }
  } catch {
  }
}

function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => readCachedUser());
  const [loading, setLoading] = useState(true);
  const setUser = useCallback((updater) => {
    setUserState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      writeCachedUser(next || null);
      return next;
    });
  }, []);
  const refreshMe = useCallback(async () => {
    try {
      const res = await apiRequest("/api/auth/me");
      if (res.user) {
        setUser(res.user);
      } else {
        setAuthToken(null);
        setUser(null);
      }
    } catch {
      setUser((prev) => prev || null);
    } finally {
      setLoading(false);
    }
  }, [setUser]);
  useEffect(() => {
    refreshMe();
  }, [refreshMe]);
  useEffect(() => {
    if (!user?.id) return;
    const socket = getSocket();
    const onWallet = (payload) => {
      if (payload.userId !== user.id) return;
      setUser(
        (prev) => prev ? {
          ...prev,
          walletCoins: payload.walletCoins,
          walletHistory: payload.walletHistory || prev.walletHistory,
          freeChaiCredits: typeof payload.freeChaiCredits === "number" ? payload.freeChaiCredits : prev.freeChaiCredits
        } : prev
      );
    };
    const onUserUpdated = (payload) => {
      if (payload.user?.id !== user.id) return;
      setUser(payload.user);
    };
    socket.on("wallet:updated", onWallet);
    socket.on("user:updated", onUserUpdated);
    return () => {
      socket.off("wallet:updated", onWallet);
      socket.off("user:updated", onUserUpdated);
    };
  }, [user?.id, setUser]);
  const login = useCallback(async (identifier, password) => {
    const res = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password })
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, [setUser]);
  const register = useCallback(
    async (payload) => {
      const res = await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          attribution: getStoredTrafficAttribution()
        })
      });
      if (res.token && res.user?.emailVerified !== false) {
        setAuthToken(res.token);
        setUser(res.user);
      }
      return { user: res.user, emailVerify: res.emailVerify };
    },
    [setUser]
  );
  const logout = useCallback(async () => {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => void 0);
    setAuthToken(null);
    setUser(null);
  }, [setUser]);
  const isAdmin = Boolean(user && ADMIN_ROLES.includes(user.role));
  return <AuthContext.Provider value={{ user, loading, isAdmin, login, register, logout, refreshMe, setUser }}>
      {children}
    </AuthContext.Provider>;
}
function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
export {
  AuthProvider,
  useAuth
};

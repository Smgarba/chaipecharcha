import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, getSocket, setAuthToken } from "../services/api.js";
const ADMIN_ROLES = [
  "admin",
  "owner",
  "manager",
  "kitchen_manager",
  "chef",
  "delivery_staff",
  "accountant",
  "support_agent"
];
const AuthContext = createContext(null);
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshMe = useCallback(async () => {
    try {
      const res = await apiRequest("/api/auth/me");
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);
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
  }, [user?.id]);
  const login = useCallback(async (identifier, password) => {
    const res = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password })
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);
  const register = useCallback(
    async (payload) => {
      const res = await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setAuthToken(res.token);
      setUser(res.user);
      return { user: res.user, whatsappVerify: res.whatsappVerify };
    },
    []
  );
  const logout = useCallback(async () => {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => void 0);
    setAuthToken(null);
    setUser(null);
  }, []);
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

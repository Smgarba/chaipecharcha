import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BellOff,
  CheckCheck,
  Gift,
  Heart,
  Package,
  Settings,
  Shield,
  Tag,
  Trash2,
  Truck,
  Wallet
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, ensureSocketConnected, getAuthToken } from "../services/api.js";
import {
  getBrowserPermission,
  requestNotificationPermission,
  showNativeNotification,
  syncPermissionToServer
} from "../utils/browserNotifications.js";

const CATEGORY_TABS = [
  { id: "all", label: "All" },
  { id: "orders", label: "Orders" },
  { id: "delivery", label: "Delivery" },
  { id: "payments", label: "Payments" },
  { id: "rewards", label: "Rewards" },
  { id: "stories", label: "Stories" },
  { id: "offers", label: "Offers" }
];

const PREF_LABELS = [
  { key: "orders", label: "Order Placed & Status Updates" },
  { key: "delivery", label: "Rider Assigned & Delivery Tracking" },
  { key: "payments", label: "UPI Payment & Refund Alerts" },
  { key: "rewards", label: "Chai Club 50 & Mystery Boxes" },
  { key: "wallet", label: "Wallet Coins & Cashback" },
  { key: "stories", label: "Story Likes, Replies & Mentions" },
  { key: "offers", label: "Offers & Festival Promos" }
];

function formatRelative(iso) {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function CategoryIcon({ category }) {
  switch (category) {
    case "orders":
      return <Package className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />;
    case "delivery":
      return <Truck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />;
    case "payments":
      return <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />;
    case "rewards":
      return <Gift className="h-3.5 w-3.5 text-yellow-600 dark:text-yellow-400" />;
    case "stories":
      return <Heart className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />;
    case "offers":
      return <Tag className="h-3.5 w-3.5 text-fuchsia-600 dark:text-fuchsia-400" />;
    case "security":
      return <Shield className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />;
    default:
      return <Bell className="h-3.5 w-3.5 text-stone-500 dark:text-stone-400" />;
  }
}

function NotificationBell({ onOpenAuth }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("feed"); // "feed" | "prefs"
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [prefs, setPrefs] = useState(null);
  const [permission, setPermission] = useState(() => getBrowserPermission());
  const endpointUnavailableRef = useRef(false);

  const loadNotifications = useCallback(async (forceRetry = false) => {
    if (!user) {
      setItems([]);
      setUnreadCount(0);
      endpointUnavailableRef.current = false;
      return;
    }
    if (endpointUnavailableRef.current && !forceRetry) return;
    try {
      const res = await apiRequest(`/api/notifications?category=${encodeURIComponent(category)}&limit=40`);
      endpointUnavailableRef.current = false;
      setItems(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      const msg = String(err?.message || "");
      if (msg.includes("404") || /not found|cannot get/i.test(msg)) {
        endpointUnavailableRef.current = true;
      }
    }
  }, [user, category]);

  const loadPrefs = useCallback(async () => {
    if (!user || endpointUnavailableRef.current) return;
    try {
      const res = await apiRequest("/api/notifications/preferences");
      setPrefs(res.preferences || null);
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (user && !endpointUnavailableRef.current) {
      const currentPerm = getBrowserPermission();
      setPermission(currentPerm);
      if (currentPerm === "granted" || currentPerm === "denied") {
        syncPermissionToServer(currentPerm);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    const socket = ensureSocketConnected();
    const joinRooms = () => {
      const token = getAuthToken() || undefined;
      socket.emit("join:user", { token });
      if (["admin", "super_admin", "owner", "staff", "manager"].includes(String(user.role || "").toLowerCase())) {
        socket.emit("join:admin", { token });
      }
    };
    const onConnect = () => {
      joinRooms();
      loadNotifications();
    };
    const onNew = (payload) => {
      const note = payload?.notification;
      if (!note) return;
      if (typeof payload.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      } else {
        setUnreadCount((c) => c + 1);
      }
      setItems((prev) => {
        if (prev.some((n) => n.id === note.id)) return prev;
        if (category !== "all" && note.category !== category) return prev;
        return [note, ...prev];
      });
      if (getBrowserPermission() === "granted") {
        showNativeNotification({
          title: note.title,
          body: note.body,
          route: note.route || "/",
          tag: note.id
        });
      }
    };
    const onFocus = () => {
      loadNotifications();
    };
    if (socket.connected) joinRooms();
    socket.on("connect", onConnect);
    socket.on("notification:new", onNew);
    window.addEventListener("focus", onFocus);
    return () => {
      socket.off("connect", onConnect);
      socket.off("notification:new", onNew);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, category, loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleToggleOpen = () => {
    if (!user) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    setOpen((v) => {
      const next = !v;
      if (next) {
        loadNotifications(true);
        loadPrefs();
        setPermission(getBrowserPermission());
      }
      return next;
    });
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/api/notifications/read-all", { method: "PATCH" });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleItemClick = async (note) => {
    if (!note.read) {
      try {
        const res = await apiRequest(`/api/notifications/${note.id}/read`, { method: "PATCH" });
        setItems((prev) => prev.map((n) => (n.id === note.id ? { ...n, read: true } : n)));
        setUnreadCount(res.unreadCount ?? Math.max(0, unreadCount - 1));
      } catch {
        // Ignore
      }
    }
    setOpen(false);
    if (note.route && note.route.startsWith("/")) {
      navigate(note.route);
    }
  };

  const handleDelete = async (e, noteId) => {
    e.stopPropagation();
    try {
      const res = await apiRequest(`/api/notifications/${noteId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((n) => n.id !== noteId));
      if (typeof res.unreadCount === "number") setUnreadCount(res.unreadCount);
    } catch {
      // Ignore
    }
  };

  const handleEnablePush = async () => {
    const res = await requestNotificationPermission(Boolean(user));
    setPermission(res);
    if (res === "granted") {
      await showNativeNotification({
        title: "Notifications Enabled! ☕",
        body: "Ab aapko order status, rider details & rewards ke instant alerts milenge.",
        route: "/orders",
        tag: "cpc-welcome"
      });
    }
  };

  const handlePrefToggle = async (key) => {
    if (!prefs) return;
    const nextVal = !prefs[key];
    setPrefs({ ...prefs, [key]: nextVal });
    try {
      const res = await apiRequest("/api/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify({ [key]: nextVal })
      });
      setPrefs(res.preferences);
    } catch {
      // Revert on failure
      setPrefs(prefs);
    }
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label="Notifications"
        title="Notifications & Alerts"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:border-amber-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-[18px] text-white shadow">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[390px] dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-stone-800">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Notifications
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {unreadCount > 0 ? `${unreadCount} unread updates` : "All caught up"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {view === "feed" && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Read all
                </button>
              )}
              <button
                type="button"
                onClick={() => setView((v) => (v === "feed" ? "prefs" : "feed"))}
                title="Notification Settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Push Permission Bar */}
          {permission !== "granted" && (
            <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/35">
              <div className="flex items-center gap-2 text-[11px] text-amber-950 dark:text-amber-200">
                <BellOff className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  {permission === "denied"
                    ? "Browser alerts blocked — enable from browser site settings."
                    : permission === "unsupported"
                      ? "In-app alerts active on this device."
                      : "Turn on live push alerts for orders & rider arrival."}
                </span>
              </div>
              {permission === "default" && (
                <button
                  type="button"
                  onClick={handleEnablePush}
                  className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-amber-700"
                >
                  Allow
                </button>
              )}
            </div>
          )}

          {view === "prefs" ? (
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                Alert Preferences
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Security alerts always stay enabled to keep your account safe.
              </p>
              <div className="mt-2 space-y-2">
                {PREF_LABELS.map((item) => {
                  const checked = prefs ? prefs[item.key] !== false : true;
                  return (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-800 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handlePrefToggle(item.key)}
                        className="h-4 w-4 rounded accent-amber-600"
                      />
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setView("feed")}
                className="mt-2 w-full rounded-xl bg-stone-900 py-2 text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950"
              >
                Back to Notifications
              </button>
            </div>
          ) : (
            <>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-stone-200 px-3 py-2 dark:border-stone-800">
                {CATEGORY_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCategory(t.id)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      category === t.id
                        ? "bg-amber-600 text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 divide-y divide-stone-100 overflow-y-auto dark:divide-stone-800">
                {items.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Bell className="mx-auto h-7 w-7 text-stone-300 dark:text-stone-700" />
                    <p className="mt-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
                      No notifications in this category yet.
                    </p>
                  </div>
                ) : (
                  items.map((note) => (
                    <div
                      key={note.id}
                      onClick={() => handleItemClick(note)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleItemClick(note);
                      }}
                      className={`group flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-stone-50 dark:hover:bg-stone-800/60 ${
                        note.read ? "opacity-80" : "bg-amber-50/60 dark:bg-amber-950/20"
                      }`}
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-stone-200 dark:bg-stone-800 dark:ring-stone-700">
                        <CategoryIcon category={note.category} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {!note.read && (
                              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-500 align-middle" />
                            )}
                            {note.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-stone-400">
                            {formatRelative(note.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-stone-600 dark:text-stone-300">
                          {note.body}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, note.id)}
                        aria-label="Delete notification"
                        className="mt-1 rounded p-1.5 text-stone-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:p-1 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export { NotificationBell };

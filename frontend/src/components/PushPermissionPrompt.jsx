import { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import {
  dismissPermissionPrompt,
  requestNotificationPermission,
  shouldShowPermissionPrompt,
  showNativeNotification
} from "../utils/browserNotifications.js";

function PushPermissionPrompt() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (shouldShowPermissionPrompt()) {
        setVisible(true);
      }
    }, 2800);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const handleEnable = async () => {
    setBusy(true);
    const result = await requestNotificationPermission(Boolean(user));
    setBusy(false);
    setVisible(false);
    if (result === "granted") {
      await showNativeNotification({
        title: "Chai Pe Charcha Alerts On! ☕",
        body: "Live order acceptance, rider assignment, delivery & Mystery Box updates ab seedha milenge.",
        route: "/orders",
        tag: "cpc-opt-in"
      });
    }
  };

  const handleDismiss = () => {
    dismissPermissionPrompt();
    setVisible(false);
  };

  return (
    <div className="fixed right-3 bottom-24 left-3 z-40 mx-auto max-w-md rounded-2xl border border-amber-300/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-md sm:right-6 sm:bottom-6 sm:left-auto sm:w-[370px] dark:border-amber-700/70 dark:bg-stone-900/95">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
            Stay Updated with Chai Pe Charcha
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-stone-600 dark:text-stone-300">
            Order accepted, rider assigned, delivered &amp; Mystery Box rewards ke live notifications paayen — bilkul free!
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleEnable}
              className="rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
            >
              {busy ? "Enabling..." : "Enable Notifications"}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Maybe Later
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close notification prompt"
          className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export { PushPermissionPrompt };

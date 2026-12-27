import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone, RefreshCw, ShieldCheck } from "lucide-react";
import { apiRequest } from "../services/api.js";
import { useDisplayLocale } from "../utils/localeFormat.js";

export function DeviceSessionsPanel({ open }) {
  const { formatDate } = useDisplayLocale();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [msg, setMsg] = useState("");

  const loadSessions = async () => {
    setLoading(true);
    setMsg("");
    try {
      const res = await apiRequest("/api/auth/sessions");
      setSessions(Array.isArray(res?.sessions) ? res.sessions : []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Unable to load devices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void loadSessions();
  }, [open]);

  const revokeOne = async (id) => {
    setBusyId(id);
    setMsg("");
    try {
      await apiRequest(`/api/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setMsg("Device logged out.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to log out device.");
    } finally {
      setBusyId("");
    }
  };

  const revokeOthers = async () => {
    setBusyId("__others__");
    setMsg("");
    try {
      const res = await apiRequest("/api/auth/sessions/revoke-others", { method: "POST" });
      await loadSessions();
      setMsg(`Logged out ${res?.removed || 0} other device(s).`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to log out other devices.");
    } finally {
      setBusyId("");
    }
  };

  const hasOthers = sessions.some((s) => !s.isCurrent);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-stone-950/80 p-3.5 text-stone-200">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-amber-400" />
          <p className="text-xs font-bold text-amber-300">Logged-In Devices ({sessions.length})</p>
        </div>
        <button
          type="button"
          onClick={loadSessions}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-700 px-2 py-1 text-[10px] font-semibold text-stone-300 hover:bg-stone-900"
          title="Refresh active devices"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>
      {msg && <p className="mt-2 text-[11px] text-amber-200">{msg}</p>}
      <div className="mt-2.5 space-y-2">
        {sessions.length === 0 && !loading && (
          <p className="text-[11px] text-stone-400">No active sessions recorded yet. Sign in again to see device details.</p>
        )}
        {sessions.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-900/70 px-3 py-2 text-[11px]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <MonitorSmartphone className="h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-stone-100">
                  {s.deviceLabel} {s.isCurrent && <span className="text-[10px] text-emerald-400">(This device)</span>}
                </p>
                <p className="truncate text-[10px] text-stone-400">
                  IP: {s.ipPrefix} · {formatDate(s.lastSeenAt || s.createdAt)}
                </p>
              </div>
            </div>
            {!s.isCurrent && (
              <button
                type="button"
                disabled={busyId === s.id}
                onClick={() => revokeOne(s.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-950/60"
                title="Log out this unknown device"
              >
                <LogOut className="h-3 w-3" />
                Log out
              </button>
            )}
          </div>
        ))}
      </div>
      {hasOthers && (
        <button
          type="button"
          disabled={busyId === "__others__"}
          onClick={revokeOthers}
          className="mt-2.5 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
        >
          {busyId === "__others__" ? "Logging out..." : "Log out all other devices"}
        </button>
      )}
    </div>
  );
}

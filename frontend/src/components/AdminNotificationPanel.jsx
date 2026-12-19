import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  CheckCircle2,
  RefreshCw,
  Send,
  Users,
  XCircle
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const AUDIENCES = [
  { value: "all", label: "All Users" },
  { value: "opted_in", label: "Push Enabled Users Only" },
  { value: "customers", label: "Customers Only" },
  { value: "staff", label: "Admins & Staff Only" },
  { value: "user", label: "Specific User" }
];

const CATEGORIES = ["offers", "orders", "delivery", "rewards", "stories", "system", "security"];

function AdminNotificationPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [audience, setAudience] = useState("all");
  const [targetUserId, setTargetUserId] = useState("");
  const [category, setCategory] = useState("offers");
  const [priority, setPriority] = useState("normal");
  const [route, setRoute] = useState("/");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/api/admin/notifications/dashboard");
      setData(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load notifications dashboard";
      if (msg.includes("404") || /not found|cannot get/i.test(msg)) {
        setError(
          "Live backend (Render) par /api/notifications routes abhi deploy nahi hue hain (404). GitHub par latest code push karke Render backend redeploy karein."
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async (e) => {
    e.preventDefault();
    setError("");
    setFeedback("");
    setSending(true);
    try {
      const res = await apiRequest("/api/admin/notifications/send", {
        method: "POST",
        body: JSON.stringify({
          audience,
          targetUserId: audience === "user" ? targetUserId : undefined,
          title,
          body,
          category,
          priority,
          route
        })
      });
      setFeedback(`Notification sent live to ${res.delivered} user(s)!`);
      setTitle("");
      setBody("");
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send notification";
      if (msg.includes("404") || /not found|cannot post/i.test(msg)) {
        setError(
          "Live backend (Render) par /api/admin/notifications/send route missing hai (404). Latest backend code GitHub par push karke Render redeploy karein."
        );
      } else {
        setError(msg);
      }
    } finally {
      setSending(false);
    }
  };

  const users = (data?.users || []).filter((u) =>
    filterStatus === "all" ? true : u.pushStatus === filterStatus
  );
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-stone-900 dark:text-stone-100">
            <Bell className="h-5 w-5 text-amber-600" />
            Notification Center &amp; Push Permissions
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            Dekhein kis-kis user ne notifications Allow kiye hain aur sabko ya kisi specific user ko instant alert bhejein.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Push Allowed
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-950 dark:text-emerald-100">
            {stats.grantedCount ?? 0}
          </p>
          <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
            out of {stats.totalUsers ?? 0} users
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-rose-800 dark:text-rose-300">
            <XCircle className="h-3.5 w-3.5" />
            Denied / Blocked
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-950 dark:text-rose-100">
            {stats.deniedCount ?? 0}
          </p>
          <p className="text-[11px] text-rose-800/80 dark:text-rose-300/80">
            In-app bell still active
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-stone-500 dark:text-stone-400">
            <Users className="h-3.5 w-3.5" />
            Not Asked Yet
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-stone-900 dark:text-stone-100">
            {stats.defaultCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-800 dark:text-amber-300">
            <Bell className="h-3.5 w-3.5" />
            Total Sent
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-950 dark:text-amber-100">
            {stats.totalSent ?? 0}
          </p>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
            {stats.unreadCount ?? 0} unread · {stats.readCount ?? 0} read
          </p>
        </div>
      </div>

      {/* Broadcast Sender */}
      <form
        onSubmit={handleSend}
        className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
          Send Live Notification / Broadcast
        </h3>
        {feedback && (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            {feedback}
          </p>
        )}
        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 capitalize dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option value="normal">Priority: Normal</option>
            <option value="high">Priority: High</option>
            <option value="urgent">Priority: Urgent</option>
          </select>
          <input
            type="text"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            placeholder="Redirect path (e.g. /orders)"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
        </div>
        {audience === "user" && (
          <select
            required
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option value="">Select target user...</option>
            {(data?.users || []).map((u) => (
              <option key={u.userId} value={u.userId}>
                {u.fullName} ({u.email}) — Push: {u.pushStatus}
              </option>
            ))}
          </select>
        )}
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Notification Title (e.g. Special Christmas Chai Offer!)"
          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
        />
        <textarea
          required
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write the message users will receive in-app and via browser push..."
          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          {sending ? "Sending..." : "Send Notification Now"}
        </button>
      </form>

      {/* User Permission Directory */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Users Notification Permission Status
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {["all", "granted", "denied", "default"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                  filterStatus === st
                    ? "bg-amber-600 text-white"
                    : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                }`}
              >
                {st === "granted" ? "Allowed" : st === "default" ? "Pending" : st}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Push Status</th>
                <th className="py-2 pr-3">Device</th>
                <th className="py-2 pr-3">Alerts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-stone-500 dark:text-stone-400">
                    No users match this filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.userId} className="text-stone-800 dark:text-stone-200">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400">{u.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 capitalize">{u.role}</td>
                    <td className="py-2.5 pr-3">
                      {u.pushStatus === "granted" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Allowed
                        </span>
                      ) : u.pushStatus === "denied" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                          <BellOff className="h-3 w-3" />
                          Denied
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                          Not Asked
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-[11px] text-stone-500 dark:text-stone-400">
                      {u.deviceLabel}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">
                      {u.totalNotifications}{" "}
                      {u.unreadNotifications > 0 && (
                        <span className="text-rose-600 dark:text-rose-400">
                          ({u.unreadNotifications} unread)
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Logs */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h3 className="mb-3 text-sm font-bold text-stone-900 dark:text-stone-100">
          Recent Notification Logs
        </h3>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {(data?.recentLogs || []).slice(0, 30).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50 px-3 py-2 text-xs dark:border-stone-800 dark:bg-stone-950"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-stone-900 dark:text-stone-100">
                  {log.title}{" "}
                  <span className="ml-1 rounded bg-stone-200 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                    {log.category}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-stone-600 dark:text-stone-300">{log.body}</p>
              </div>
              <div className="text-right text-[10px] text-stone-500 dark:text-stone-400">
                <p className="font-semibold">{log.recipientName}</p>
                <p>{log.read ? "Read" : "Unread"}</p>
              </div>
            </div>
          ))}
          {(data?.recentLogs || []).length === 0 && (
            <p className="py-4 text-center text-xs text-stone-500 dark:text-stone-400">
              No notification logs yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export { AdminNotificationPanel };

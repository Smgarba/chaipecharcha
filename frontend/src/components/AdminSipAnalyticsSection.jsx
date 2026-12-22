import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Mic, RefreshCw, Search, UserCheck, Users } from "lucide-react";
import { apiRequest } from "../services/api.js";

function formatTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return String(iso);
  }
}

export function AdminSipAnalyticsSection({ compact = false, onOpenFull }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/admin/sip/analytics");
      setAnalytics(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Sip analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const maxDayCount = useMemo(() => {
    const days = analytics?.dayWise || [];
    return Math.max(1, ...days.map((d) => d.total || 0));
  }, [analytics]);

  const filteredLogs = useMemo(() => {
    const list = analytics?.recentLogs || [];
    const q = search.trim().toLowerCase();
    return list.filter((entry) => {
      if (outcomeFilter !== "all" && entry.outcome !== outcomeFilter) return false;
      if (userFilter !== "all" && String(entry.userKey || "guest") !== userFilter) return false;
      if (!q) return true;
      return (
        String(entry.command || "").toLowerCase().includes(q) ||
        String(entry.reply || "").toLowerCase().includes(q) ||
        String(entry.userName || "").toLowerCase().includes(q) ||
        String(entry.userEmail || "").toLowerCase().includes(q)
      );
    });
  }, [analytics, search, outcomeFilter, userFilter]);

  if (loading && !analytics) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900">
        Loading Sip Voice Analytics...
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error}
      </div>
    );
  }

  const totals = analytics?.totals || {
    totalCommands: 0,
    todayCommands: 0,
    uniqueUsers: 0,
    answered: 0,
    unrecognized: 0,
    loginRequired: 0
  };
  const dayWise = analytics?.dayWise || [];
  const perUser = analytics?.perUser || [];
  const missedCommands = analytics?.missedCommands || [];

  if (compact) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Mic className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold">Sip Voice Assistant Analytics</h2>
              <p className="text-xs text-stone-500">Day-wise usage, missed replies &amp; per-user audit</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            {onOpenFull && (
              <button
                type="button"
                onClick={onOpenFull}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800"
              >
                Open Full Sip Audit
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950">
            <p className="text-[11px] text-stone-500">Total Commands</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{totals.totalCommands}</p>
          </div>
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950">
            <p className="text-[11px] text-stone-500">Today</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {totals.todayCommands}
            </p>
          </div>
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950">
            <p className="text-[11px] text-stone-500">Unique Users</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{totals.uniqueUsers}</p>
          </div>
          <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
            <p className="text-[11px] text-amber-800 dark:text-amber-300">Not Understood</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
              {totals.unrecognized}
            </p>
          </div>
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950">
            <p className="text-[11px] text-stone-500">Login Prompted</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
              {totals.loginRequired}
            </p>
          </div>
        </div>

        {/* Mini 14-day bar chart */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-stone-500">
            <span>Last 14 Days Usage</span>
            <span>Peak: {maxDayCount} cmds</span>
          </div>
          <div className="mt-2 grid h-20 grid-cols-14 items-end gap-1 rounded-xl border border-stone-100 bg-stone-50 px-2 pt-3 pb-1 dark:border-stone-800 dark:bg-stone-950">
            {dayWise.map((d) => {
              const hPct = d.total > 0 ? Math.max(10, Math.round((d.total / maxDayCount) * 100)) : 4;
              return (
                <div key={d.day} className="group flex h-full flex-col items-center justify-end gap-1" title={`${d.label}: ${d.total} cmds (${d.unrecognized} missed)`}>
                  <div
                    className={`w-full rounded-t transition-all ${
                      d.unrecognized > 0 ? "bg-amber-500" : d.total > 0 ? "bg-emerald-600" : "bg-stone-200 dark:bg-stone-800"
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                  <span className="hidden text-[9px] text-stone-400 sm:block">{d.label.slice(0, 2)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="admin-sip-audit-section" className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Mic className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold">Sip Voice Audit &amp; Day-Wise Analytics</h2>
            <p className="text-xs text-stone-500">
              Complete log of voice commands, missed replies (&ldquo;mujhe samajh nahi aaya&rdquo; / &ldquo;sorry&rdquo;), login prompts &amp; per-user stats
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Audit
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: "Total Commands", value: totals.totalCommands, cls: "" },
          { label: "Today", value: totals.todayCommands, cls: "text-emerald-700 dark:text-emerald-400" },
          { label: "Unique Users", value: totals.uniqueUsers, cls: "" },
          { label: "Answered", value: totals.answered, cls: "text-emerald-700 dark:text-emerald-400" },
          { label: "Not Understood", value: totals.unrecognized, cls: "text-amber-600 dark:text-amber-400" },
          { label: "Login Prompted", value: totals.loginRequired, cls: "text-sky-700 dark:text-sky-400" }
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-stone-800 dark:bg-stone-950">
            <p className="text-[11px] font-medium text-stone-500">{kpi.label}</p>
            <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${kpi.cls}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* 14-day Bar Chart */}
      <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <h3 className="font-bold">Day-Wise Sip Usage (Last 14 Days)</h3>
          <div className="flex items-center gap-3 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Answered
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Missed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> Login Prompt
            </span>
          </div>
        </div>
        <div className="mt-3 grid h-36 grid-cols-14 items-end gap-1.5">
          {dayWise.map((d) => {
            const totalPct = d.total > 0 ? Math.max(8, Math.round((d.total / maxDayCount) * 100)) : 2;
            const missedPct = d.total > 0 ? Math.round((d.unrecognized / d.total) * 100) : 0;
            const loginPct = d.total > 0 ? Math.round((d.loginRequired / d.total) * 100) : 0;
            return (
              <div
                key={d.day}
                className="flex h-full flex-col items-center justify-end gap-1"
                title={`${d.day}: ${d.total} total | ${d.answered} answered | ${d.unrecognized} missed | ${d.loginRequired} login`}
              >
                <span className="font-mono text-[9px] text-stone-500">{d.total > 0 ? d.total : ""}</span>
                <div className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-stone-200 dark:bg-stone-800" style={{ height: `${totalPct}%` }}>
                  {d.loginRequired > 0 && <div className="w-full bg-sky-500" style={{ height: `${loginPct}%` }} />}
                  {d.unrecognized > 0 && <div className="w-full bg-amber-500" style={{ height: `${missedPct}%` }} />}
                  {d.answered > 0 && <div className="w-full flex-1 bg-emerald-600" />}
                </div>
                <span className="text-[9px] text-stone-500">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-user breakdown + Missed commands side-by-side */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Top Missed / Unrecognized Commands</span>
          </div>
          <p className="mt-0.5 text-[11px] text-stone-500">
            Commands where Sip replied &ldquo;mujhe samajh nahi aaya&rdquo; or &ldquo;sorry&rdquo;
          </p>
          {missedCommands.length === 0 ? (
            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
              No unrecognized commands recorded yet.
            </p>
          ) : (
            <div className="mt-3 max-h-60 divide-y divide-stone-100 overflow-y-auto dark:divide-stone-800">
              {missedCommands.map((m) => (
                <div key={m.command} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-stone-900 dark:text-stone-100">&ldquo;{m.command}&rdquo;</p>
                    <p className="truncate text-[11px] text-stone-500">{m.sampleReply}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {m.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Users className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>Per-User Sip Usage</span>
          </div>
          <p className="mt-0.5 text-[11px] text-stone-500">Click any user to filter the full audit log below</p>
          {perUser.length === 0 ? (
            <p className="mt-3 text-xs text-stone-500">No user activity yet.</p>
          ) : (
            <div className="mt-3 max-h-60 divide-y divide-stone-100 overflow-y-auto dark:divide-stone-800">
              {perUser.map((u) => {
                const selected = userFilter === u.userKey;
                return (
                  <button
                    key={u.userKey}
                    type="button"
                    onClick={() => setUserFilter(selected ? "all" : u.userKey)}
                    className={`flex w-full items-center justify-between gap-2 px-2 py-2 text-left text-xs transition ${
                      selected
                        ? "rounded-lg bg-emerald-50 dark:bg-emerald-950/40"
                        : "hover:bg-stone-50 dark:hover:bg-stone-800/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-semibold text-stone-900 dark:text-stone-100">
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="truncate">{u.userName}</span>
                        {!u.isLoggedIn && (
                          <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[9px] font-bold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                            Guest
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-stone-500">
                        {u.userEmail || "Not logged in"} · Last: {formatTime(u.lastUsedAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px]">
                      <p className="font-bold">{u.total} cmds</p>
                      {u.unrecognized > 0 && <p className="text-amber-600">{u.unrecognized} missed</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Searchable Audit Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, command, or Sip reply..."
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-8 text-xs outline-none focus:border-emerald-600 dark:border-stone-700 dark:bg-stone-950"
            />
          </div>
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none dark:border-stone-700 dark:bg-stone-950"
          >
            <option value="all">All Outcomes</option>
            <option value="answered">Answered</option>
            <option value="unrecognized">Not Understood / Sorry</option>
            <option value="login_required">Login Prompted</option>
          </select>
          {userFilter !== "all" && (
            <button
              type="button"
              onClick={() => setUserFilter("all")}
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              Clear User Filter
            </button>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] text-stone-500 dark:border-stone-800 dark:bg-stone-950">
              <tr>
                <th className="px-3 py-2.5">Time</th>
                <th className="px-3 py-2.5">User</th>
                <th className="px-3 py-2.5">Command</th>
                <th className="px-3 py-2.5">Sip Reply</th>
                <th className="px-3 py-2.5">Lang / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                    No matching Sip audit records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0, 120).map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-stone-500">
                      {formatTime(entry.timestamp)}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold">{entry.userName || "Guest"}</p>
                      <p className="text-[11px] text-stone-500">{entry.userEmail || "Not logged in"}</p>
                    </td>
                    <td className="max-w-[200px] px-3 py-2.5 font-medium text-stone-900 dark:text-stone-100">
                      {entry.command}
                    </td>
                    <td className="max-w-[280px] px-3 py-2.5 text-stone-600 dark:text-stone-300">
                      {entry.reply}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            entry.outcome === "unrecognized"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : entry.outcome === "login_required"
                                ? "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {entry.outcome === "unrecognized"
                            ? "Missed"
                            : entry.outcome === "login_required"
                              ? "Login Req"
                              : "Answered"}
                        </span>
                        <span className="font-mono text-[10px] text-stone-400">
                          {entry.language || "hinglish"} · {entry.intent || "—"}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

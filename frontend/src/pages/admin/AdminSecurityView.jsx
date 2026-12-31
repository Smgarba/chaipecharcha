import { useCallback, useEffect, useState } from "react";
import { KeyRound, RefreshCw, ShieldAlert } from "lucide-react";
import { apiRequest } from "../../services/api.js";
import { formatLocalDateTime } from "./adminConfig.js";
import {
  AdminBanner,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminSectionHeader,
  AdminSkeletonRows,
  AdminStatusText
} from "./AdminUI.jsx";

export function AdminRolesView() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/admin/roles", { cache: "no-store" });
      setRoles(res.roles || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load roles matrix.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="Roles & Permissions"
        description="Backend-enforced RBAC matrix governing access across every admin module and API endpoint."
        actions={
          <AdminButton variant="secondary" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </AdminButton>
        }
      />

      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError("")} />}

      <AdminCard className="overflow-hidden">
        {loading ? (
          <AdminSkeletonRows rows={6} cols={4} />
        ) : roles.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState icon={KeyRound} title="No roles loaded" description="Ensure you have admin.users.view permission." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0F0F13] text-[11px] font-medium text-[#8A8A96]">
                <tr>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-3 py-3">Users</th>
                  <th className="px-3 py-3">Scope</th>
                  <th className="px-5 py-3">Granted Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {roles.map((r) => (
                  <tr key={r.key} className="align-top transition-colors hover:bg-white/[0.025]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#F5F0E6] whitespace-nowrap">{r.label}</p>
                      <p className="font-mono text-[10px] text-[#7A7A86]">{r.key}</p>
                    </td>
                    <td className="px-3 py-3.5 font-mono font-medium text-[#F0CA65] tabular-nums">
                      {r.memberCount}
                    </td>
                    <td className="px-3 py-3.5 max-w-[260px] text-[#A8A8B3]">
                      {r.description || "—"}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] leading-relaxed text-[#C2C2CC]">
                      {r.permissions.includes("*") ? (
                        <span className="text-[#F0CA65]">Full Platform Access (*)</span>
                      ) : (
                        r.permissions.join(" · ")
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function AdminSecurityEventsView() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/admin/security/events", { cache: "no-store" });
      setEvents(res.events || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load security events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="Security Events"
        description="Real-time record of blocked requests, authorization denials, rate limits, and session anomalies."
        actions={
          <AdminButton variant="secondary" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </AdminButton>
        }
      />

      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError("")} />}

      <AdminCard className="overflow-hidden">
        {loading ? (
          <AdminSkeletonRows rows={7} cols={6} />
        ) : events.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState icon={ShieldAlert} title="No security events recorded" description="Blocked and suspicious activity appears here automatically." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0F0F13] text-[11px] font-medium text-[#8A8A96]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-3 py-3">Event Type</th>
                  <th className="px-3 py-3">Severity</th>
                  <th className="px-3 py-3">Actor Role</th>
                  <th className="px-3 py-3">Endpoint</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {events.map((ev) => (
                  <tr key={ev.id} className="transition-colors hover:bg-white/[0.025]">
                    <td className="px-4 py-3 font-mono text-[11px] text-[#C2C2CC] tabular-nums whitespace-nowrap">
                      {formatLocalDateTime(ev.at)}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#F0CA65] whitespace-nowrap">
                      {ev.type}
                    </td>
                    <td className="px-3 py-3">
                      <AdminStatusText value={String(ev.severity || "WARNING").toUpperCase()} />
                    </td>
                    <td className="px-3 py-3 text-[#A8A8B3] whitespace-nowrap">{ev.actorRole || "anonymous"}</td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#C2C2CC] whitespace-nowrap">
                      {ev.method} {ev.path}
                    </td>
                    <td className="px-4 py-3 max-w-[260px] truncate text-[#9A9AA4]" title={ev.details}>
                      {ev.details || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

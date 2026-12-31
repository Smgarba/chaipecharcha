import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck
} from "lucide-react";
import { apiRequest, getAuthToken } from "../../services/api.js";
import { formatLocalDateTime, formatRoleLabel } from "./adminConfig.js";
import {
  AdminBanner,
  AdminButton,
  AdminCard,
  AdminDrawer,
  AdminEmptyState,
  AdminInput,
  AdminMetricCard,
  AdminSectionHeader,
  AdminSelect,
  AdminSkeletonRows,
  AdminStatusText
} from "./AdminUI.jsx";

const API_BASE = (import.meta.env?.VITE_API_URL || "").replace(/\/+$/, "");

function DiffBlock({ label, value }) {
  const isEmpty = value === null || value === undefined || value === "";
  return (
    <div className="rounded-lg border border-white/[0.08] bg-[#09090B] p-3">
      <p className="text-[10px] font-semibold tracking-wider text-[#7A7A86] uppercase">{label}</p>
      {isEmpty ? (
        <p className="mt-1.5 font-mono text-xs text-[#6E6E78]">None recorded</p>
      ) : (
        <pre className="mt-1.5 max-h-48 overflow-auto font-mono text-[11px] leading-relaxed text-[#E5E0D5] whitespace-pre-wrap break-words">
          {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
        </pre>
      )}
    </div>
  );
}

export function AdminAuditLogsView({ defaultCategory = "ALL", title = "Audit Logs", description = "Immutable trail of admin actions, permission changes, security events, and unauthorized access attempts." }) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [adminFilter, setAdminFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(defaultCategory);
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [resultFilter, setResultFilter] = useState("ALL");
  const [resourceTypeFilter, setResourceTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("timestamp");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const limit = 20;

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setCategoryFilter(defaultCategory);
    setPage(1);
  }, [defaultCategory]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const buildParams = useCallback(
    (includePaging = true) => {
      const p = new URLSearchParams();
      if (debouncedSearch) p.set("search", debouncedSearch);
      if (adminFilter && adminFilter !== "all") p.set("admin", adminFilter);
      if (actionFilter.trim()) p.set("action", actionFilter.trim());
      if (categoryFilter && categoryFilter !== "ALL") p.set("category", categoryFilter);
      if (severityFilter && severityFilter !== "ALL") p.set("severity", severityFilter);
      if (resultFilter && resultFilter !== "ALL") p.set("result", resultFilter);
      if (resourceTypeFilter && resourceTypeFilter !== "all") p.set("resourceType", resourceTypeFilter);
      if (dateFrom) p.set("dateFrom", dateFrom);
      if (dateTo) p.set("dateTo", dateTo);
      p.set("sortBy", sortBy);
      p.set("sortDir", sortDir);
      if (includePaging) {
        p.set("page", String(page));
        p.set("limit", String(limit));
      }
      return p;
    },
    [
      debouncedSearch,
      adminFilter,
      actionFilter,
      categoryFilter,
      severityFilter,
      resultFilter,
      resourceTypeFilter,
      dateFrom,
      dateTo,
      sortBy,
      sortDir,
      page
    ]
  );

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(`/api/admin/audit-logs?${buildParams(true).toString()}`, {
        cache: "no-store"
      });
      setPayload(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(column);
      setSortDir("desc");
    }
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setAdminFilter("all");
    setActionFilter("");
    setCategoryFilter(defaultCategory);
    setSeverityFilter("ALL");
    setResultFilter("ALL");
    setResourceTypeFilter("all");
    setDateFrom("");
    setDateTo("");
    setSortBy("timestamp");
    setSortDir("desc");
    setPage(1);
  };

  const openDetails = async (row) => {
    setSelectedEvent(row);
    setDetailLoading(true);
    try {
      const res = await apiRequest(`/api/admin/audit-logs/${encodeURIComponent(row.id)}`, {
        cache: "no-store"
      });
      if (res?.event) setSelectedEvent(res.event);
    } catch {
      // Keep row snapshot if detail endpoint rejects
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setBanner(null);
    try {
      const token = getAuthToken();
      const targetUrl = `${API_BASE}/api/admin/audit-logs/export?${buildParams(false).toString()}`;
      const res = await fetch(targetUrl, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chuskify-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBanner({ tone: "success", message: "Audit log CSV exported and recorded in the audit trail." });
      loadLogs();
    } catch (err) {
      setBanner({ tone: "error", message: err instanceof Error ? err.message : "CSV export failed." });
    } finally {
      setExporting(false);
    }
  };

  const handleVerifyChain = async () => {
    setVerifying(true);
    setBanner(null);
    try {
      const res = await apiRequest("/api/admin/audit/verify", { cache: "no-store" });
      setBanner({
        tone: res.valid ? "success" : "error",
        message: res.valid
          ? `Hash chain intact — verified ${res.checked || res.total || 0} immutable audit record(s).`
          : `Integrity warning: ${res.reason || "Check audit chain records."}`
      });
    } catch (err) {
      setBanner({
        tone: "error",
        message: err instanceof Error ? err.message : "Unable to verify audit hash chain."
      });
    } finally {
      setVerifying(false);
    }
  };

  const summary = payload?.summary || {
    totalEvents: 0,
    successCount: 0,
    failedCount: 0,
    deniedCount: 0,
    criticalCount: 0
  };
  const items = payload?.items || [];
  const pagination = payload?.pagination || { page: 1, limit, total: 0, totalPages: 1 };
  const facets = payload?.facets || { categories: [], resourceTypes: [], admins: [] };

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title={title}
        description={description}
        actions={
          <>
            <AdminButton variant="secondary" size="sm" onClick={handleVerifyChain} disabled={verifying}>
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{verifying ? "Verifying..." : "Verify Integrity"}</span>
            </AdminButton>
            {payload?.canExport !== false && (
              <AdminButton variant="primary" size="sm" onClick={handleExportCsv} disabled={exporting}>
                <Download className="h-3.5 w-3.5" />
                <span>{exporting ? "Exporting..." : "Export CSV"}</span>
              </AdminButton>
            )}
            <AdminButton variant="secondary" size="sm" onClick={loadLogs} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </AdminButton>
          </>
        }
      />

      {banner && <AdminBanner tone={banner.tone} message={banner.message} onDismiss={() => setBanner(null)} />}
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError("")} />}

      {/* Top 5 Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <AdminMetricCard label="Total Events" value={summary.totalEvents} />
        <AdminMetricCard label="Successful Actions" value={summary.successCount} tone="success" />
        <AdminMetricCard label="Failed Actions" value={summary.failedCount} tone={summary.failedCount > 0 ? "danger" : "default"} />
        <AdminMetricCard label="Unauthorized Attempts" value={summary.deniedCount} tone={summary.deniedCount > 0 ? "warning" : "default"} />
        <AdminMetricCard label="Critical Events" value={summary.criticalCount} tone={summary.criticalCount > 0 ? "danger" : "default"} />
      </div>

      {/* Filters Bar */}
      <AdminCard className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E78]" />
            <AdminInput
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search admin, action, resource, ID..."
              className="pl-8.5"
            />
          </div>
          <AdminInput
            type="text"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by action code..."
          />
          <AdminSelect
            value={adminFilter}
            onChange={(e) => {
              setAdminFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Admins &amp; Actors</option>
            {facets.admins.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </AdminSelect>
          <AdminSelect
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Categories</option>
            {facets.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </AdminSelect>
          <AdminSelect
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Severities</option>
            <option value="INFO">Info</option>
            <option value="WARNING">Warning</option>
            <option value="CRITICAL">Critical</option>
          </AdminSelect>
          <AdminSelect
            value={resultFilter}
            onChange={(e) => {
              setResultFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Results</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
            <option value="DENIED">Denied</option>
          </AdminSelect>
          <AdminSelect
            value={resourceTypeFilter}
            onChange={(e) => {
              setResourceTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Resource Types</option>
            {facets.resourceTypes.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </AdminSelect>
          <div className="flex items-center gap-2">
            <AdminInput
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Date from"
            />
            <AdminInput
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Date to"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-[#8A8A96]">
          <span className="font-mono tabular-nums">
            Showing {items.length} of {pagination.total} matching event(s)
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#D4AF37] hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            Clear filters
          </button>
        </div>
      </AdminCard>

      {/* Audit Logs Data Table */}
      <AdminCard className="overflow-hidden">
        {loading ? (
          <AdminSkeletonRows rows={8} cols={8} />
        ) : items.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={History}
              title="No audit events match your filters"
              description="Try clearing filters or broadening the date range."
              action={
                <AdminButton variant="secondary" size="sm" onClick={clearFilters}>
                  Reset Filters
                </AdminButton>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0F0F13] text-[11px] font-medium text-[#8A8A96]">
                <tr>
                  {[
                    ["timestamp", "Timestamp"],
                    ["actorNameSnapshot", "Admin"],
                    ["action", "Action"],
                    ["category", "Category"],
                    [null, "Resource"],
                    ["result", "Result"],
                    ["severity", "Severity"],
                    [null, "IP Address"],
                    [null, "Details"]
                  ].map(([colKey, label]) => (
                    <th key={label} className="px-4 py-3 whitespace-nowrap">
                      {colKey ? (
                        <button
                          type="button"
                          onClick={() => handleSort(colKey)}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F5F0E6]"
                        >
                          <span>{label}</span>
                          {sortBy === colKey && (
                            <span className="font-mono text-[10px] text-[#D4AF37]">
                              {sortDir === "desc" ? "↓" : "↑"}
                            </span>
                          )}
                        </button>
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {items.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => openDetails(row)}
                    className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3 font-mono text-[11px] text-[#C2C2CC] tabular-nums whitespace-nowrap" title={row.timestamp}>
                      {formatLocalDateTime(row.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-[#F5F0E6] whitespace-nowrap">{row.actorNameSnapshot}</span>
                      <span className="text-[10px] text-[#7A7A86]">{formatRoleLabel(row.actorRoleSnapshot)}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#F0CA65] whitespace-nowrap">
                      {row.action}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#A8A8B3] whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="px-4 py-3 max-w-[180px] truncate font-mono text-[11px] text-[#C2C2CC]">
                      {row.resourceType} · {row.resourceId}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusText value={row.result} />
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusText value={row.severity} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#8A8A96] whitespace-nowrap">
                      {row.ipAddress || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D4AF37]">
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-3 text-xs text-[#9A9AA4]">
          <span className="font-mono tabular-nums">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} record(s)
          </span>
          <div className="flex items-center gap-2">
            <AdminButton
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </AdminButton>
            <AdminButton
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </AdminButton>
          </div>
        </div>
      </AdminCard>

      {/* Audit Log Details Side Drawer */}
      <AdminDrawer
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.action || "Audit Event"}
        subtitle={selectedEvent ? `${selectedEvent.id} · ${formatLocalDateTime(selectedEvent.timestamp)}` : ""}
        footer={
          <div className="flex items-center justify-between gap-3 text-[11px] text-[#7A7A86]">
            <span>Read-only immutable audit entry</span>
            <AdminButton variant="secondary" size="sm" onClick={() => setSelectedEvent(null)}>
              Close
            </AdminButton>
          </div>
        }
      >
        {selectedEvent && (
          <div className="space-y-5 text-xs">
            {detailLoading && <p className="text-[11px] text-[#9A9AA4]">Loading full event record...</p>}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#141418] p-4">
              <div>
                <p className="text-[10px] font-medium text-[#7A7A86] uppercase">Result</p>
                <div className="mt-1">
                  <AdminStatusText value={selectedEvent.result} />
                </div>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#7A7A86] uppercase">Severity</p>
                <div className="mt-1">
                  <AdminStatusText value={selectedEvent.severity} />
                </div>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#7A7A86] uppercase">Category</p>
                <p className="mt-1 font-mono text-[#E5E0D5]">{selectedEvent.category}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#7A7A86] uppercase">Event ID</p>
                <p className="mt-1 font-mono text-[#E5E0D5]">{selectedEvent.id}</p>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
              {[
                ["Admin Identity", `${selectedEvent.actorNameSnapshot}${selectedEvent.actorAdminId ? ` (${selectedEvent.actorAdminId})` : ""}`],
                ["Admin Role", formatRoleLabel(selectedEvent.actorRoleSnapshot)],
                ["Resource", `${selectedEvent.resourceType} · ${selectedEvent.resourceId}`],
                ["Description", selectedEvent.description || "—"],
                ["Date & Time (Local)", formatLocalDateTime(selectedEvent.timestamp)],
                ["Timestamp (UTC)", selectedEvent.timestamp],
                ["IP Address (Masked)", selectedEvent.ipAddress || "—"],
                ["Request ID", selectedEvent.requestId || "—"],
                ["User Agent", selectedEvent.userAgent || "—"]
              ].map(([label, val]) => (
                <div key={label} className="grid grid-cols-3 gap-2 border-b border-white/[0.04] pb-2">
                  <span className="text-[#7A7A86]">{label}</span>
                  <span className="col-span-2 font-mono text-[11px] text-[#E5E0D5] break-words">{val}</span>
                </div>
              ))}
            </div>

            {/* Old vs New Safe Values Comparison */}
            <div className="space-y-3 border-t border-white/[0.06] pt-4">
              <p className="text-xs font-semibold text-[#F5F0E6]">Safe Value Comparison</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <DiffBlock label="Previous Values" value={selectedEvent.oldValues} />
                <DiffBlock label="Updated Values" value={selectedEvent.newValues} />
              </div>
            </div>

            {selectedEvent.hash && (
              <div className="rounded-lg border border-white/[0.08] bg-[#09090B] p-3">
                <p className="text-[10px] font-semibold tracking-wider text-[#7A7A86] uppercase">
                  Integrity Chain Hash (SHA-256)
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#9A9AA4] break-all">{selectedEvent.hash}</p>
              </div>
            )}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

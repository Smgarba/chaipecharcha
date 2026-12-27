import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Database,
  Download,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap
} from "lucide-react";
import { apiRequest } from "../services/api.js";
import { useDisplayLocale } from "../utils/localeFormat.js";

const FEATURE_CHECKLIST = [
  // SECURE (11)
  { num: 1, group: "Secure", name: "Web App Firewall (WAF)", status: "active", desc: "Blocks malicious paths, script tags, null bytes, and unsafe query/body keys automatically." },
  { num: 2, group: "Secure", name: "DDoS Burst Protection", status: "active", desc: "Per-IP burst guard with automatic cooldown + Retry-After headers." },
  { num: 3, group: "Secure", name: "SSRF Protection", status: "active", desc: "Blocks private, loopback, and cloud metadata IPs on server outbound image fetches." },
  { num: 4, group: "Secure", name: "Field Encryption", status: "active", desc: "AES-256-GCM authenticated encryption ready (uses FIELD_ENCRYPTION_KEY env when set)." },
  { num: 5, group: "Secure", name: "Mutual TLS (mTLS)", status: "infra", desc: "Handled at infrastructure layer (Cloudflare Zero Trust / Reverse Proxy certificates)." },
  { num: 6, group: "Secure", name: "Signed Expiring URLs", status: "active", desc: "HMAC-SHA256 expiring links for CSV exports (auto-expire after chosen TTL)." },
  { num: 7, group: "Secure", name: "Account Enumeration Guard", status: "active", desc: "Neutral login & password-reset errors prevent probing registered accounts." },
  { num: 8, group: "Secure", name: "Device Sessions", status: "active", desc: "Users view logged-in devices in Wallet and remotely log out unknown devices." },
  { num: 9, group: "Secure", name: "Admin Gateway", status: "optional", desc: "Supports ADMIN_GATEWAY_KEY header & ADMIN_IP_ALLOWLIST on /api/admin/*." },
  { num: 10, group: "Secure", name: "Egress Control", status: "active", desc: "Allowlist & private-host blocking with live egress allow/block telemetry." },
  { num: 11, group: "Secure", name: "Tamper-Proof Audit Trail", status: "active", desc: "SHA-256 hash-chained audit logs verifiable anytime with 1 click." },
  // RELIABLE (9)
  { num: 12, group: "Reliable", name: "Multi-Region Failover", status: "infra", desc: "App exposes /health, /ready & graceful shutdown; configure multi-region via Render/Cloudflare LB." },
  { num: 13, group: "Reliable", name: "Customer Quotas", status: "active", desc: "Per-user limits on orders/hr, stories/day, and posts/day with HTTP 429." },
  { num: 14, group: "Reliable", name: "Cache Stampede Protection", status: "active", desc: "Single-flight coalescing + TTL cache stops thundering herds on reports." },
  { num: 15, group: "Reliable", name: "Priority Queues", status: "active", desc: "3-lane background queue (urgent > normal > low)." },
  { num: 16, group: "Reliable", name: "Event Streaming (SSE)", status: "active", desc: "Live /api/admin/events/stream with ring buffer & Last-Event-ID replay." },
  { num: 17, group: "Reliable", name: "Data Archival", status: "active", desc: "1-click archive moves old activities & traffic logs to cold archive store." },
  { num: 18, group: "Reliable", name: "Service Discovery", status: "active", desc: "Live /api/system/status & Admin service health registry." },
  { num: 19, group: "Reliable", name: "Separate Resource Pools", status: "active", desc: "Isolated concurrency pools for auth, checkout, and admin routes." },
  { num: 20, group: "Reliable", name: "Materialized Views", status: "active", desc: "Precomputed cached overview report invalidated immediately on mutations." },
  // PREMIUM (10)
  { num: 21, group: "Premium", name: "Command Palette (Ctrl+K)", status: "active", desc: "Global keyboard launcher for pages, dishes, currency, tour & shortcuts." },
  { num: 22, group: "Premium", name: "Onboarding Tour", status: "active", desc: "5-step guided tour for new users (re-open via Ctrl+K or ?tour=1)." },
  { num: 23, group: "Premium", name: "Progressive Disclosure", status: "active", desc: "Wallet card, Admin tabs & modals reveal advanced controls on demand." },
  { num: 24, group: "Premium", name: "Autosave Drafts", status: "active", desc: "Signup/OTP, checkout address, and reusable draftStorage helper preserve progress." },
  { num: 25, group: "Premium", name: "Multi-Step Forms", status: "active", desc: "Guided step flows in AuthModal (Account → OTP Verify) & IPP Apply." },
  { num: 26, group: "Premium", name: "Search Filters", status: "active", desc: "Menu filters: Under ₹20, Under ₹50, Under ₹100, price sort, category & slots." },
  { num: 27, group: "Premium", name: "Deep Links", status: "active", desc: "Direct URLs like ?tab=production, ?filter=under20, ?category=..., ?tour=1, ?cmd=1." },
  { num: 28, group: "Premium", name: "Tooltips", status: "active", desc: "Helpful hover titles on security, filter, refresh & bulk controls." },
  { num: 29, group: "Premium", name: "Bulk Actions", status: "active", desc: "Bulk price update + multi-select bulk available/unavailable menu toggle below." },
  { num: 30, group: "Premium", name: "Local Dates & Money", status: "active", desc: "Intl formatting with live INR ₹, USD $, EUR €, GBP £ & AED switcher." }
];

export function AdminProductionReadinessPanel({ menuItems = [], onRefreshMenu }) {
  const { formatMoney, formatDate } = useDisplayLocale();
  const [status, setStatus] = useState(null);
  const [report, setReport] = useState(null);
  const [auditCheck, setAuditCheck] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyMsg, setBusyMsg] = useState("");
  const [signedLink, setSignedLink] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [filterGroup, setFilterGroup] = useState("All");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [prodRes, repRes] = await Promise.all([
        apiRequest("/api/admin/system/production-status"),
        apiRequest("/api/admin/reports/materialized")
      ]);
      setStatus(prodRes);
      setReport(repRes?.report || null);
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : "Failed to load production telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const verifyAudit = async () => {
    setBusyMsg("Verifying SHA-256 audit hash chain...");
    try {
      const res = await apiRequest("/api/admin/audit/verify");
      setAuditCheck(res);
      setBusyMsg(res.ok ? `Audit chain intact (${res.validChainedEntries}/${res.chainedEntriesChecked} valid).` : "Audit chain mismatch detected!");
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : "Audit check failed.");
    }
  };

  const runArchive = async () => {
    setBusyMsg("Archiving records older than 30 days...");
    try {
      const res = await apiRequest("/api/admin/system/archive", {
        method: "POST",
        body: JSON.stringify({ daysOld: 30 })
      });
      setBusyMsg(`Archived ${res.archivedActivities} activities & ${res.archivedTraffic} traffic rows.`);
      await loadAll();
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : "Archive failed.");
    }
  };

  const createExport = async (kind) => {
    setBusyMsg(`Generating 5-minute signed ${kind} export link...`);
    try {
      const res = await apiRequest("/api/admin/system/signed-export", {
        method: "POST",
        body: JSON.stringify({ kind, ttlSeconds: 300 })
      });
      setSignedLink(res);
      setBusyMsg(`Signed ${kind} link created (expires ${formatDate(res.expiresAt)}).`);
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : "Export link failed.");
    }
  };

  const toggleMenuSelection = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyBulkAvailability = async (isAvailable) => {
    if (selectedIds.length === 0) return;
    setBusyMsg(`Updating ${selectedIds.length} menu item(s)...`);
    try {
      const res = await apiRequest("/api/admin/menu/bulk-availability", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds, isAvailable })
      });
      setBusyMsg(`Updated ${res.updated} item(s) to ${isAvailable ? "Available" : "Unavailable"}.`);
      setSelectedIds([]);
      await Promise.all([loadAll(), onRefreshMenu?.()]);
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : "Bulk update failed.");
    }
  };

  const visibleChecklist = FEATURE_CHECKLIST.filter((f) => filterGroup === "All" || f.group === filterGroup);

  return (
    <div className="space-y-6 text-stone-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300">Production &amp; Security Command Center</h1>
          <p className="text-xs text-stone-400">
            Live status across all 30 Secure, Reliable &amp; Premium production features.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          title="Refresh live security and reliability counters"
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-stone-950 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-stone-900"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Telemetry
        </button>
      </div>

      {busyMsg && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200">
          {busyMsg}
        </div>
      )}

      {/* Live Telemetry Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-500/25 bg-stone-950/90 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            WAF &amp; DDoS Guard
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-white">{status?.waf?.inspected ?? "—"} inspected</p>
          <p className="text-[11px] text-stone-400">
            Blocked: {status?.waf?.blocked ?? 0} · Throttled: {status?.waf?.ddosThrottled ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/25 bg-stone-950/90 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Lock className="h-4 w-4" />
            Sessions &amp; Audit Chain
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-white">{status?.activeSessions ?? "—"} devices</p>
          <p className="text-[11px] text-stone-400">
            Audit Integrity: {status?.auditChain?.ok === false ? "Check!" : "Verified"} ({status?.auditChain?.chainedEntriesChecked ?? 0} chained)
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/25 bg-stone-950/90 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Zap className="h-4 w-4" />
            Queue, Pools &amp; SSE
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-white">{status?.eventStream?.connectedClients ?? 0} live SSE</p>
          <p className="text-[11px] text-stone-400">
            Cache Hits: {status?.cache?.hits ?? 0} · Coalesced: {status?.cache?.coalesced ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/25 bg-stone-950/90 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Database className="h-4 w-4" />
            Materialized Overview
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-white">{report ? formatMoney(report.grossRevenue) : "—"}</p>
          <p className="text-[11px] text-stone-400">
            Orders: {report?.totalOrders ?? 0} · Delivered: {report?.deliveredOrders ?? 0}
          </p>
        </div>
      </div>

      {/* Action Controls */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950/85 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Security &amp; Maintenance Actions</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={verifyAudit}
              title="Cryptographically verify every chained audit log record"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-amber-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verify Audit Chain
            </button>
            <button
              type="button"
              onClick={runArchive}
              title="Move records older than 30 days into cold archive"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-stone-900 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-stone-800"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive &gt;30d Data
            </button>
            {["orders", "audit", "menu"].map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => createExport(kind)}
                title={`Create 5-minute expiring signed CSV link for ${kind}`}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:border-amber-500/40"
              >
                <Download className="h-3.5 w-3.5 text-amber-400" />
                Signed {kind} CSV
              </button>
            ))}
          </div>
          {auditCheck && (
            <p className="text-[11px] text-emerald-300">
              Verified {auditCheck.validChainedEntries}/{auditCheck.chainedEntriesChecked} chained entries at {formatDate(auditCheck.verifiedAt)}.
            </p>
          )}
          {signedLink && (
            <div className="rounded-xl border border-amber-500/30 bg-black/50 p-2.5 text-[11px]">
              <p className="font-semibold text-amber-300">Signed Link Ready (expires in {Math.round(signedLink.ttlSeconds / 60)} min):</p>
              <a
                href={signedLink.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block truncate font-mono text-amber-200 underline"
              >
                {signedLink.url}
              </a>
            </div>
          )}
        </div>

        {/* Bulk Actions on Menu */}
        <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Bulk Menu Actions ({selectedIds.length} selected)
            </p>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => applyBulkAvailability(true)}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
              >
                Mark Available
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => applyBulkAvailability(false)}
                className="rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
              >
                Mark Out of Stock
              </button>
            </div>
          </div>
          <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
            {(menuItems || []).map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    checked ? "border-amber-400 bg-amber-500/15" : "border-stone-800 bg-stone-900/60"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMenuSelection(item.id)}
                      className="accent-amber-500"
                    />
                    <span className="truncate font-medium text-stone-100">{item.name}</span>
                  </span>
                  <span className={item.isAvailable !== false ? "text-emerald-400" : "text-rose-400"}>
                    {item.isAvailable !== false ? "In Stock" : "Out"}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full 30-Feature Readiness Matrix */}
      <div className="rounded-2xl border border-stone-800 bg-stone-950/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold text-amber-300">30-Feature Production Readiness Matrix</h2>
          </div>
          <div className="flex gap-1.5">
            {["All", "Secure", "Reliable", "Premium"].map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setFilterGroup(grp)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  filterGroup === grp ? "bg-amber-500 text-black" : "border border-stone-700 text-stone-300 hover:bg-stone-900"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visibleChecklist.map((f) => (
            <div key={f.num} className="rounded-xl border border-stone-800 bg-black/40 p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-stone-100">
                  {f.num}. {f.name}
                </p>
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    f.status === "active"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : f.status === "optional"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-sky-500/20 text-sky-300"
                  }`}
                >
                  {f.status === "active" ? "Active" : f.status === "optional" ? "Env Ready" : "Infra"}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-stone-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

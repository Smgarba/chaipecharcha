import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  Globe,
  Instagram,
  Link2,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  Trash2,
  UserPlus
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const CHANNEL_OPTIONS = [
  { key: "qr_scan", label: "QR Code Scan", color: "bg-emerald-600" },
  { key: "instagram", label: "Instagram", color: "bg-pink-600" },
  { key: "direct", label: "Direct / Website Search", color: "bg-sky-600" },
  { key: "whatsapp", label: "WhatsApp", color: "bg-green-600" },
  { key: "google_search", label: "Google / Web Search", color: "bg-[#D4AF37]" },
  { key: "youtube", label: "YouTube", color: "bg-rose-600" },
  { key: "facebook", label: "Facebook", color: "bg-blue-600" },
  { key: "referral_link", label: "Referral Link", color: "bg-violet-600" }
];

const CHANNEL_COLOR = Object.fromEntries(CHANNEL_OPTIONS.map((c) => [c.key, c.color]));

function buildTrackedUrl(link, baseOrigin) {
  const origin = baseOrigin || (typeof window !== "undefined" ? window.location.origin : "https://chuskify.live");
  const path = link.targetPath && link.targetPath.startsWith("/") ? link.targetPath : "/";
  const url = new URL(`${origin}${path}`);
  const channelToSrc = {
    qr_scan: "qr",
    instagram: "instagram",
    direct: "direct",
    whatsapp: "whatsapp",
    google_search: "google",
    youtube: "youtube",
    facebook: "facebook",
    referral_link: "referral"
  };
  url.searchParams.set("src", channelToSrc[link.channel] || "referral");
  if (link.channel === "qr_scan") {
    url.searchParams.set("utm_medium", "qr");
    url.searchParams.set("qr", "1");
  } else {
    url.searchParams.set("utm_source", channelToSrc[link.channel] || "referral");
  }
  url.searchParams.set("ref", link.code);
  return url.toString();
}

export function AdminTrafficAnalyticsPanel() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [baseDomain, setBaseDomain] = useState("https://www.chuskify.live");

  // Create new referral link form
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newChannel, setNewChannel] = useState("qr_scan");
  const [newPath, setNewPath] = useState("/");
  const [creating, setCreating] = useState(false);

  const [copiedId, setCopiedId] = useState("");
  const [qrPreview, setQrPreview] = useState(null); // { link, url, dataUrl }

  const load = useCallback(async (selectedRange = range) => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(`/api/admin/analytics/sources?range=${encodeURIComponent(selectedRange)}`);
      setData(res);
    } catch (err) {
      if (err?.status === 404) {
        setError("Traffic & QR Analytics route is not live on the backend yet. Redeploy api.chuskify.live with the latest backend code to enable this section.");
      } else {
        setError(err instanceof Error ? err.message : "Could not load traffic analytics.");
      }
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load(range);
  }, [range, load]);

  const maxDayTotal = useMemo(() => {
    const arr = data?.dayWise || [];
    return Math.max(1, ...arr.map((d) => d.total || 0));
  }, [data]);

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), 1800);
    } catch {
      // ignore
    }
  };

  const handleShowQr = async (link) => {
    const url = buildTrackedUrl(link, baseDomain);
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 512,
        margin: 2,
        color: { dark: "#06231C", light: "#FFFFFF" }
      });
      setQrPreview({ link, url, dataUrl });
    } catch {
      setError("Could not generate QR code image.");
    }
  };

  const handleDownloadQr = () => {
    if (!qrPreview?.dataUrl) return;
    const a = document.createElement("a");
    a.href = qrPreview.dataUrl;
    a.download = `chuskify-qr-${qrPreview.link.code.toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError("");
    try {
      await apiRequest("/api/admin/analytics/links", {
        method: "POST",
        body: JSON.stringify({
          name: newName.trim(),
          code: newCode.trim() || undefined,
          channel: newChannel,
          targetPath: newPath.trim() || "/"
        })
      });
      setNewName("");
      setNewCode("");
      setNewPath("/");
      await load(range);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create link.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteLink = async (id) => {
    try {
      await apiRequest(`/api/admin/analytics/links/${id}`, { method: "DELETE" });
      await load(range);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete link.");
    }
  };

  const summary = data?.summary || {};
  const breakdown = data?.breakdown || [];
  const dayWise = data?.dayWise || [];
  const links = data?.links || [];
  const recentEvents = data?.recentEvents || [];
  const recentRegistrations = data?.recentRegistrations || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Share2 className="h-6 w-6 text-emerald-400" />
            Traffic Sources &amp; QR Referral Analytics
          </h1>
          <p className="text-xs text-[#9A9AA4]">
            Track QR Code Scans, Instagram, Direct Website Search, WhatsApp, YouTube, Google &amp; create custom referral links with downloadable QR codes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "today", label: "Today" },
            { id: "7d", label: "7 Days" },
            { id: "30d", label: "30 Days" },
            { id: "90d", label: "90 Days" }
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                range === r.id
                  ? "bg-emerald-700 text-white"
                  : "border border-white/[0.12] bg-[#121216] text-[#D5D5DC] hover:bg-white/[0.05]"
              }`}
            >
              {r.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => load(range)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] text-[#09090B] px-3 py-1.5 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-400">
          {error}
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-4">
          <p className="text-[11px] font-medium text-[#9A9AA4]">Total Visits ({range})</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{summary.totalVisits || 0}</p>
          <p className="text-[10px] text-[#7A7A86]">Today: {summary.todayVisits || 0} · Unique: {summary.uniqueVisitors || 0}</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
            <QrCode className="h-3.5 w-3.5" /> QR Code Scans
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {summary.qrScans || 0}
          </p>
          <p className="text-[10px] text-emerald-800/75">
            Hits: {summary.totalQrScanHits || summary.qrScans || 0} · Unique: {summary.uniqueQrScanners || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-teal-800">
            <UserPlus className="h-3.5 w-3.5" /> QR Registrations
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-teal-700">
            {summary.qrRegistrations || 0}
          </p>
          <p className="text-[10px] text-teal-800/75">
            {summary.qrConversionPct || 0}% scan-to-signup
          </p>
        </div>
        <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-violet-800">
            <UserPlus className="h-3.5 w-3.5" /> Total Signups
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-violet-700">
            {summary.totalRegistrations || 0}
          </p>
          <p className="text-[10px] text-violet-800/75">
            IG: {summary.instagramRegistrations || 0} · Direct: {summary.directRegistrations || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-pink-800">
            <Instagram className="h-3.5 w-3.5" /> Instagram
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-pink-700">
            {summary.instagramVisits || 0}
          </p>
          <p className="text-[10px] text-pink-800/75">
            Signups: {summary.instagramRegistrations || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-sky-300">
            <Globe className="h-3.5 w-3.5" /> Direct / Other
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-400">
            {(summary.directVisits || 0) +
              (summary.googleVisits || 0) +
              (summary.whatsappVisits || 0) +
              (summary.youtubeVisits || 0) +
              (summary.facebookVisits || 0) +
              (summary.referralVisits || 0)}
          </p>
          <p className="text-[10px] text-sky-800/75">
            Direct: {summary.directVisits || 0} · Signups: {(summary.directRegistrations || 0) + (summary.otherRegistrations || 0)}
          </p>
        </div>
      </div>

      {/* Breakdown Bars + Day-wise Trend */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5 lg:col-span-5">
          <h2 className="text-sm font-bold">Source Breakdown (Visits &amp; Signups)</h2>
          <div className="mt-4 space-y-3">
            {breakdown.map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">{row.label}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {row.count} <span className="text-[#7A7A86]">({row.sharePct}%)</span>
                    <span className="ml-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                      {row.registrations || 0} reg
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#18181D]">
                  <div
                    className={`h-full rounded-full transition-all ${CHANNEL_COLOR[row.key] || "bg-emerald-600"}`}
                    style={{ width: `${row.sharePct > 0 ? Math.max(4, row.sharePct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Day-Wise Traffic Trend</h2>
            <div className="flex items-center gap-3 text-[11px] text-[#9A9AA4]">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> QR</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-pink-600" /> IG</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-sky-600" /> Direct</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#D4AF37]" /> Other</span>
            </div>
          </div>
          <div className="mt-4 grid h-40 grid-cols-7 items-end gap-2 sm:grid-cols-14">
            {dayWise.map((d) => {
              const totalPct = d.total > 0 ? Math.max(10, Math.round((d.total / maxDayTotal) * 100)) : 3;
              const qrPct = d.total > 0 ? (d.qr_scan / d.total) * 100 : 0;
              const igPct = d.total > 0 ? (d.instagram / d.total) * 100 : 0;
              const dirPct = d.total > 0 ? (d.direct / d.total) * 100 : 0;
              const othPct = d.total > 0 ? (d.other / d.total) * 100 : 0;
              return (
                <div
                  key={d.day}
                  className="flex h-full flex-col items-center justify-end gap-1"
                  title={`${d.day}: ${d.total} visits (QR: ${d.qr_scan}, IG: ${d.instagram}, Direct: ${d.direct}, Other: ${d.other})`}
                >
                  <span className="font-mono text-[9px] text-[#9A9AA4]">{d.total > 0 ? d.total : ""}</span>
                  <div
                    className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-white/[0.08]"
                    style={{ height: `${totalPct}%` }}
                  >
                    {othPct > 0 && <div className="w-full bg-[#D4AF37]" style={{ height: `${othPct}%` }} />}
                    {dirPct > 0 && <div className="w-full bg-sky-600" style={{ height: `${dirPct}%` }} />}
                    {igPct > 0 && <div className="w-full bg-pink-600" style={{ height: `${igPct}%` }} />}
                    {qrPct > 0 && <div className="w-full bg-emerald-600" style={{ height: `${qrPct}%` }} />}
                  </div>
                  <span className="text-[9px] text-[#9A9AA4]">{d.label.slice(0, 2)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Trackable Referral Links & QR Code Generator */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Link2 className="h-4 w-4 text-emerald-400" />
              Referral Links &amp; QR Codes
            </h2>
            <p className="text-xs text-[#9A9AA4]">
              Share these tracked links on Instagram, WhatsApp, YouTube or download printable QR codes for posters/tables.
            </p>
          </div>
          <select
            value={baseDomain}
            onChange={(e) => setBaseDomain(e.target.value)}
            className="rounded-lg border border-white/[0.12] bg-[#121216] px-2.5 py-1.5 font-mono text-[11px]"
          >
            <option value="https://www.chuskify.live">https://www.chuskify.live</option>
            <option value="https://chuskify.live">https://chuskify.live</option>
            {typeof window !== "undefined" && (
              <option value={window.location.origin}>{window.location.origin} (Current)</option>
            )}
          </select>
        </div>

        <form onSubmit={handleCreateLink} className="mt-4 grid gap-2.5 rounded-xl border border-white/[0.08] bg-[#0F0F13] p-3.5 sm:grid-cols-5">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Campaign Name (e.g. Sarafa Poster QR)"
            className="rounded-lg border border-white/[0.12] bg-[#121216] px-3 py-2 text-xs sm:col-span-2"
          />
          <select
            value={newChannel}
            onChange={(e) => setNewChannel(e.target.value)}
            className="rounded-lg border border-white/[0.12] bg-[#121216] px-2.5 py-2 text-xs"
          >
            {CHANNEL_OPTIONS.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24))}
            placeholder="Code (e.g. SARAFAQR)"
            className="rounded-lg border border-white/[0.12] bg-[#121216] px-3 py-2 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Link
          </button>
        </form>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] text-[#9A9AA4]">
              <tr>
                <th className="py-2 pr-3">Campaign / Name</th>
                <th className="py-2 pr-3">Channel</th>
                <th className="py-2 pr-3">Tracked Referral Link</th>
                <th className="py-2 pr-3 text-right">Scans / Visits ({range})</th>
                <th className="py-2 pr-3 text-right">Registrations</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {links.map((link) => {
                const fullUrl = buildTrackedUrl(link, baseDomain);
                return (
                  <tr key={link.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-bold">{link.name}</p>
                      <p className="font-mono text-[10px] text-[#7A7A86]">Code: {link.code}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${CHANNEL_COLOR[link.channel] || "bg-stone-600"}`}>
                        {CHANNEL_OPTIONS.find((c) => c.key === link.channel)?.label || link.channel}
                      </span>
                    </td>
                    <td className="max-w-[260px] py-2.5 pr-3">
                      <code className="block truncate rounded bg-[#18181D] px-2 py-1 text-[10.5px] text-[#D5D5DC]">
                        {fullUrl}
                      </code>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">
                      {link.rangeVisits || 0}
                      <span className="block text-[10px] font-normal text-[#7A7A86]">
                        Total Hits: {link.totalScans || link.clicks || 0}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums text-teal-700">
                      {link.rangeRegistrations || 0}
                      <span className="block text-[10px] font-normal text-[#7A7A86]">
                        All: {link.totalRegistrations || 0} · {link.conversionPct || 0}%
                      </span>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(link.id, fullUrl)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1 text-[11px] font-semibold hover:bg-white/[0.05]"
                        >
                          {copiedId === link.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                          {copiedId === link.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShowQr(link)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                        >
                          <QrCode className="h-3 w-3" />
                          QR
                        </button>
                        {!String(link.id).startsWith("tlnk_qr_main") && (
                          <button
                            type="button"
                            onClick={() => handleDeleteLink(link.id)}
                            aria-label="Delete link"
                            className="rounded-lg border border-rose-500/25 p-1 text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Traffic Visits + Recent Signups by Source */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5 lg:col-span-7">
          <h2 className="text-sm font-bold">Recent Traffic Visits</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[11px] text-[#9A9AA4]">
                <tr>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Page</th>
                  <th className="py-2">Area / Device</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recentEvents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#9A9AA4]">
                      No tracked source visits yet in this range. Share a referral link or scan a QR code to see live entries!
                    </td>
                  </tr>
                ) : (
                  recentEvents.slice(0, 40).map((ev) => (
                    <tr key={ev.id}>
                      <td className="whitespace-nowrap py-2 pr-3 font-mono text-[11px] text-[#9A9AA4]">
                        {new Date(ev.timestamp).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-2 pr-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${CHANNEL_COLOR[ev.source] || "bg-stone-600"}`}>
                          {ev.sourceLabel}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11px]">{ev.refCode || "—"}</td>
                      <td className="py-2 pr-3 font-mono text-[11px] text-[#A8A8B3]">{ev.path || "/"}</td>
                      <td className="py-2 text-[11px] text-[#9A9AA4]">{ev.area || "Indore"} · {ev.device || "Mobile"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5 lg:col-span-5">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <UserPlus className="h-4 w-4 text-teal-600" />
            Recent Signups by Source
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[11px] text-[#9A9AA4]">
                <tr>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recentRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#9A9AA4]">
                      No attributed registrations yet in this range.
                    </td>
                  </tr>
                ) : (
                  recentRegistrations.map((reg) => (
                    <tr key={reg.id}>
                      <td className="py-2 pr-3 font-semibold">{reg.userName}</td>
                      <td className="py-2 pr-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${CHANNEL_COLOR[reg.source] || "bg-stone-600"}`}>
                          {reg.sourceLabel}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11px]">{reg.refCode || "—"}</td>
                      <td className="whitespace-nowrap py-2 font-mono text-[10.5px] text-[#9A9AA4]">
                        {new Date(reg.timestamp).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Printable QR Modal */}
      {qrPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setQrPreview(null)}>
          <div
            className="w-full max-w-sm rounded-2xl border border-emerald-500/30 bg-[#121216] p-6 text-center text-[#F5F0E6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold">{qrPreview.link.name}</h3>
            <p className="mt-1 font-mono text-[11px] text-emerald-400">Code: {qrPreview.link.code}</p>
            <div className="mt-4 flex justify-center rounded-xl border border-white/[0.08] bg-[#121216] p-3">
              <img src={qrPreview.dataUrl} alt={qrPreview.link.name} className="h-56 w-56" />
            </div>
            <p className="mt-2 break-all font-mono text-[10px] text-[#9A9AA4]">{qrPreview.url}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => setQrPreview(null)}
                className="rounded-xl border border-white/[0.12] py-2.5 text-xs font-semibold text-[#D5D5DC] hover:bg-white/[0.05]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Monitor, RefreshCw, Smartphone, Tablet, Users } from "lucide-react";
import { apiRequest } from "../services/api.js";

function AdminLiveMapPanel() {
  const [range, setRange] = useState("monthly");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const load = useCallback(async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/api/admin/analytics/live?range=${encodeURIComponent(selectedRange)}`);
      setData(res);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load(range);
    const timer = window.setInterval(() => load(range), 30000);
    return () => window.clearInterval(timer);
  }, [range, load]);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current).setView([22.7196, 75.8577], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layerGroupRef.current || !data) return;
    const group = layerGroupRef.current;
    group.clearLayers();
    for (const area of data.areas || []) {
      if (typeof area.lat !== "number" || typeof area.lng !== "number") continue;
      const radius = Math.min(900, Math.max(220, 200 + (area.orders || 0) * 65 + (area.visitors || 0) * 35));
      const color = area.activeNow > 0 ? "#047857" : "#b45309";
      L.circle([area.lat, area.lng], {
        radius,
        color,
        fillColor: color,
        fillOpacity: 0.25,
        weight: 2
      })
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;"><strong>${area.area}</strong><br/>Active Now: ${area.activeNow}<br/>Total Visitors: ${area.visitors}<br/>Orders: ${area.orders}<br/>Revenue: ₹${area.revenue}</div>`
        )
        .addTo(group);
    }
  }, [data]);

  const summary = data?.summary || {};
  const areas = data?.areas || [];
  const devices = data?.devices || { Mobile: 0, Desktop: 0, Tablet: 0 };
  const topPages = data?.topPages || [];
  const activeVisitors = data?.activeVisitors || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-stone-950">
            <MapPin className="h-5 w-5 text-emerald-400" />
            Live Visitors &amp; Area Map (₹0 Free Stack)
          </h2>
          <p className="text-xs text-[#9A9AA4]">
            Powered by Leaflet + OpenStreetMap + Socket.IO — zero paid Google Maps API key required.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {["daily", "weekly", "monthly"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                range === r ? "bg-emerald-700 text-white" : "border border-white/[0.12] bg-[#121216] text-[#D5D5DC]"
              }`}
            >
              {r}
            </button>
          ))}
          <button type="button" onClick={() => load(range)} className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] text-[#09090B] px-3 py-1.5 text-xs font-semibold">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
          <p className="text-xs text-[#9A9AA4]">Active Visitors (5m)</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">{summary.activeNow || 0}</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
          <p className="text-xs text-[#9A9AA4]">Tracked Sessions</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{summary.totalTrackedVisitors || 0}</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
          <p className="text-xs text-[#9A9AA4]">Orders ({range})</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{summary.totalOrdersInRange || 0}</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
          <p className="text-xs text-[#9A9AA4]">Area Revenue ({range})</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">₹{(summary.totalRevenueInRange || 0).toLocaleString("en-IN")}</p>
        </div>
      </div>

      {/* Interactive Indore Map */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#121216]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-xs">
          <span className="font-bold text-stone-950">Interactive Indore Heat Zones (OpenStreetMap)</span>
          <span className="text-[#9A9AA4]">Green = Active Visitors · Amber = Historical Orders</span>
        </div>
        <div ref={mapElRef} className="h-[360px] w-full z-0" />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Area-wise Orders & Traffic */}
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#121216] lg:col-span-7">
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0F0F13] uppercase text-[#9A9AA4]">
                <th className="px-4 py-3">Indore Area</th>
                <th className="px-4 py-3">Active Now</th>
                <th className="px-4 py-3">Visitors</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {areas.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-[#9A9AA4]">No area traffic tracked yet.</td></tr>
              ) : areas.map((a) => (
                <tr key={a.area}>
                  <td className="px-4 py-3 font-semibold">{a.area}</td>
                  <td className="px-4 py-3 font-mono font-bold text-emerald-400">{a.activeNow}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{a.visitors}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{a.orders}</td>
                  <td className="px-4 py-3 font-mono font-bold tabular-nums">₹{a.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Devices & Top Pages */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#9A9AA4]">Devices</h3>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-[#0F0F13] p-2.5">
                <Smartphone className="mx-auto h-4 w-4 text-[#D4AF37]" />
                <p className="mt-1 font-mono font-bold">{devices.Mobile || 0}</p>
                <p className="text-[11px] text-[#9A9AA4]">Mobile</p>
              </div>
              <div className="rounded-lg bg-[#0F0F13] p-2.5">
                <Monitor className="mx-auto h-4 w-4 text-[#D4AF37]" />
                <p className="mt-1 font-mono font-bold">{devices.Desktop || 0}</p>
                <p className="text-[11px] text-[#9A9AA4]">Desktop</p>
              </div>
              <div className="rounded-lg bg-[#0F0F13] p-2.5">
                <Tablet className="mx-auto h-4 w-4 text-[#D4AF37]" />
                <p className="mt-1 font-mono font-bold">{devices.Tablet || 0}</p>
                <p className="text-[11px] text-[#9A9AA4]">Tablet</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#9A9AA4]">Top Pages</h3>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {topPages.map((p) => (
                <li key={p.path} className="flex justify-between font-mono">
                  <span className="truncate pr-2 text-[#D5D5DC]">{p.path}</span>
                  <span className="font-bold">{p.views}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Active Visitor Feed */}
      <div className="rounded-xl border border-white/[0.08] bg-[#121216] p-4">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A9AA4]">
          <Users className="h-3.5 w-3.5" /> Live Sessions Right Now
        </h3>
        <div className="mt-3 divide-y divide-white/[0.05] text-xs">
          {activeVisitors.length === 0 ? (
            <p className="py-4 text-[#9A9AA4]">No active visitor pings in the last 5 minutes.</p>
          ) : activeVisitors.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-semibold">{v.userName} · <span className="text-[#9A9AA4]">{v.area}</span></span>
              <span className="font-mono text-[11px] text-[#9A9AA4]">{v.path} · {v.device}/{v.browser} · {v.locationSource}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export { AdminLiveMapPanel };

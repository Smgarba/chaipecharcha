import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Download, RefreshCw } from "lucide-react";
import { AdminSipAnalyticsSection } from "../../components/AdminSipAnalyticsSection.jsx";
import { apiRequest } from "../../services/api.js";
import { downloadCsv } from "../../utils/exportReports.js";
import { formatInr, formatShortDate } from "./adminConfig.js";
import {
  AdminBanner,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminMetricCard,
  AdminSectionHeader,
  AdminSkeletonRows,
  AdminStatusText
} from "./AdminUI.jsx";

export function AdminOverviewView({ data, onNavigateTab, onAlertsLoaded }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartMetric, setChartMetric] = useState("revenue");
  const [hoverIdx, setHoverIdx] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/admin/analytics/dashboard", { cache: "no-store" });
      setAnalytics(res);
      if (typeof onAlertsLoaded === "function") {
        onAlertsLoaded(res.alerts || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard analytics.");
    } finally {
      setLoading(false);
    }
  }, [onAlertsLoaded]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, data?.orders?.length]);

  const trend = analytics?.trend || [];
  const maxValue = useMemo(() => {
    const vals = trend.map((d) => (chartMetric === "revenue" ? d.revenue : d.orders));
    return Math.max(1, ...vals);
  }, [trend, chartMetric]);

  const chartPoints = useMemo(() => {
    if (trend.length === 0) return [];
    const w = 640;
    const h = 180;
    const padX = 16;
    const padY = 18;
    const stepX = trend.length > 1 ? (w - padX * 2) / (trend.length - 1) : 0;
    return trend.map((d, i) => {
      const val = chartMetric === "revenue" ? d.revenue : d.orders;
      const x = padX + i * stepX;
      const y = h - padY - (val / maxValue) * (h - padY * 2);
      return { ...d, val, x, y };
    });
  }, [trend, chartMetric, maxValue]);

  const polylinePath = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    chartPoints.length > 1
      ? `M ${chartPoints[0].x},162 L ${chartPoints.map((p) => `${p.x},${p.y}`).join(" L ")} L ${
          chartPoints[chartPoints.length - 1].x
        },162 Z`
      : "";

  const kpis = analytics?.kpis || {
    totalOrders: 0,
    todayOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalRevenue: 0,
    successfulPayments: 0,
    pendingPayments: 0,
    failedPayments: 0,
    refunds: 0,
    refundsTotal: 0,
    totalCustomers: 0,
    newCustomers: 0,
    activeCampaigns: 0,
    onlineRiders: 0,
    openTickets: 0
  };

  const payTotal = Math.max(
    1,
    (analytics?.paymentBreakdown?.successful || 0) +
      (analytics?.paymentBreakdown?.pending || 0) +
      (analytics?.paymentBreakdown?.failed || 0)
  );
  const paySuccessPct = Math.round(((analytics?.paymentBreakdown?.successful || 0) / payTotal) * 100);
  const payPendingPct = Math.round(((analytics?.paymentBreakdown?.pending || 0) / payTotal) * 100);
  const payFailedPct = Math.max(0, 100 - paySuccessPct - payPendingPct);

  const handleExportOrders = () => {
    const orders = data?.orders || [];
    downloadCsv(
      `chuskify-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Order Number", "Customer", "Area", "Payment Method", "Payment Status", "Status", "Total Amount", "Date"],
      orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.area,
        o.paymentMethod,
        o.paymentStatus,
        o.status,
        o.totalAmount,
        o.createdAt
      ])
    );
  };

  const activePoint = hoverIdx !== null ? chartPoints[hoverIdx] : chartPoints[chartPoints.length - 1] || null;
  const zones = data?.storeSettings?.serviceAreas || [];
  const partners = data?.deliveryPartners || [];

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Executive Overview"
        description="Live revenue, orders, payments, customers, and operational alerts synced from backend records."
        actions={
          <>
            <AdminButton variant="secondary" size="sm" onClick={loadAnalytics} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </AdminButton>
            <AdminButton variant="primary" size="sm" onClick={handleExportOrders}>
              <Download className="h-3.5 w-3.5" />
              <span>Export Orders</span>
            </AdminButton>
          </>
        }
      />

      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError("")} />}

      {/* Important Alerts Strip */}
      {Array.isArray(analytics?.alerts) && analytics.alerts.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {analytics.alerts.slice(0, 3).map((al) => (
            <button
              key={al.id}
              type="button"
              onClick={() => al.tab && onNavigateTab(al.tab)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                al.level === "critical"
                  ? "border-rose-500/30 bg-rose-500/[0.07] text-rose-200 hover:bg-rose-500/[0.12]"
                  : al.level === "warning"
                    ? "border-amber-500/30 bg-amber-500/[0.07] text-amber-200 hover:bg-amber-500/[0.12]"
                    : "border-white/[0.1] bg-[#121216] text-[#E5E0D5] hover:border-[#D4AF37]/40"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">{al.title}</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>
          ))}
        </div>
      )}

      {/* Primary KPI Grid (12 Real Backend Figures) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <AdminMetricCard label="Total Orders" value={kpis.totalOrders} hint={`${kpis.todayOrders} today`} onClick={() => onNavigateTab("live-orders")} />
        <AdminMetricCard label="Today's Orders" value={kpis.todayOrders} hint="Last 24h UTC" onClick={() => onNavigateTab("live-orders")} />
        <AdminMetricCard label="Pending Orders" value={kpis.pendingOrders} tone={kpis.pendingOrders > 0 ? "warning" : "default"} hint="Active kitchen & fleet" onClick={() => onNavigateTab("kds")} />
        <AdminMetricCard label="Completed Orders" value={kpis.completedOrders} tone="success" hint="Delivered" />
        <AdminMetricCard label="Cancelled Orders" value={kpis.cancelledOrders} tone={kpis.cancelledOrders > 0 ? "danger" : "default"} hint="Cancelled / rejected" />
        <AdminMetricCard label="Total Revenue" value={formatInr(kpis.totalRevenue)} tone="gold" hint="Excl. cancelled" onClick={() => onNavigateTab("finance")} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <AdminMetricCard label="Successful Payments" value={kpis.successfulPayments} tone="success" hint="Verified UPI & COD" onClick={() => onNavigateTab("finance")} />
        <AdminMetricCard label="Pending Payments" value={kpis.pendingPayments} tone={kpis.pendingPayments > 0 ? "warning" : "default"} hint="Awaiting UTR check" onClick={() => onNavigateTab("live-orders")} />
        <AdminMetricCard label="Refunds" value={kpis.refunds} tone={kpis.refunds > 0 ? "danger" : "default"} hint={formatInr(kpis.refundsTotal)} />
        <AdminMetricCard label="Total Customers" value={kpis.totalCustomers} hint="Registered accounts" onClick={() => onNavigateTab("crm-staff")} />
        <AdminMetricCard label="New Customers" value={kpis.newCustomers} tone="gold" hint="Last 7 days" onClick={() => onNavigateTab("crm-staff")} />
        <AdminMetricCard label="Active Campaigns" value={kpis.activeCampaigns} hint="Coupons & Chai Club" onClick={() => onNavigateTab("coupons")} />
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 14-Day Revenue & Order Trend Chart */}
        <AdminCard className="p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F0E6]">
                {chartMetric === "revenue" ? "Revenue Trend (14 Days)" : "Order Volume Trend (14 Days)"}
              </h3>
              <p className="mt-0.5 text-xs text-[#8A8A96]">
                {activePoint
                  ? `${activePoint.label} · ${
                      chartMetric === "revenue" ? formatInr(activePoint.revenue) : `${activePoint.orders} orders`
                    }`
                  : "Live daily totals from backend order history"}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1 border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setChartMetric("revenue")}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMetric === "revenue"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#9A9AA4] hover:text-[#F5F0E6]"
                }`}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("orders")}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMetric === "orders"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#9A9AA4] hover:text-[#F5F0E6]"
                }`}
              >
                Orders
              </button>
            </div>
          </div>

          <div className="mt-4">
            {loading && chartPoints.length === 0 ? (
              <div className="h-[190px] animate-pulse rounded-lg bg-white/[0.04]" />
            ) : (
              <svg viewBox="0 0 640 190" className="h-[190px] w-full overflow-visible">
                <defs>
                  <linearGradient id="chuskifyGoldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[30, 74, 118, 162].map((y) => (
                  <line key={y} x1="16" y1={y} x2="624" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                ))}
                {areaPath && <path d={areaPath} fill="url(#chuskifyGoldArea)" />}
                {polylinePath && (
                  <polyline
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylinePath}
                  />
                )}
                {chartPoints.map((pt, i) => (
                  <g
                    key={pt.date}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect x={pt.x - 20} y="0" width="40" height="190" fill="transparent" />
                    {(hoverIdx === i || i === chartPoints.length - 1 || pt.val > 0) && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === i ? 5 : 3}
                        fill={hoverIdx === i ? "#F0CA65" : "#09090B"}
                        stroke="#D4AF37"
                        strokeWidth="2"
                      />
                    )}
                    {i % 3 === 0 || i === chartPoints.length - 1 ? (
                      <text x={pt.x} y="182" textAnchor="middle" fontSize="10" fill="#7A7A86" className="font-mono">
                        {pt.label}
                      </text>
                    ) : null}
                  </g>
                ))}
              </svg>
            )}
          </div>
        </AdminCard>

        {/* Payment Success / Failure Breakdown */}
        <AdminCard className="flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F0E6]">Payment Health</h3>
            <p className="mt-0.5 text-xs text-[#8A8A96]">UPI verification and COD completion distribution</p>

            <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div style={{ width: `${paySuccessPct}%` }} className="bg-emerald-500 transition-all" />
              <div style={{ width: `${payPendingPct}%` }} className="bg-amber-400 transition-all" />
              <div style={{ width: `${payFailedPct}%` }} className="bg-rose-500 transition-all" />
            </div>

            <div className="mt-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                <span className="text-[#C2C2CC]">Successful</span>
                <span className="font-mono font-medium text-emerald-400 tabular-nums">
                  {kpis.successfulPayments} · {paySuccessPct}%
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                <span className="text-[#C2C2CC]">Pending Check</span>
                <span className="font-mono font-medium text-amber-400 tabular-nums">
                  {kpis.pendingPayments} · {payPendingPct}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#C2C2CC]">Failed / Rejected</span>
                <span className="font-mono font-medium text-rose-400 tabular-nums">
                  {kpis.failedPayments} · {payFailedPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-white/[0.06] pt-3.5 flex items-center justify-between text-xs">
            <span className="text-[#8A8A96]">Online Riders</span>
            <span className="font-mono font-medium text-[#F5F0E6] tabular-nums">
              {kpis.onlineRiders} / {partners.length}
            </span>
          </div>
        </AdminCard>
      </div>

      {/* Recent Orders & Recent Transactions */}
      <div className="grid gap-5 lg:grid-cols-12">
        <AdminCard className="overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#F5F0E6]">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("live-orders")}
              className="cursor-pointer text-xs font-medium text-[#D4AF37] hover:underline"
            >
              View all
            </button>
          </div>
          {loading && !analytics ? (
            <AdminSkeletonRows rows={5} cols={4} />
          ) : (analytics?.recentOrders || []).length === 0 ? (
            <div className="p-5">
              <AdminEmptyState title="No orders yet" description="New customer orders will appear here in real time." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.06] text-[11px] font-medium text-[#7A7A86]">
                  <tr>
                    <th className="px-5 py-2.5">Order</th>
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {analytics.recentOrders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-white/[0.025]">
                      <td className="px-5 py-3">
                        <span className="font-mono font-medium text-[#F5F0E6]">{o.orderNumber}</span>
                        <span className="block text-[10px] text-[#7A7A86]">{o.area}</span>
                      </td>
                      <td className="px-3 py-3 text-[#C2C2CC]">{o.customerName}</td>
                      <td className="px-3 py-3">
                        <AdminStatusText value={o.status} />
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-medium text-[#F5F0E6] tabular-nums">
                        {formatInr(o.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>

        <AdminCard className="overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#F5F0E6]">Recent Transactions</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("finance")}
              className="cursor-pointer text-xs font-medium text-[#D4AF37] hover:underline"
            >
              Ledger
            </button>
          </div>
          {loading && !analytics ? (
            <AdminSkeletonRows rows={5} cols={3} />
          ) : (analytics?.recentTransactions || []).length === 0 ? (
            <div className="p-5">
              <AdminEmptyState title="No transactions yet" description="UPI and COD settlements will be logged here." />
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {analytics.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F0E6]">
                      {tx.orderNumber} · {tx.method}
                    </p>
                    <p className="truncate text-[11px] text-[#7A7A86]">
                      {tx.customerName} · {formatShortDate(tx.at)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono font-medium text-[#F5F0E6] tabular-nums">{formatInr(tx.amount)}</p>
                    <AdminStatusText value={tx.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>

      {/* Recent Admin Activities, Fleet Status & High-Demand Zones */}
      <div className="grid gap-5 lg:grid-cols-12">
        <AdminCard className="overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#F5F0E6]">Recent Admin &amp; Security Activities</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("audit-logs")}
              className="cursor-pointer text-xs font-medium text-[#D4AF37] hover:underline"
            >
              Audit Logs
            </button>
          </div>
          {(analytics?.recentActivities || []).length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#7A7A86]">
              No audit activities visible for your current role.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {analytics.recentActivities.map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-3 px-5 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F0E6]">
                      {act.actorNameSnapshot} · <span className="font-mono text-[11px] text-[#C2C2CC]">{act.action}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#7A7A86]">
                      {act.description || act.resourceId}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <AdminStatusText value={act.result} />
                    <p className="mt-0.5 font-mono text-[10px] text-[#6E6E78] tabular-nums">
                      {formatShortDate(act.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard className="p-5 lg:col-span-3">
          <h3 className="text-sm font-semibold text-[#F5F0E6]">Delivery Fleet</h3>
          <div className="mt-3 divide-y divide-white/[0.05]">
            {partners.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#F5F0E6]">{p.name}</p>
                  <p className="truncate font-mono text-[10px] text-[#7A7A86]">{p.vehicleNumber || p.zone}</p>
                </div>
                <AdminStatusText value={p.isOnline ? "ONLINE" : "OFFLINE"} label={p.isOnline ? "Online" : "Offline"} />
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard className="p-5 lg:col-span-3">
          <h3 className="text-sm font-semibold text-[#F5F0E6]">Indore Zones</h3>
          <div className="mt-3 divide-y divide-white/[0.05]">
            {zones.map((zone) => {
              const count = (data?.orders || []).filter((o) => o.area === zone).length;
              return (
                <div key={zone} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="truncate text-[#C2C2CC]">{zone}</span>
                  <span className="font-mono font-medium text-[#F5F0E6] tabular-nums">{count}</span>
                </div>
              );
            })}
          </div>
        </AdminCard>
      </div>

      {/* Existing Sip Voice Assistant Analytics preserved inside Overview */}
      <AdminSipAnalyticsSection />
    </div>
  );
}

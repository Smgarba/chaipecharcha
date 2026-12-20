import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Handshake,
  Plus,
  RefreshCw,
  Trash2,
  XCircle
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const SUB_TABS = [
  { id: "overview", label: "Overview" },
  { id: "referred-orders", label: "All Referred Orders" },
  { id: "partners", label: "Applications & Partners" },
  { id: "commissions", label: "Commissions" },
  { id: "payouts", label: "Payouts" },
  { id: "marketing", label: "Marketing Kit" },
  { id: "settings", label: "Rules & Settings" },
  { id: "audit", label: "Audit Logs" }
];

function AdminIppPanel() {
  const [subTab, setSubTab] = useState("overview");
  const [data, setData] = useState(null);
  const [referralData, setReferralData] = useState(null);
  const [refFilter, setRefFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [payoutForm, setPayoutForm] = useState({ influencerId: "", amount: "", transactionRef: "", paymentDate: new Date().toISOString().slice(0, 10), note: "" });
  const [assetForm, setAssetForm] = useState({ type: "poster", title: "", description: "", imageUrl: "", caption: "", hashtags: "", script: "" });
  const [settingsForm, setSettingsForm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, refRes] = await Promise.all([
        apiRequest("/api/admin/ipp/overview"),
        apiRequest("/api/admin/referrals/overview").catch(() => null)
      ]);
      setData(res);
      setSettingsForm(res.settings);
      if (refRes) setReferralData(refRes);
    } catch (err) {
      setNotice(err?.message || "Failed to load IPP overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updatePartner = async (id, payload) => {
    setBusy(true);
    setNotice("");
    try {
      await apiRequest(`/api/admin/ipp/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      setNotice("Partner updated!");
      await load();
    } catch (err) {
      setNotice(err?.message || "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const updateCommission = async (id, status) => {
    setBusy(true);
    try {
      await apiRequest(`/api/admin/ipp/commissions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePayout = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/admin/ipp/payouts", {
        method: "POST",
        body: JSON.stringify({ ...payoutForm, amount: Number(payoutForm.amount) })
      });
      setPayoutForm({ influencerId: "", amount: "", transactionRef: "", paymentDate: new Date().toISOString().slice(0, 10), note: "" });
      setNotice("Payout recorded!");
      await load();
    } catch (err) {
      setNotice(err?.message || "Payout error.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddAsset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/admin/ipp/marketing-kit", {
        method: "POST",
        body: JSON.stringify(assetForm)
      });
      setAssetForm({ type: "poster", title: "", description: "", imageUrl: "", caption: "", hashtags: "", script: "" });
      setNotice("Marketing kit asset added!");
      await load();
    } catch (err) {
      setNotice(err?.message || "Asset add failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAsset = async (id) => {
    setBusy(true);
    try {
      await apiRequest(`/api/admin/ipp/marketing-kit/${id}`, { method: "DELETE" });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/admin/ipp/settings", {
        method: "PATCH",
        body: JSON.stringify(settingsForm)
      });
      setNotice("IPP commission rules updated!");
      await load();
    } catch (err) {
      setNotice(err?.message || "Settings save failed.");
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const rows = data?.commissions || [];
    const header = "Order,Influencer,Code,Category,Subtotal,RatePct,Commission,Status\n";
    const body = rows.map((r) => `${r.orderNumber},"${r.influencerName}",${r.influencerCode},${r.category},${r.eligibleSubtotal},${r.ratePct},${r.commissionAmount},${r.status}`).join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ipp-commissions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return <div className="p-8 text-sm text-stone-500">Loading Influencer Partnership console...</div>;
  }

  const kpis = data?.kpis || {};
  const trend = data?.trend || [];
  const partners = data?.partners || [];
  const commissions = data?.commissions || [];
  const payouts = data?.payouts || [];
  const assets = data?.marketingAssets || [];
  const logs = data?.auditLogs || [];
  const maxTrend = Math.max(100, ...trend.map((t) => Number(t.amount || 0)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-stone-950 dark:text-white">
            <Handshake className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            Influencer Partnership Program (IPP)
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">Integrated partner approvals, commissions, payouts, marketing kit &amp; audit trail.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-emerald-600">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-stone-200 pb-2 dark:border-stone-800">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === tab.id
                ? "bg-emerald-700 text-white"
                : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Affiliates", val: kpis.totalAffiliates || 0 },
              { label: "Active Partners", val: kpis.activeAffiliates || 0 },
              { label: "Total Commissions", val: `₹${(kpis.totalCommission || 0).toFixed(2)}` },
              { label: "Conversions", val: kpis.conversions || 0 },
              { label: "Conversion Rate", val: `${kpis.conversionRate || 0}%` }
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500 dark:text-stone-400">{card.label}</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">{card.val}</p>
              </div>
            ))}
          </div>

          {/* 14-day SVG Commission Trend */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <h3 className="text-sm font-bold text-stone-950 dark:text-white">Commission Trend (Last 14 Days)</h3>
            <div className="mt-4 overflow-x-auto">
              <svg viewBox="0 0 700 180" className="h-44 w-full min-w-[560px]">
                <line x1="30" y1="150" x2="680" y2="150" stroke="currentColor" className="text-stone-200 dark:text-stone-800" />
                {trend.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#047857"
                    strokeWidth="2.5"
                    points={trend
                      .map((pt, idx) => {
                        const x = 35 + (idx * 635) / Math.max(1, trend.length - 1);
                        const y = 148 - (Number(pt.amount || 0) / maxTrend) * 120;
                        return `${x},${y}`;
                      })
                      .join(" ")}
                  />
                )}
                {trend.map((pt, idx) => {
                  const x = 35 + (idx * 635) / Math.max(1, trend.length - 1);
                  const y = 148 - (Number(pt.amount || 0) / maxTrend) * 120;
                  return (
                    <g key={pt.date}>
                      <circle cx={x} cy={y} r="3.5" fill="#047857" />
                      {idx % 2 === 0 && (
                        <text x={x} y="168" textAnchor="middle" className="fill-stone-500 text-[9px]">{pt.label}</text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      )}

      {subTab === "referred-orders" && (() => {
        const refKpis = referralData?.kpis || {};
        const allRefOrders = referralData?.orders || [];
        const filteredOrders = refFilter === "all"
          ? allRefOrders
          : allRefOrders.filter((o) => o.sourceType === refFilter);
        const topReferrers = referralData?.referrers || [];
        return (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Total Referred Orders</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{refKpis.totalReferredOrders || 0}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Influencer IPP Orders</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-400">
                  {refKpis.influencerOrdersCount || 0} <span className="text-xs font-normal text-stone-500">(₹{refKpis.influencerRevenue || 0})</span>
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">User Referral Orders</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
                  {refKpis.userOrdersCount || 0} <span className="text-xs font-normal text-stone-500">(₹{refKpis.userRevenue || 0})</span>
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-xs text-stone-500">Active Referrer Codes</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{refKpis.uniqueReferrers || 0}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All Referral Orders" },
                { id: "influencer", label: "Influencer (IPP)" },
                { id: "user", label: "User Referrals" }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRefFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    refFilter === f.id
                      ? "bg-stone-900 text-amber-400 dark:bg-amber-500 dark:text-stone-950"
                      : "border border-stone-300 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Referral Code &amp; Referrer</th>
                    <th className="px-4 py-3">Customer / Area</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Commission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {filteredOrders.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-10 text-center text-stone-500">Abhi is category me koi referred order nahi aaya hai.</td></tr>
                  ) : filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 font-mono font-bold">{o.orderNumber}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          o.sourceType === "influencer"
                            ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                            : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                        }`}>
                          {o.sourceType === "influencer" ? "Influencer" : "User Ref"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-amber-800 dark:text-amber-400">{o.referrerCode}</p>
                        <p className="text-[11px] text-stone-500">{o.referrerName}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{o.customerName}</p>
                        <p className="text-[11px] text-stone-500">{o.area}</p>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">₹{o.totalAmount}</td>
                      <td className="px-4 py-3 font-semibold">{o.status}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {o.sourceType === "influencer" ? (o.commissionAmount > 0 ? `₹${o.commissionAmount} (${o.commissionRatePct}%)` : "Pending") : "Coin Reward"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {topReferrers.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <div className="border-b border-stone-200 px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-500 dark:border-stone-800">
                  Top Referrers Summary (Users + Influencers)
                </div>
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Code</th>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Orders</th>
                      <th className="px-4 py-2.5">Delivered</th>
                      <th className="px-4 py-2.5">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {topReferrers.map((r) => (
                      <tr key={r.key}>
                        <td className="px-4 py-2.5 uppercase text-[10px] font-bold">{r.sourceType}</td>
                        <td className="px-4 py-2.5 font-mono font-bold text-amber-800 dark:text-amber-400">{r.code}</td>
                        <td className="px-4 py-2.5 font-medium">{r.name}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums">{r.ordersCount}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums">{r.deliveredCount}</td>
                        <td className="px-4 py-2.5 font-mono font-bold tabular-nums">₹{r.revenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {subTab === "partners" && (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Social</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Delivered</th>
                <th className="px-4 py-3">Option</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {partners.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-stone-500">No influencer applications yet.</td></tr>
              ) : partners.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-950 dark:text-white">{p.fullName}</p>
                    <p className="text-[11px] text-stone-500">{p.email} · {p.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    @{p.instagramHandle} ({(p.followersCount || 0).toLocaleString()})
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-amber-800 dark:text-amber-400">{p.referralCode || "—"}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{p.stats?.deliveredReferralOrders || 0} / 300</td>
                  <td className="px-4 py-3">
                    <select
                      value={p.selectedOption || ""}
                      onChange={(e) => updatePartner(p.id, { selectedOption: e.target.value })}
                      className="rounded border border-stone-300 bg-white px-2 py-1 text-[11px] dark:border-stone-700 dark:bg-stone-950"
                    >
                      <option value="">90-day tier</option>
                      <option value="optionA">Option A (5%)</option>
                      <option value="optionB">Option B (1%+1%)</option>
                      <option value="post90_5pct">Post-90d (5%)</option>
                      <option value="terminated">Terminated</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.status}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button type="button" disabled={busy} onClick={() => updatePartner(p.id, { status: "Approved" })} className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Approve
                      </button>
                      <button type="button" disabled={busy} onClick={() => updatePartner(p.id, { status: "Rejected" })} className="inline-flex items-center gap-1 rounded border border-red-400 px-2.5 py-1 text-[11px] font-bold text-red-700 dark:text-red-300">
                        <XCircle className="h-3 w-3" /> Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === "commissions" && (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Subtotal</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {commissions.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-stone-500">No commissions recorded yet.</td></tr>
              ) : commissions.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold">{c.orderNumber}</td>
                  <td className="px-4 py-3">{c.influencerName} ({c.influencerCode})</td>
                  <td className="px-4 py-3">{c.category}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">₹{c.eligibleSubtotal}</td>
                  <td className="px-4 py-3 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">₹{c.commissionAmount} ({c.ratePct}%)</td>
                  <td className="px-4 py-3 capitalize">{c.status}</td>
                  <td className="px-4 py-3">
                    <select value={c.status} onChange={(e) => updateCommission(c.id, e.target.value)} className="rounded border border-stone-300 bg-white px-2 py-1 text-[11px] dark:border-stone-700 dark:bg-stone-950">
                      <option value="pending">pending</option>
                      <option value="approved">approved</option>
                      <option value="paid">paid</option>
                      <option value="reversed">reversed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === "payouts" && (
        <div className="space-y-5">
          <form onSubmit={handleCreatePayout} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-stone-800 dark:bg-stone-900">
            <select required value={payoutForm.influencerId} onChange={(e) => setPayoutForm({ ...payoutForm, influencerId: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950">
              <option value="">Select Approved Partner</option>
              {partners.filter((p) => p.status === "Approved").map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referralCode})</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Amount ₹" value={payoutForm.amount} onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <input placeholder="Transaction Ref / UTR" value={payoutForm.transactionRef} onChange={(e) => setPayoutForm({ ...payoutForm, transactionRef: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <input type="date" value={payoutForm.paymentDate} onChange={(e) => setPayoutForm({ ...payoutForm, paymentDate: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <button type="submit" disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white">Record Payout</button>
          </form>
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono">{p.paymentDate}</td>
                    <td className="px-4 py-3">{p.influencerName}</td>
                    <td className="px-4 py-3 font-mono font-bold">₹{p.amount}</td>
                    <td className="px-4 py-3 font-mono">{p.transactionRef || "—"}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "marketing" && (
        <div className="space-y-5">
          <form onSubmit={handleAddAsset} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 dark:border-stone-800 dark:bg-stone-900">
            <select value={assetForm.type} onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950">
              <option value="poster">Poster</option>
              <option value="mascot">Mascot</option>
              <option value="reel_template">Reel Template</option>
              <option value="script">Script</option>
              <option value="guideline">Brand Guideline</option>
            </select>
            <input required placeholder="Title" value={assetForm.title} onChange={(e) => setAssetForm({ ...assetForm, title: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <input placeholder="Image URL (optional)" value={assetForm.imageUrl} onChange={(e) => setAssetForm({ ...assetForm, imageUrl: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <input placeholder="Hashtags" value={assetForm.hashtags} onChange={(e) => setAssetForm({ ...assetForm, hashtags: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950" />
            <textarea rows={2} placeholder="Caption (supports {{REF_CODE}} and {{REF_LINK}})" value={assetForm.caption} onChange={(e) => setAssetForm({ ...assetForm, caption: e.target.value })} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs sm:col-span-2 dark:border-stone-700 dark:bg-stone-950" />
            <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white sm:col-span-2">
              <Plus className="h-3.5 w-3.5" /> Add Marketing Asset
            </button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((a) => (
              <div key={a.id} className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 text-xs dark:border-stone-800 dark:bg-stone-900">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{a.type}</span>
                  <p className="mt-1 font-bold text-stone-950 dark:text-white">{a.title}</p>
                </div>
                <button type="button" onClick={() => handleDeleteAsset(a.id)} className="mt-3 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-red-600 hover:underline">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "settings" && settingsForm && (
        <form onSubmit={handleSaveSettings} className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3 dark:border-stone-800 dark:bg-stone-900">
          {[
            ["partnershipMonths", "Partnership Months"],
            ["performanceDays", "Performance Days"],
            ["targetOrders", "Target Orders"],
            ["stage1MaxOrders", "Stage 1 Max Orders"],
            ["stage1RatePct", "Stage 1 Rate (%)"],
            ["stage2RatePct", "Stage 2 Rate (%)"],
            ["optionARatePct", "Option A Rate (%)"],
            ["optionBOwnRatePct", "Option B Own (%)"],
            ["optionBOtherRatePct", "Option B Other (%)"],
            ["minPayoutAmount", "Min Payout (₹)"]
          ].map(([key, label]) => (
            <label key={key} className="text-xs font-semibold">
              {label}
              <input
                type="number"
                step="0.1"
                value={settingsForm[key] ?? 0}
                onChange={(e) => setSettingsForm({ ...settingsForm, [key]: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
          ))}
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={busy} className="rounded-lg bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white">Save Commission Rules</button>
          </div>
        </form>
      )}

      {subTab === "audit" && (
        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          {logs.length === 0 ? <p className="text-xs text-stone-500">No IPP audit logs yet.</p> : logs.map((l) => (
            <div key={l.id} className="flex flex-wrap justify-between gap-2 border-b border-stone-100 pb-2 text-xs last:border-0 dark:border-stone-800">
              <span><strong>{l.action}</strong> — {l.summary}</span>
              <span className="font-mono text-[11px] text-stone-500">{new Date(l.at).toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { AdminIppPanel };

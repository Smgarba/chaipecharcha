import { useCallback, useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Coins,
  Gift,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users
} from "lucide-react";
import { apiRequest } from "../services/api.js";

function toDateInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function AdminCampaignPanel() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [notifyParticipants, setNotifyParticipants] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [subTab, setSubTab] = useState("settings");
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [utrInputs, setUtrInputs] = useState({});
  const [failInputs, setFailInputs] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await apiRequest("/api/admin/campaign");
      setData(res);
      setForm({
        ...res.campaign,
        announcementDate: toDateInput(res.campaign.announcementDate),
        startDate: toDateInput(res.campaign.startDate),
        tier1Deadline: toDateInput(res.campaign.tier1Deadline),
        tier2Deadline: toDateInput(res.campaign.tier2Deadline),
        drawDate: toDateInput(res.campaign.drawDate),
        resultDate: toDateInput(res.campaign.resultDate),
        rewardExpiryDate: toDateInput(res.campaign.rewardExpiryDate)
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load Chai Club 50 settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;
    setErr("");
    setMsg("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        announcementDate: form.announcementDate ? new Date(`${form.announcementDate}T00:00:00Z`).toISOString() : "",
        startDate: form.startDate ? new Date(`${form.startDate}T00:00:00Z`).toISOString() : "",
        tier1Deadline: form.tier1Deadline ? new Date(`${form.tier1Deadline}T23:59:59Z`).toISOString() : "",
        tier2Deadline: form.tier2Deadline ? new Date(`${form.tier2Deadline}T23:59:59Z`).toISOString() : "",
        drawDate: form.drawDate ? new Date(`${form.drawDate}T18:00:00Z`).toISOString() : "",
        resultDate: form.resultDate ? new Date(`${form.resultDate}T18:00:00Z`).toISOString() : "",
        rewardExpiryDate: form.rewardExpiryDate ? new Date(`${form.rewardExpiryDate}T23:59:59Z`).toISOString() : "",
        notifyParticipants
      };
      const res = await apiRequest("/api/admin/campaign", {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      setData(res);
      setMsg(`Chai Club 50 & Mystery Box updated (v${res.campaign.version})!`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleRunDraw = async () => {
    setErr("");
    setMsg("");
    setDrawing(true);
    try {
      const res = await apiRequest("/api/admin/campaign/run-tier2-draw", { method: "POST" });
      setData(res);
      setMsg(
        `Lucky draw complete! Eligible: ${res.drawResult.eligibleCount} · Winners: ${res.drawResult.winners.length} · Budget Used: ₹${res.drawResult.budgetUsed}`
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Draw failed");
    } finally {
      setDrawing(false);
    }
  };

  const handlePayoutStatus = async (payoutId, status) => {
    setErr("");
    setMsg("");
    try {
      const res = await apiRequest(`/api/admin/campaign/payouts/${payoutId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          utrRef: utrInputs[payoutId] || "",
          failureReason: failInputs[payoutId] || ""
        })
      });
      setData(res);
      setMsg(`Payout updated to ${status}.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to update payout");
    }
  };

  if (loading || !data || !form) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-5 text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900">
        Loading Chai Club 50 &amp; Mystery Box Control Center...
      </div>
    );
  }

  const { analytics, members = [], payouts = [], auditLogs = [] } = data;
  const selectedMember = members.find((m) => m.id === selectedMemberId) || null;

  return (
    <div className="space-y-4 rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-[#FFFBF0] to-white p-5 dark:border-amber-800/70 dark:from-[#1D150A] dark:to-stone-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-stone-900 dark:text-white">
            <Trophy className="h-5 w-5 text-amber-600" />
            Chai Club 50 &amp; Mystery Box Controls
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Configure the 50-chai golden bar, Mystery Box prize/boost, Tier 1 &amp; 2 cashback rules, run lucky draw &amp; process UPI payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {[
          { label: "Joined", val: analytics.joinedCount, icon: Users },
          { label: "T1 Qualified", val: analytics.tier1QualifiedCount, icon: Award },
          { label: "T2 Eligible", val: analytics.tier2QualifiedCount, icon: Trophy },
          { label: "Boxes Unlocked", val: `${analytics.mysteryBoxesConverted}/${analytics.mysteryBoxesUnlocked}`, icon: Gift },
          { label: "Coins Issued", val: analytics.totalCoinsIssued, icon: Coins },
          { label: "Pending Payouts", val: analytics.pendingPayoutsCount, icon: IndianRupee }
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-amber-200/80 bg-white p-3 dark:border-stone-800 dark:bg-stone-950"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
              <card.icon className="h-3 w-3 text-amber-600" />
              {card.label}
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-white">
              {card.val}
            </p>
          </div>
        ))}
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
          {err}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-amber-200 pb-2 dark:border-stone-800">
        {[
          { id: "settings", label: "Offer & Mystery Box Settings" },
          { id: "members", label: `Participants (${members.length})` },
          { id: "payouts", label: `Cash Payouts (${payouts.length})` },
          { id: "draw", label: "Tier 2 Lucky Draw" },
          { id: "logs", label: "Audit Logs" }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              subTab === t.id
                ? "bg-amber-700 text-white"
                : "bg-white text-stone-700 hover:bg-amber-100 dark:bg-stone-950 dark:text-stone-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "settings" && (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[11px] font-semibold">
              Campaign Title
              <input
                value={form.title || ""}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Status
              <select
                value={form.status || "Active"}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              >
                {["Draft", "Scheduled", "Active", "Paused", "Completed"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-semibold">
              Mystery Box Prize Label
              <input
                value={form.mysteryBoxPrizeLabel || ""}
                onChange={(e) => setForm({ ...form, mysteryBoxPrizeLabel: e.target.value })}
                placeholder="1 Cup Free Chai"
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Coins Per Chai (Convert Rate)
              <input
                type="number"
                min={1}
                value={form.coinsPerChai ?? 5}
                onChange={(e) => setForm({ ...form, coinsPerChai: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Target Chai (Default 50)
              <input
                type="number"
                min={5}
                value={form.targetChai ?? 50}
                onChange={(e) => setForm({ ...form, targetChai: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Mystery Box Every N Chai
              <input
                type="number"
                min={1}
                value={form.mysteryBoxInterval ?? 5}
                onChange={(e) => setForm({ ...form, mysteryBoxInterval: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              High Order Boost Min (₹)
              <input
                type="number"
                min={0}
                value={form.highOrderThreshold ?? 250}
                onChange={(e) => setForm({ ...form, highOrderThreshold: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              High Order Bar Fill (Slots)
              <input
                type="number"
                min={1}
                value={form.highOrderFillCount ?? 3}
                onChange={(e) => setForm({ ...form, highOrderFillCount: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 1 Min Cashback (₹)
              <input
                type="number"
                value={form.tier1MinCashback ?? 150}
                onChange={(e) => setForm({ ...form, tier1MinCashback: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 1 Max Cashback (₹)
              <input
                type="number"
                value={form.tier1MaxCashback ?? 500}
                onChange={(e) => setForm({ ...form, tier1MaxCashback: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Cash Split % (Default 70)
              <input
                type="number"
                min={0}
                max={100}
                value={form.cashSplitPct ?? 70}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(100, Number(e.target.value)));
                  setForm({ ...form, cashSplitPct: v, coinSplitPct: 100 - v });
                }}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Coin Split % (Auto 100−Cash)
              <input
                type="number"
                readOnly
                value={form.coinSplitPct ?? 30}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-100 px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-900"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 2 Min / Max (₹)
              <div className="mt-1 flex gap-1.5">
                <input
                  type="number"
                  value={form.tier2MinCashback ?? 200}
                  onChange={(e) => setForm({ ...form, tier2MinCashback: Number(e.target.value) })}
                  className="w-1/2 rounded-xl border border-stone-300 bg-white px-2 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
                <input
                  type="number"
                  value={form.tier2MaxCashback ?? 1000}
                  onChange={(e) => setForm({ ...form, tier2MaxCashback: Number(e.target.value) })}
                  className="w-1/2 rounded-xl border border-stone-300 bg-white px-2 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
                />
              </div>
            </label>
            <label className="text-[11px] font-semibold">
              Tier 2 Max Winners
              <input
                type="number"
                min={1}
                value={form.tier2MaxWinners ?? 10}
                onChange={(e) => setForm({ ...form, tier2MaxWinners: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 2 Win Prob %
              <input
                type="number"
                min={1}
                max={100}
                value={form.tier2WinProbabilityPct ?? 25}
                onChange={(e) => setForm({ ...form, tier2WinProbabilityPct: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 2 Budget Cap (₹)
              <input
                type="number"
                min={0}
                value={form.tier2Budget ?? 10000}
                onChange={(e) => setForm({ ...form, tier2Budget: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Announcement Date
              <input
                type="date"
                value={form.announcementDate || ""}
                onChange={(e) => setForm({ ...form, announcementDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 1 Deadline
              <input
                type="date"
                value={form.tier1Deadline || ""}
                onChange={(e) => setForm({ ...form, tier1Deadline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Tier 2 Deadline
              <input
                type="date"
                value={form.tier2Deadline || ""}
                onChange={(e) => setForm({ ...form, tier2Deadline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
            <label className="text-[11px] font-semibold">
              Lucky Draw Date
              <input
                type="date"
                value={form.drawDate || ""}
                onChange={(e) => setForm({ ...form, drawDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
              />
            </label>
          </div>

          <label className="block text-[11px] font-semibold">
            Terms &amp; Conditions
            <textarea
              rows={3}
              value={form.termsText || ""}
              onChange={(e) => setForm({ ...form, termsText: e.target.value })}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.mysteryBoxEnabled)}
                  onChange={(e) => setForm({ ...form, mysteryBoxEnabled: e.target.checked })}
                />
                Mystery Boxes Enabled
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.countAllItems)}
                  onChange={(e) => setForm({ ...form, countAllItems: e.target.checked })}
                />
                Count All Menu Items (Not Only Chai)
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 font-semibold">
                <input
                  type="checkbox"
                  checked={notifyParticipants}
                  onChange={(e) => setNotifyParticipants(e.target.checked)}
                />
                Notify Joined Customers
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-amber-700 px-5 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : `Save Campaign (v${data.campaign.version || 1})`}
            </button>
          </div>
        </form>
      )}

      {subTab === "members" && (
        <div className="space-y-3">
          {members.length === 0 ? (
            <p className="text-xs text-stone-500">No customers tracked yet. Progress appears after Delivered orders or joining.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                  <tr>
                    <th className="px-3 py-2">Customer</th>
                    <th className="px-3 py-2">Joined</th>
                    <th className="px-3 py-2">Progress</th>
                    <th className="px-3 py-2">Tier 1</th>
                    <th className="px-3 py-2">Tier 2</th>
                    <th className="px-3 py-2">Saved UPI</th>
                    <th className="px-3 py-2 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-3 py-2">
                        <p className="font-semibold">{m.userName}</p>
                        <p className="font-mono text-[10px] text-stone-500">{m.userPhone}</p>
                      </td>
                      <td className="px-3 py-2">{m.joined ? "Yes" : "No"}</td>
                      <td className="px-3 py-2 font-mono font-bold">
                        {m.qualifyingChaiCount}/{data.campaign.targetChai}
                      </td>
                      <td className="px-3 py-2 text-[11px]">{m.tier1Status}</td>
                      <td className="px-3 py-2 text-[11px]">{m.tier2DrawStatus}</td>
                      <td className="px-3 py-2 font-mono text-[10px]">{m.rewardUpiId || "—"}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedMemberId(selectedMemberId === m.id ? null : m.id)}
                          className="rounded-lg border border-amber-300 px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                        >
                          {selectedMemberId === m.id ? "Hide" : "Inspect"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedMember && (
            <div className="rounded-xl border border-amber-300 bg-white p-4 text-xs dark:border-amber-800 dark:bg-stone-950">
              <p className="font-bold">
                {selectedMember.userName} — Counted Orders ({selectedMember.countedOrders?.length || 0}) &amp; Excluded ({selectedMember.excludedOrders?.length || 0})
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase text-emerald-700">Counted Delivered Orders</p>
                  <ul className="mt-1 space-y-1 text-[11px]">
                    {(selectedMember.countedOrders || []).map((o) => (
                      <li key={o.orderId} className="rounded bg-emerald-50 px-2 py-1 font-mono dark:bg-emerald-950/30">
                        {o.orderNumber}: +{o.chaiCount} chai {o.boostApplied ? `(₹${o.orderAmount} boost)` : ""}
                      </li>
                    ))}
                    {(!selectedMember.countedOrders || selectedMember.countedOrders.length === 0) && (
                      <li className="text-stone-400">None yet</li>
                    )}
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-red-600">Excluded / Reversed Orders</p>
                  <ul className="mt-1 space-y-1 text-[11px]">
                    {(selectedMember.excludedOrders || []).map((o) => (
                      <li key={`${o.orderId}-${o.at}`} className="rounded bg-red-50 px-2 py-1 dark:bg-red-950/30">
                        <span className="font-mono font-bold">{o.orderNumber}</span>: {o.reason}
                      </li>
                    ))}
                    {(!selectedMember.excludedOrders || selectedMember.excludedOrders.length === 0) && (
                      <li className="text-stone-400">None</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "payouts" && (
        <div className="space-y-2.5">
          {payouts.length === 0 ? (
            <p className="text-xs text-stone-500">No cash redemption payout requests yet.</p>
          ) : (
            payouts.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-950"
              >
                <div>
                  <p className="font-bold">
                    {p.userName} · <span className="font-mono text-emerald-700">₹{Number(p.amountRupees).toFixed(2)}</span>
                  </p>
                  <p className="font-mono text-[10px] text-stone-500">
                    UPI Snapshot: {p.upiIdSnapshot} · Status: <strong>{p.status}</strong>
                    {p.utrRef ? ` · UTR: ${p.utrRef}` : ""}
                  </p>
                </div>
                {p.status !== "Paid" && p.status !== "Failed" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="UTR Ref (for Paid)"
                      value={utrInputs[p.id] || ""}
                      onChange={(e) => setUtrInputs({ ...utrInputs, [p.id]: e.target.value })}
                      className="w-36 rounded-lg border border-stone-300 px-2 py-1 font-mono text-[11px] dark:border-stone-700 dark:bg-stone-900"
                    />
                    <input
                      type="text"
                      placeholder="Fail reason"
                      value={failInputs[p.id] || ""}
                      onChange={(e) => setFailInputs({ ...failInputs, [p.id]: e.target.value })}
                      className="w-32 rounded-lg border border-stone-300 px-2 py-1 text-[11px] dark:border-stone-700 dark:bg-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => handlePayoutStatus(p.id, "Processing")}
                      className="rounded-lg bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Processing
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePayoutStatus(p.id, "Paid")}
                      className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePayoutStatus(p.id, "Failed")}
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Failed
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === "draw" && (
        <div className="rounded-xl border border-amber-300 bg-white p-4 text-xs dark:border-amber-800 dark:bg-stone-950">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Tier 2 Lucky Draw (Server-Side Random Selection)
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-stone-600 dark:text-stone-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Powered by crypto.randomInt(). Winners and random cashback amounts are strictly immutable — manual winner selection is disabled.
              </p>
              <p className="mt-2 font-mono text-[11px]">
                Eligible: <strong>{analytics.tier2QualifiedCount}</strong> · Winners:{" "}
                <strong>{analytics.tier2WinnersCount}</strong> / {data.campaign.tier2MaxWinners} · Budget Used: ₹
                {analytics.tier2BudgetUsed} / ₹{data.campaign.tier2Budget}
              </p>
            </div>
            <button
              type="button"
              disabled={drawing}
              onClick={handleRunDraw}
              className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {drawing ? "Running Draw..." : "Run Random Lucky Draw"}
            </button>
          </div>
        </div>
      )}

      {subTab === "logs" && (
        <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-stone-500">No campaign audit events yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-1.5 text-[11px] last:border-b-0 dark:border-stone-800"
              >
                <div>
                  <span className="font-mono font-bold text-amber-800 dark:text-amber-400">{log.action}</span>{" "}
                  <span className="text-stone-700 dark:text-stone-300">{log.details}</span>
                </div>
                <span className="font-mono text-[10px] text-stone-400">
                  {new Date(log.at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export { AdminCampaignPanel };

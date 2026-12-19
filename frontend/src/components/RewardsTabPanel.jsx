import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  Coins,
  Edit3,
  Gift,
  IndianRupee,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, getSocket } from "../services/api.js";

function formatDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function RewardsTabPanel({ onBadgeChange }) {
  const { user, refreshMe } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [editingUpi, setEditingUpi] = useState(false);
  const [upiInput, setUpiInput] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest("/api/campaign/me");
      setData(res);
      onBadgeChange?.(res.badgeCount || 0);
      if (res.member?.rewardUpiId && !editingUpi) {
        setUpiInput(res.member.rewardUpiId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rewards");
    } finally {
      setLoading(false);
    }
  }, [user, onBadgeChange, editingUpi]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    const onUpdate = (payload) => {
      if (!payload?.userId || !user?.id || payload.userId === user.id) {
        load();
      }
    };
    socket.on("campaign:updated", onUpdate);
    return () => socket.off("campaign:updated", onUpdate);
  }, [load, user?.id]);

  const runAction = async (key, fn) => {
    setError("");
    setToast("");
    setBusyKey(key);
    try {
      const res = await fn();
      if (res?.campaign !== undefined) {
        setData(res);
        onBadgeChange?.(res.badgeCount || 0);
      }
      if (res?.message) setToast(res.message);
      await refreshMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyKey("");
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-950">
        Loading your 50-chai rewards &amp; Mystery Boxes...
      </div>
    );
  }

  if (!data?.visible || !data?.campaign) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-950">
        No active Chai Club campaign right now. Check back soon!
      </div>
    );
  }

  const { campaign, member, rewards = [], payouts = [] } = data;
  const target = campaign.targetChai || 50;
  const count = member?.qualifyingChaiCount || 0;
  const remaining = member?.remainingToTarget ?? target;
  const pct = member?.progressPct || 0;

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {toast && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Golden 50-Chai Tracker */}
      <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-[#FFF9E6] via-[#FEF3C7]/60 to-white p-3.5 dark:border-amber-800 dark:from-[#261B0A] dark:to-stone-950">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              {campaign.title}
            </p>
            <h3 className="mt-0.5 font-display text-lg font-bold text-stone-900 dark:text-white">
              {count} / {target} Chai Completed
            </h3>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              {remaining > 0 ? `${remaining} chai aur order karni baki hai` : "Poori 50 chai complete!"} ·{" "}
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                ₹{campaign.highOrderThreshold}+ = {campaign.highOrderFillCount}/{campaign.mysteryBoxInterval} boost
              </span>
            </p>
          </div>
          <span className="shrink-0 rounded-xl bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-900 dark:text-amber-300">
            {pct}%
          </span>
        </div>
        <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-amber-950/15 dark:bg-stone-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B8860B] via-[#EAB308] to-[#FDE047] shadow-[0_0_12px_rgba(234,179,8,0.65)] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[10px]">
          <div className="rounded-lg bg-white/85 px-2 py-1.5 dark:bg-stone-900/80">
            <p className="text-stone-500">Order Done</p>
            <p className="font-mono text-xs font-bold text-stone-900 dark:text-white">{count}</p>
          </div>
          <div className="rounded-lg bg-white/85 px-2 py-1.5 dark:bg-stone-900/80">
            <p className="text-stone-500">Remaining</p>
            <p className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">{remaining}</p>
          </div>
          <div className="rounded-lg bg-white/85 px-2 py-1.5 dark:bg-stone-900/80">
            <p className="text-stone-500">Coin Value</p>
            <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {campaign.coinsPerChai}/chai
            </p>
          </div>
        </div>
      </div>

      {/* Join Chai Club 50 Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-white">
              <Trophy className="h-4 w-4 text-amber-600" />
              Chai Club 50 Participation
            </p>
            <p className="mt-0.5 text-[11px] text-stone-500">
              Tier 1: {formatDateShort(campaign.tier1Deadline)} · Tier 2: {formatDateShort(campaign.tier2Deadline)}
            </p>
          </div>
          {member?.joined ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Check className="h-3 w-3" />
              You Have Joined
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Not Joined
            </span>
          )}
        </div>

        {!member?.joined && (
          <div className="mt-3 space-y-2.5 border-t border-stone-100 pt-2.5 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setShowTerms((v) => !v)}
              className="text-[11px] font-bold text-amber-800 underline dark:text-amber-400"
            >
              {showTerms ? "Hide Terms & Conditions" : "Read Terms & Conditions"}
            </button>
            {showTerms && (
              <p className="rounded-xl bg-stone-50 p-2.5 text-[10px] leading-relaxed text-stone-600 dark:bg-stone-900 dark:text-stone-400">
                {campaign.termsText}
              </p>
            )}
            <label className="flex cursor-pointer items-start gap-2 text-[11px] text-stone-700 dark:text-stone-300">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-stone-300"
              />
              <span>I accept Chai Club 50 Terms &amp; Conditions (only Delivered orders count).</span>
            </label>
            <button
              type="button"
              disabled={!acceptedTerms || busyKey === "join"}
              onClick={() =>
                runAction("join", () =>
                  apiRequest("/api/campaign/join", {
                    method: "POST",
                    body: JSON.stringify({ acceptedTerms: true })
                  })
                )
              }
              className="w-full rounded-xl bg-amber-700 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {busyKey === "join" ? "Joining..." : "Confirm Participation"}
            </button>
          </div>
        )}

        {/* Tier 1 & Tier 2 Status Cards */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 dark:border-amber-900/70 dark:bg-amber-950/25">
            <p className="flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-300">
              <Award className="h-3.5 w-3.5" />
              Tier 1 · {campaign.tier1Target} Chai
            </p>
            <p className="mt-0.5 text-[10px] text-stone-600 dark:text-stone-400">
              Guaranteed ₹{campaign.tier1MinCashback}–₹{campaign.tier1MaxCashback} ({campaign.cashSplitPct}% Cash /{" "}
              {campaign.coinSplitPct}% Coins)
            </p>
            <p className="mt-1 text-[10px] font-bold text-amber-800 dark:text-amber-300">
              Status: {member?.tier1Status || "In Progress"}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5 dark:border-stone-800 dark:bg-stone-900/70">
            <p className="flex items-center gap-1 text-[11px] font-bold text-stone-900 dark:text-stone-100">
              <Trophy className="h-3.5 w-3.5 text-amber-600" />
              Tier 2 · {campaign.tier2Target} Chai
            </p>
            <p className="mt-0.5 text-[10px] text-stone-600 dark:text-stone-400">
              Lucky Draw ₹{campaign.tier2MinCashback}–₹{campaign.tier2MaxCashback} · Draw:{" "}
              {formatDateShort(campaign.drawDate)}
            </p>
            <p className="mt-1 text-[10px] font-bold text-stone-800 dark:text-stone-200">
              Draw: {member?.tier2DrawStatus || "Not Eligible"}
            </p>
          </div>
        </div>
      </div>

      {/* Mystery Boxes Grid */}
      {campaign.mysteryBoxEnabled && (
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-white">
              <Gift className="h-4 w-4 text-amber-600" />
              Mystery Boxes (Har {campaign.mysteryBoxInterval} Chai par)
            </h4>
            <span className="text-[10px] font-semibold text-stone-500">
              1 Chai = {campaign.coinsPerChai} Coins
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {(member?.mysteryBoxes || []).map((box) => (
              <div
                key={box.boxIndex}
                className={`rounded-xl border p-2.5 text-[11px] ${
                  box.status === "Unlocked"
                    ? "border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/35"
                    : box.status === "Claimed"
                    ? "border-amber-400 bg-amber-50/80 dark:border-amber-700 dark:bg-amber-950/35"
                    : box.status === "Converted"
                    ? "border-stone-200 bg-stone-50 opacity-85 dark:border-stone-800 dark:bg-stone-900"
                    : "border-stone-200 bg-white opacity-70 dark:border-stone-800 dark:bg-stone-950"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-stone-900 dark:text-white">Box #{box.boxIndex}</span>
                  <span className="font-mono text-[10px] text-stone-500">{box.threshold} chai</span>
                </div>
                <p className="mt-0.5 truncate text-[10px] font-medium text-stone-700 dark:text-stone-300">
                  {box.prizeLabel}
                </p>
                <div className="mt-2">
                  {box.status === "Locked" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400">
                      <Lock className="h-3 w-3" /> Locked
                    </span>
                  )}
                  {box.status === "Unlocked" && (
                    <button
                      type="button"
                      disabled={busyKey === `claim-${box.boxIndex}`}
                      onClick={() =>
                        runAction(`claim-${box.boxIndex}`, () =>
                          apiRequest(`/api/campaign/mystery-box/${box.boxIndex}/claim`, { method: "POST" })
                        )
                      }
                      className="w-full rounded-lg bg-emerald-700 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {busyKey === `claim-${box.boxIndex}` ? "Claiming..." : "Claim Offer"}
                    </button>
                  )}
                  {box.status === "Claimed" && (
                    <button
                      type="button"
                      disabled={busyKey === `convert-${box.boxIndex}`}
                      onClick={() =>
                        runAction(`convert-${box.boxIndex}`, () =>
                          apiRequest(`/api/campaign/mystery-box/${box.boxIndex}/convert`, { method: "POST" })
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-amber-600 py-1 text-[10px] font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      <Coins className="h-3 w-3" />
                      {busyKey === `convert-${box.boxIndex}` ? "Converting..." : `+${box.coinsValue} Coins`}
                    </button>
                  )}
                  {box.status === "Converted" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> +{box.coinsCredited || box.coinsValue} Coins Added
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* One-Time Saved UPI Details */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            My UPI Details (Cashback Payouts)
          </p>
          {member?.rewardUpiId && !editingUpi && (
            <button
              type="button"
              onClick={() => {
                setUpiInput(member.rewardUpiId);
                setEditingUpi(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2 py-1 text-[10px] font-semibold hover:bg-stone-100 dark:border-stone-700"
            >
              <Edit3 className="h-3 w-3" /> Edit UPI ID
            </button>
          )}
        </div>

        {member?.rewardUpiId && !editingUpi ? (
          <div className="mt-2 rounded-xl bg-stone-50 px-3 py-2 dark:bg-stone-900">
            <p className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-400">
              {member.rewardUpiId}
            </p>
            <p className="mt-0.5 text-[10px] text-stone-500">
              Saved once &amp; reused automatically for future Redeem Cash requests. Editing never alters pending payouts.
            </p>
          </div>
        ) : (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="name@okaxis / 9826012345@ybl"
              className="min-h-[38px] flex-1 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 font-mono text-xs dark:border-stone-700 dark:bg-stone-900"
            />
            <button
              type="button"
              disabled={busyKey === "upi"}
              onClick={() =>
                runAction("upi", async () => {
                  const res = await apiRequest("/api/campaign/upi", {
                    method: "POST",
                    body: JSON.stringify({ upiId: upiInput })
                  });
                  setEditingUpi(false);
                  return res;
                })
              }
              className="min-h-[38px] shrink-0 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-600"
            >
              {busyKey === "upi" ? "Saving..." : member?.rewardUpiId ? "Update UPI" : "Add UPI ID"}
            </button>
          </div>
        )}
      </div>

      {/* My Cashback Rewards (Tier 1 & Tier 2 separate entries) */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-amber-600" />
          My Rewards (Cashback &amp; Split)
        </h4>
        <p className="mt-0.5 text-[10px] text-stone-500">
          Cash portion UPI se redeem ho sakta hai. Wallet Coins sirf orders ke liye hain (never convertible to cash).
        </p>

        {rewards.length === 0 ? (
          <p className="mt-2.5 rounded-xl bg-stone-50 p-3 text-center text-[11px] text-stone-500 dark:bg-stone-900">
            No Tier 1 or Tier 2 cashback rewards unlocked yet. Complete {campaign.tier1Target} chai for Tier 1!
          </p>
        ) : (
          <div className="mt-2.5 space-y-2">
            {rewards.map((r) => {
              const cashAvailable = (r.cashAvailablePaise || 0) / 100;
              return (
                <div
                  key={r.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-stone-900 dark:text-white">{r.title}</p>
                      <p className="text-[10px] text-stone-500">
                        Generated: {formatDateShort(r.generatedAt)} · Total:{" "}
                        <strong className="font-mono">₹{r.totalAmountRupees}</strong>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-900 dark:text-amber-200">
                      {r.status}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg bg-white p-2 dark:bg-stone-900">
                      <p className="text-[10px] text-stone-500">Cash ({r.cashSplitPct}%)</p>
                      <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        ₹{Number(r.cashAmountRupees).toFixed(2)}
                      </p>
                      <p className="text-[9px] font-semibold text-stone-500">{r.cashStatus}</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 dark:bg-stone-900">
                      <p className="text-[10px] text-stone-500">Wallet Coins ({r.coinSplitPct}%)</p>
                      <p className="font-mono font-bold text-amber-700 dark:text-amber-400">
                        {r.coinsCredited} Coins
                      </p>
                      <p className="text-[9px] font-semibold text-stone-500">Orders only · No cashout</p>
                    </div>
                  </div>
                  {cashAvailable > 0 && (
                    <button
                      type="button"
                      disabled={busyKey === `redeem-${r.id}`}
                      onClick={() =>
                        runAction(`redeem-${r.id}`, () =>
                          apiRequest(`/api/campaign/rewards/${r.id}/redeem-cash`, {
                            method: "POST",
                            body: JSON.stringify({ upiId: member?.rewardUpiId || upiInput })
                          })
                        )
                      }
                      className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-700 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <IndianRupee className="h-3.5 w-3.5" />
                      {busyKey === `redeem-${r.id}`
                        ? "Submitting..."
                        : `Redeem Cash (₹${cashAvailable.toFixed(2)}) to UPI`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payout Requests History */}
      {payouts.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-stone-950">
          <h4 className="text-xs font-bold text-stone-900 dark:text-white">Cash Payout History</h4>
          <div className="mt-2 space-y-1.5">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 px-3 py-2 text-[11px] dark:bg-stone-900"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono font-bold text-stone-800 dark:text-stone-100">
                    ₹{Number(p.amountRupees).toFixed(2)} → {p.upiIdSnapshot}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {formatDateShort(p.requestedAt)}
                    {p.utrRef ? ` · UTR: ${p.utrRef}` : ""}
                    {p.failureReason ? ` · ${p.failureReason}` : ""}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    p.status === "Paid"
                      ? "bg-emerald-100 text-emerald-800"
                      : p.status === "Failed"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export { RewardsTabPanel };

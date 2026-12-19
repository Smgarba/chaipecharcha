import { useCallback, useEffect, useState } from "react";
import { Award, Check, CheckCircle2, Gift, Sparkles, Trophy } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, getSocket } from "../services/api.js";

function computeCartPreview(cart, subtotal, campaign) {
  if (!campaign || !Array.isArray(cart) || cart.length === 0) {
    return { previewUnits: 0, boostTriggered: false };
  }
  let rawQty = 0;
  for (const line of cart) {
    const qty = Math.max(0, Number(line?.qty) || 0);
    const name = String(line?.menuItem?.name || "").toLowerCase();
    const category = String(line?.menuItem?.category || "").toLowerCase();
    const variant = String(line?.variantName || "").toLowerCase();
    const isChai = /chai|tea|kulhad|masala|adrak|elaichi|kesar|flask/.test(`${name} ${category} ${variant}`);
    if (campaign.countAllItems || isChai) {
      rawQty += qty;
    }
  }
  const threshold = Number(campaign.highOrderThreshold) || 250;
  const fillCount = Number(campaign.highOrderFillCount) || 3;
  const boostTriggered = threshold > 0 && subtotal >= threshold && rawQty < fillCount;
  return {
    previewUnits: boostTriggered ? fillCount : rawQty,
    boostTriggered
  };
}

function ChaiProgressBar({
  cart = [],
  subtotal = 0,
  showCartPreview = true,
  onOpenRewards,
  onOpenAuth
}) {
  const { user, refreshMe } = useAuth();
  const [data, setData] = useState(null);
  const [claimingBox, setClaimingBox] = useState(null);
  const [joiningOpen, setJoiningOpen] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [joiningBusy, setJoiningBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const endpoint = user ? "/api/campaign/me" : "/api/campaign/current";
      const res = await apiRequest(endpoint);
      setData(res);
    } catch {
      // Keep cart and orders usable even if campaign endpoint is momentarily unavailable
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    const handleUpdate = (payload) => {
      if (!payload?.userId || !user?.id || payload.userId === user.id) {
        load();
      }
    };
    socket.on("campaign:updated", handleUpdate);
    return () => {
      socket.off("campaign:updated", handleUpdate);
    };
  }, [load, user?.id]);

  if (!data?.visible || !data?.campaign) return null;

  const { campaign, member } = data;
  const isJoined = Boolean(user && member?.joined);
  const target = campaign.targetChai || 50;
  const interval = campaign.mysteryBoxInterval || 5;
  const currentCount = member?.qualifyingChaiCount || 0;
  const currentPct = Math.min(100, Math.round((currentCount / target) * 100));
  const { previewUnits, boostTriggered } = showCartPreview
    ? computeCartPreview(cart, subtotal, campaign)
    : { previewUnits: 0, boostTriggered: false };
  const previewTotal = Math.min(target, currentCount + previewUnits);
  const previewPct = Math.min(100, Math.round((previewTotal / target) * 100));

  const currentBoxFill = member ? member.currentBoxFill : 0;
  const currentBoxSize = member ? member.currentBoxSize : interval;
  const remainingInBox = member ? member.remainingInCurrentBox : interval;
  const boxFillPct = Math.min(100, Math.round((currentBoxFill / currentBoxSize) * 100));
  const previewBoxFill = Math.min(currentBoxSize, currentBoxFill + previewUnits);
  const previewBoxPct = Math.min(100, Math.round((previewBoxFill / currentBoxSize) * 100));

  const unlockedBox = member?.mysteryBoxes?.find((b) => b.status === "Unlocked");

  const handleClaim = async (boxIndex) => {
    setError("");
    setFeedback("");
    setClaimingBox(boxIndex);
    try {
      const res = await apiRequest(`/api/campaign/mystery-box/${boxIndex}/claim`, {
        method: "POST"
      });
      setData(res);
      setFeedback(res.message || `Mystery Box #${boxIndex} claimed!`);
      await refreshMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not claim box");
    } finally {
      setClaimingBox(null);
    }
  };

  const handleConfirmJoin = async () => {
    if (!acceptedTerms) return;
    setError("");
    setFeedback("");
    setJoiningBusy(true);
    try {
      const res = await apiRequest("/api/campaign/join", {
        method: "POST",
        body: JSON.stringify({ acceptedTerms: true })
      });
      setData(res);
      setJoiningOpen(false);
      setAcceptedTerms(false);
      setFeedback("You have joined Chai Club 50! Ab aapki golden progress bar live track hogi.");
      await refreshMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to join right now");
    } finally {
      setJoiningBusy(false);
    }
  };

  const milestoneBoxes = [];
  for (let m = interval; m <= target; m += interval) {
    milestoneBoxes.push(m);
  }

  // NOT JOINED VIEW — show benefits of joining Chai Club 50 + inline join flow
  if (!isJoined) {
    return (
      <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-br from-[#FFF9E8] via-[#FEF3C7]/75 to-white p-3.5 shadow-sm dark:border-amber-700/70 dark:from-[#261B0A] dark:via-[#1C1408] dark:to-stone-950">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="truncate text-xs font-bold text-amber-950 dark:text-amber-200">
                Join {campaign.title}
              </p>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-amber-900/85 dark:text-amber-300/85">
              Join karein aur har chai order par free rewards, coins &amp; cashback paayen!
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
            Free Join
          </span>
        </div>

        {/* Benefits Grid — clearly explains "join karo usse kya hoga" */}
        <ul className="mt-2.5 grid gap-1.5 text-[11px] text-stone-700 sm:grid-cols-2 dark:text-stone-300">
          <li className="flex items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 dark:bg-stone-900/80">
            <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Har <strong>{interval} chai</strong> par Mystery Box (<strong>{campaign.mysteryBoxPrizeLabel}</strong> ya{" "}
              <strong>{interval * campaign.coinsPerChai} Coins</strong>)
            </span>
          </li>
          <li className="flex items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 dark:bg-stone-900/80">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              <strong>₹{campaign.highOrderThreshold}+</strong> order par golden bar{" "}
              <strong>{campaign.highOrderFillCount}/{interval} instant fill</strong>
            </span>
          </li>
          <li className="flex items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 dark:bg-stone-900/80">
            <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>
              <strong>{campaign.tier1Target} chai (Tier 1)</strong>: Guaranteed{" "}
              <strong>₹{campaign.tier1MinCashback}–₹{campaign.tier1MaxCashback}</strong> cashback ({campaign.cashSplitPct}% Cash / {campaign.coinSplitPct}% Coins)
            </span>
          </li>
          <li className="flex items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 dark:bg-stone-900/80">
            <Trophy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              <strong>{campaign.tier2Target} chai (Tier 2)</strong>: Lucky draw me{" "}
              <strong>₹{campaign.tier2MinCashback}–₹{campaign.tier2MaxCashback}</strong> jeetne ka mauka!
            </span>
          </li>
        </ul>

        {user && currentCount > 0 && (
          <p className="mt-2 rounded-lg bg-amber-100/80 px-2.5 py-1.5 text-[10px] font-semibold text-amber-950 dark:bg-amber-950/40 dark:text-amber-200">
            Aapki <strong>{currentCount}/{target}</strong> qualifying chai already track ho chuki hai — join karte hi golden bar aur Tier 1/2 cashback unlock start ho jayega!
          </p>
        )}

        {/* Action: Sign In (if guest) OR inline Join Club flow */}
        {!user ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-2.5 w-full rounded-xl bg-amber-700 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-800"
          >
            Sign In &amp; Join Chai Club 50
          </button>
        ) : !joiningOpen ? (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setJoiningOpen(true)}
              className="flex-1 rounded-xl bg-amber-700 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-800"
            >
              Join Chai Club 50
            </button>
            {onOpenRewards && (
              <button
                type="button"
                onClick={onOpenRewards}
                className="shrink-0 rounded-xl border border-amber-400 bg-white px-3 py-2 text-[11px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-stone-900 dark:text-amber-300"
              >
                Rewards →
              </button>
            )}
          </div>
        ) : (
          <div className="mt-2.5 space-y-2 rounded-xl border border-amber-300 bg-white/95 p-3 dark:border-amber-800 dark:bg-stone-900">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowTerms((v) => !v)}
                className="text-[11px] font-bold text-amber-800 underline dark:text-amber-400"
              >
                {showTerms ? "Hide Terms & Conditions" : "Read Terms & Conditions"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setJoiningOpen(false);
                  setAcceptedTerms(false);
                }}
                className="text-[10px] font-semibold text-stone-500 hover:text-stone-800"
              >
                Cancel
              </button>
            </div>
            {showTerms && (
              <p className="rounded-lg bg-stone-50 p-2 text-[10px] leading-relaxed text-stone-600 dark:bg-stone-950 dark:text-stone-400">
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
              disabled={!acceptedTerms || joiningBusy}
              onClick={handleConfirmJoin}
              className="w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {joiningBusy ? "Joining..." : "Confirm Participation"}
            </button>
          </div>
        )}

        {error && <p className="mt-2 text-[11px] font-semibold text-red-600">{error}</p>}
      </div>
    );
  }

  // JOINED VIEW — live golden 50-chai progress bar & Mystery Box tracker
  return (
    <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-br from-[#FFF9E8] via-[#FEF3C7]/70 to-white p-3.5 shadow-sm dark:border-amber-700/70 dark:from-[#261B0A] dark:via-[#1C1408] dark:to-stone-950">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Gift className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="truncate text-xs font-bold text-amber-950 dark:text-amber-200">
              {campaign.title}
            </p>
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Check className="h-2.5 w-2.5" />
              Joined
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] font-medium text-amber-900/80 dark:text-amber-300/85">
            {user.fullName} · <strong className="font-mono tabular-nums">{currentCount}/{target}</strong> Chai
            {member?.remainingToTarget > 0 ? ` (${member.remainingToTarget} left)` : " (Completed!)"}
          </p>
        </div>
        {onOpenRewards && (
          <button
            type="button"
            onClick={onOpenRewards}
            className="shrink-0 rounded-lg border border-amber-400 bg-white/90 px-2 py-1 text-[10px] font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-stone-900 dark:text-amber-300"
          >
            Rewards →
          </button>
        )}
      </div>

      {/* Golden 50-Chai Progress Line */}
      <div className="mt-3">
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-amber-950/15 dark:bg-stone-800">
          {previewPct > currentPct && (
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-amber-300/70 transition-all duration-300 dark:bg-amber-500/35"
              style={{ width: `${previewPct}%` }}
            />
          )}
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-[#B8860B] via-[#EAB308] to-[#FDE047] shadow-[0_0_10px_rgba(234,179,8,0.65)] transition-all duration-500"
            style={{ width: `${currentPct}%` }}
          />
          {milestoneBoxes.map((ms) => (
            <span
              key={ms}
              style={{ left: `${(ms / target) * 100}%` }}
              className="absolute top-0 bottom-0 w-px bg-white/70 dark:bg-stone-950/70"
              title={`Mystery Box at ${ms} chai`}
            />
          ))}
        </div>
        <div className="mt-1 flex items-center justify-between font-mono text-[9px] font-semibold text-amber-900/75 dark:text-amber-300/75">
          <span>0</span>
          <span className="inline-flex items-center gap-0.5">
            <Award className="h-2.5 w-2.5 text-amber-600" />
            T1: {campaign.tier1Target} ({member?.tier1Status || "In Progress"})
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Trophy className="h-2.5 w-2.5 text-amber-600" />
            T2: {campaign.tier2Target}
          </span>
        </div>
      </div>

      {/* Current 5-Chai Mystery Box Golden Line */}
      <div className="mt-2.5 rounded-xl border border-amber-200/80 bg-white/80 p-2.5 dark:border-amber-900/60 dark:bg-stone-900/80">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-stone-800 dark:text-stone-100">
            Mystery Box #{member?.currentBoxIndex || 1} ({currentBoxFill}/{currentBoxSize} chai)
          </span>
          <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
            {remainingInBox > 0 ? `${remainingInBox} more` : "Unlocked!"}
          </span>
        </div>
        <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
          {previewBoxPct > boxFillPct && (
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-amber-300/80 transition-all duration-300"
              style={{ width: `${previewBoxPct}%` }}
            />
          )}
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-[#C28A14] via-[#F5C542] to-[#FFF0A5] transition-all duration-500"
            style={{ width: `${boxFillPct}%` }}
          />
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-stone-600 dark:text-stone-400">
          <Sparkles className="h-3 w-3 shrink-0 text-amber-600" />
          {boostTriggered ? (
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              ₹{campaign.highOrderThreshold}+ boost active! Delivery ke baad +{previewUnits}/{currentBoxSize} golden bar bhar jayegi.
            </span>
          ) : (
            <span>
              Prize: <strong>{campaign.mysteryBoxPrizeLabel}</strong> or{" "}
              <strong>{interval * campaign.coinsPerChai} Coins</strong> · Order ₹{campaign.highOrderThreshold}+ ={" "}
              {campaign.highOrderFillCount}/{currentBoxSize} fill!
            </span>
          )}
        </p>
      </div>

      {/* Instant Claim button if a box is unlocked */}
      {unlockedBox && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
              Mystery Box #{unlockedBox.boxIndex} Ready!
            </p>
            <p className="truncate text-[10px] text-emerald-800/85 dark:text-emerald-300/85">
              {unlockedBox.prizeLabel} · or +{unlockedBox.coinsValue} Coins
            </p>
          </div>
          <button
            type="button"
            disabled={claimingBox === unlockedBox.boxIndex}
            onClick={() => handleClaim(unlockedBox.boxIndex)}
            className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
          >
            {claimingBox === unlockedBox.boxIndex ? "Claiming..." : "Claim"}
          </button>
        </div>
      )}

      {feedback && (
        <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {feedback}
        </p>
      )}
      {error && <p className="mt-2 text-[11px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}

export { ChaiProgressBar };

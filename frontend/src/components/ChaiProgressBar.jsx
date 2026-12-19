import { useCallback, useEffect, useState } from "react";
import { Award, Check, CheckCircle2, Crown, Gift, Sparkles, Star, Trophy } from "lucide-react";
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
      setFeedback("Welcome to Chai Club 50! Golden progress bar ab live hai.");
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

  // Magical Royal Midnight-Espresso & Gold shell (crisp contrast in both light & Christmas themes)
  const shellClass =
    "relative overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#1A1008] via-[#2B1810] to-[#120A1A] p-4 text-amber-50 shadow-[0_12px_36px_-10px_rgba(245,158,11,0.45)]";

  const auraDecor = (
    <>
      <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-amber-400/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-fuchsia-500/15 blur-2xl" />
      <Sparkles className="animate-club-sparkle pointer-events-none absolute top-3 right-12 h-3.5 w-3.5 text-amber-300/70" />
      <Star
        className="animate-club-sparkle pointer-events-none absolute right-5 bottom-4 h-2.5 w-2.5 fill-amber-200 text-amber-200/75"
        style={{ animationDelay: "1.1s" }}
      />
    </>
  );

  // NOT JOINED VIEW — magical invitation card showing all benefits + inline join flow
  if (!isJoined) {
    return (
      <div className={shellClass}>
        {auraDecor}
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/50 bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 text-stone-950 shadow-[0_0_16px_rgba(251,191,36,0.5)]">
                <Crown className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold tracking-tight text-amber-100">
                  {campaign.title}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-amber-200/80">
                  Join karein aur har chai par magical Mystery Boxes &amp; cashback paayen!
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200">
              Free VIP
            </span>
          </div>

          <ul className="mt-3 grid gap-1.5 text-[11px] text-amber-50/90 sm:grid-cols-2">
            <li className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-white/5 px-2.5 py-2 backdrop-blur-sm">
              <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>
                Har <strong className="text-amber-200">{interval} chai</strong> par Mystery Box (
                <strong className="text-amber-200">{campaign.mysteryBoxPrizeLabel}</strong> ya{" "}
                <strong className="text-amber-200">{interval * campaign.coinsPerChai} Coins</strong>)
              </span>
            </li>
            <li className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-white/5 px-2.5 py-2 backdrop-blur-sm">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-300" />
              <span>
                <strong className="text-amber-200">₹{campaign.highOrderThreshold}+</strong> order par golden bar{" "}
                <strong className="text-amber-200">
                  {campaign.highOrderFillCount}/{interval} instant fill
                </strong>
              </span>
            </li>
            <li className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-white/5 px-2.5 py-2 backdrop-blur-sm">
              <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>
                <strong className="text-emerald-200">{campaign.tier1Target} chai (Tier 1)</strong>: Guaranteed{" "}
                <strong className="text-emerald-200">
                  ₹{campaign.tier1MinCashback}–₹{campaign.tier1MaxCashback}
                </strong>{" "}
                cashback ({campaign.cashSplitPct}/{campaign.coinSplitPct})
              </span>
            </li>
            <li className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-white/5 px-2.5 py-2 backdrop-blur-sm">
              <Trophy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>
                <strong className="text-amber-200">{campaign.tier2Target} chai (Tier 2)</strong>: Lucky draw{" "}
                <strong className="text-amber-200">
                  ₹{campaign.tier2MinCashback}–₹{campaign.tier2MaxCashback}
                </strong>{" "}
                jackpot!
              </span>
            </li>
          </ul>

          {user && currentCount > 0 && (
            <p className="mt-2.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3 py-1.5 text-[10px] font-semibold text-amber-100">
              Aapki <strong>{currentCount}/{target}</strong> qualifying chai already track hai — join karte hi golden bar aur Tier rewards unlock honge!
            </p>
          )}

          {!user ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="animate-golden-shimmer mt-3 w-full rounded-xl bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 py-2.5 text-xs font-extrabold tracking-wide text-stone-950 shadow-[0_6px_20px_-4px_rgba(251,191,36,0.6)] transition hover:brightness-105"
            >
              Sign In &amp; Unlock Chai Club 50 ✨
            </button>
          ) : !joiningOpen ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setJoiningOpen(true)}
                className="animate-golden-shimmer flex-1 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 py-2.5 text-xs font-extrabold tracking-wide text-stone-950 shadow-[0_6px_20px_-4px_rgba(251,191,36,0.6)] transition hover:brightness-105"
              >
                Join Chai Club 50 ✨
              </button>
              {onOpenRewards && (
                <button
                  type="button"
                  onClick={onOpenRewards}
                  className="shrink-0 rounded-xl border border-amber-300/50 bg-white/10 px-3 py-2.5 text-[11px] font-bold text-amber-100 backdrop-blur-sm transition hover:bg-white/20"
                >
                  Rewards →
                </button>
              )}
            </div>
          ) : (
            <div className="mt-3 space-y-2 rounded-xl border border-amber-300/40 bg-black/45 p-3 backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowTerms((v) => !v)}
                  className="text-[11px] font-bold text-amber-300 underline"
                >
                  {showTerms ? "Hide Terms & Conditions" : "Read Terms & Conditions"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJoiningOpen(false);
                    setAcceptedTerms(false);
                  }}
                  className="text-[10px] font-semibold text-amber-200/70 hover:text-amber-100"
                >
                  Cancel
                </button>
              </div>
              {showTerms && (
                <p className="rounded-lg border border-white/10 bg-white/5 p-2 text-[10px] leading-relaxed text-amber-100/85">
                  {campaign.termsText}
                </p>
              )}
              <label className="flex cursor-pointer items-start gap-2 text-[11px] text-amber-50">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-amber-400/50 accent-amber-400"
                />
                <span>I accept Chai Club 50 Terms &amp; Conditions (Delivered orders count).</span>
              </label>
              <button
                type="button"
                disabled={!acceptedTerms || joiningBusy}
                onClick={handleConfirmJoin}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 py-2 text-xs font-extrabold text-stone-950 shadow-md transition hover:brightness-105 disabled:opacity-50"
              >
                {joiningBusy ? "Unlocking Club..." : "Confirm & Join Club"}
              </button>
            </div>
          )}

          {error && <p className="mt-2 text-[11px] font-semibold text-rose-300">{error}</p>}
        </div>
      </div>
    );
  }

  // JOINED VIEW — magical glowing golden progress bar & Mystery Box vault
  return (
    <div className={shellClass}>
      {auraDecor}
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-600 text-stone-950 shadow-[0_0_18px_rgba(251,191,36,0.55)]">
              <Crown className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate font-display text-sm font-bold text-amber-100">
                  {campaign.title}
                </p>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200">
                  <Check className="h-2.5 w-2.5" />
                  VIP Active
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-amber-200/85">
                {user.fullName} ·{" "}
                <strong className="font-mono tabular-nums text-yellow-300">
                  {currentCount}/{target}
                </strong>{" "}
                Chai
                {member?.remainingToTarget > 0 ? ` (${member.remainingToTarget} left)` : " · Mastered!"}
              </p>
            </div>
          </div>
          {onOpenRewards && (
            <button
              type="button"
              onClick={onOpenRewards}
              className="shrink-0 rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 py-1.5 text-[10px] font-bold text-amber-100 backdrop-blur-sm transition hover:bg-amber-400/25"
            >
              Rewards →
            </button>
          )}
        </div>

        {/* Magical Shimmering Golden 50-Chai Track */}
        <div className="mt-3.5">
          <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-amber-400/30 bg-black/50 shadow-inner">
            {previewPct > currentPct && (
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-amber-300/35 transition-all duration-300"
                style={{ width: `${previewPct}%` }}
              />
            )}
            <div
              className="animate-golden-shimmer relative h-full rounded-full bg-gradient-to-r from-[#B45309] via-[#FDE047] to-[#D97706] shadow-[0_0_16px_rgba(250,204,21,0.8)] transition-all duration-500"
              style={{ width: `${Math.max(currentCount > 0 ? 4 : 0, currentPct)}%` }}
            />
            {milestoneBoxes.map((ms) => {
              const reached = currentCount >= ms;
              return (
                <span
                  key={ms}
                  style={{ left: `${(ms / target) * 100}%` }}
                  className={`absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition ${
                    reached
                      ? "border-white bg-yellow-200 shadow-[0_0_8px_#fde047]"
                      : "border-amber-200/40 bg-stone-900/80"
                  }`}
                  title={`Mystery Box at ${ms} chai`}
                />
              );
            })}
          </div>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] font-semibold text-amber-200/80">
            <span>0</span>
            <span className="inline-flex items-center gap-0.5 text-emerald-300">
              <Award className="h-2.5 w-2.5" />
              T1: {campaign.tier1Target} ({member?.tier1Status || "In Progress"})
            </span>
            <span className="inline-flex items-center gap-0.5 text-yellow-300">
              <Trophy className="h-2.5 w-2.5" />
              T2: {campaign.tier2Target}
            </span>
          </div>
        </div>

        {/* Mystery Box Chest Sub-Card */}
        <div className="mt-3 rounded-xl border border-amber-300/25 bg-white/5 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1.5 font-bold text-amber-100">
              <Gift className="h-3.5 w-3.5 text-amber-300" />
              Mystery Box #{member?.currentBoxIndex || 1} ({currentBoxFill}/{currentBoxSize})
            </span>
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-yellow-200">
              {remainingInBox > 0 ? `${remainingInBox} to unlock` : "Ready!"}
            </span>
          </div>
          <div className="relative mt-2 h-2 w-full overflow-hidden rounded-full bg-black/55">
            {previewBoxPct > boxFillPct && (
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-amber-200/40 transition-all duration-300"
                style={{ width: `${previewBoxPct}%` }}
              />
            )}
            <div
              className="animate-golden-shimmer relative h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-400 shadow-[0_0_12px_rgba(253,224,71,0.75)] transition-all duration-500"
              style={{ width: `${boxFillPct}%` }}
            />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium text-amber-100/80">
            <Sparkles className="h-3 w-3 shrink-0 text-yellow-300" />
            {boostTriggered ? (
              <span className="font-bold text-emerald-300">
                ₹{campaign.highOrderThreshold}+ boost active! Delivery ke baad +{previewUnits}/{currentBoxSize} golden bar bhar jayegi.
              </span>
            ) : (
              <span>
                Prize: <strong className="text-amber-200">{campaign.mysteryBoxPrizeLabel}</strong> or{" "}
                <strong className="text-amber-200">{interval * campaign.coinsPerChai} Coins</strong> · ₹{campaign.highOrderThreshold}+ order ={" "}
                {campaign.highOrderFillCount}/{currentBoxSize} fill!
              </span>
            )}
          </p>
        </div>

        {/* Instant Claim Banner */}
        {unlockedBox && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/60 bg-gradient-to-r from-emerald-900/75 to-teal-900/75 px-3 py-2.5 shadow-[0_0_20px_-4px_rgba(16,185,129,0.5)]">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-emerald-100">
                ✨ Mystery Box #{unlockedBox.boxIndex} Unlocked!
              </p>
              <p className="truncate text-[10px] text-emerald-200/90">
                {unlockedBox.prizeLabel} · or +{unlockedBox.coinsValue} Coins
              </p>
            </div>
            <button
              type="button"
              disabled={claimingBox === unlockedBox.boxIndex}
              onClick={() => handleClaim(unlockedBox.boxIndex)}
              className="shrink-0 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-300 px-3 py-1.5 text-[11px] font-extrabold text-stone-950 shadow hover:brightness-105 disabled:opacity-60"
            >
              {claimingBox === unlockedBox.boxIndex ? "Claiming..." : "Claim Gift"}
            </button>
          </div>
        )}

        {feedback && (
          <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {feedback}
          </p>
        )}
        {error && <p className="mt-2 text-[11px] font-semibold text-rose-300">{error}</p>}
      </div>
    </div>
  );
}

export { ChaiProgressBar };

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Check, Minus, Plus } from "lucide-react";

const SETTLE_EASE = [0.16, 1, 0.3, 1];

/**
 * 1. Skeleton Handoff
 * Smooth obsidian shimmer skeleton that crossfades into live content with zero layout shift.
 */
function SkeletonHandoff({ loading, skeleton, children, className = "" }) {
  const prefersReduced = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="menu-skeleton"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: prefersReduced ? 0.08 : 0.22, ease: SETTLE_EASE } }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="menu-live"
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0.1 : 0.34, ease: SETTLE_EASE }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 2. Tab Pill Glide
 * Segmented filter/ML selector with a single spring-gliding shared layoutId indicator.
 */
function TabPillGlide({
  options,
  value,
  onChange,
  layoutGroupId,
  variant = "gold",
  className = "",
  ariaLabel = "Options"
}) {
  const prefersReduced = useReducedMotion();
  const isCompact = variant === "ml";
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/20 bg-[#121216] p-1 ${className}`}
    >
      {options.map((opt) => {
        const optValue = typeof opt === "string" ? opt : opt.value;
        const optLabel = typeof opt === "string" ? opt : opt.label;
        const optSub = typeof opt === "object" && opt.sub ? opt.sub : null;
        const active = value === optValue;
        return (
          <button
            key={optValue}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(optValue)}
            className={`relative shrink-0 cursor-pointer rounded-lg font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
              isCompact
                ? "flex min-h-[38px] flex-1 items-center justify-center px-2 py-1.5 text-[11px] sm:px-3 sm:text-xs"
                : "min-h-[38px] px-3.5 py-2 text-xs"
            } ${active ? "text-[#09090B]" : "text-[#C2B89F] hover:text-[#F5F0E6]"}`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={
                  prefersReduced
                    ? { duration: 0.08 }
                    : { type: "spring", stiffness: 460, damping: 34, mass: 0.7 }
                }
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#D4AF37] via-[#F0CA65] to-[#D4AF37] shadow-[0_6px_18px_rgba(212,175,55,0.28)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1 sm:gap-1.5">
              <span>{optLabel}</span>
              {optSub && (
                <span className={`font-mono text-[10px] tabular-nums ${active ? "text-[#09090B]/80" : "text-[#D4AF37]/85"}`}>
                  {optSub}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * 3. Liquid Heart
 * Favorite button with animated liquid fill wave + delicate golden droplets on activation.
 */
function LiquidHeartButton({ active, onToggle, label = "Save dish", className = "" }) {
  const prefersReduced = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e) => {
    e.stopPropagation();
    if (!active) setBurstKey((k) => k + 1);
    onToggle?.();
  };

  const clipId = useRef(`lh_${Math.random().toString(36).slice(2, 8)}`).current;

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label={active ? `Remove ${label} from favorites` : `Add ${label} to favorites`}
      aria-pressed={active}
      whileTap={prefersReduced ? undefined : { scale: 0.86 }}
      className={`relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#F5F0E6]/18 bg-[#09090B]/70 text-[#F5F0E6] backdrop-blur-md transition-colors hover:border-[#D4AF37]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <motion.rect
            x="0"
            width="24"
            height="24"
            fill="#F43F5E"
            initial={false}
            animate={{ y: active ? 0 : 24 }}
            transition={prefersReduced ? { duration: 0.1 } : { duration: 0.42, ease: SETTLE_EASE }}
          />
          {active && !prefersReduced && (
            <motion.path
              key={`wave-${burstKey}`}
              d="M-6 12 Q 0 9, 6 12 T 18 12 T 30 12 V 26 H -6 Z"
              fill="#FB7185"
              initial={{ y: 12, x: 0, opacity: 0.9 }}
              animate={{ y: -14, x: -6, opacity: 0 }}
              transition={{ duration: 0.58, ease: "easeOut" }}
            />
          )}
        </g>
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill="none"
          stroke={active ? "#FB7185" : "currentColor"}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>

      {burstKey > 0 && active && !prefersReduced && (
        <span key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <motion.span
              key={deg}
              className="absolute top-1/2 left-1/2 h-1 w-1 rounded-full bg-[#F0CA65]"
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{
                x: Math.cos((deg * Math.PI) / 180) * 18,
                y: Math.sin((deg * Math.PI) / 180) * 18,
                opacity: 0,
                scale: 0.3
              }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          ))}
        </span>
      )}
    </motion.button>
  );
}

/**
 * 4. Velocity Tilt
 * Smooth pointer/velocity-driven 3D perspective tilt using compositor transforms only.
 */
function VelocityTiltStage({ children, maxTilt = 7, className = "", disabled = false }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 240,
    damping: 22,
    mass: 0.6
  });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 240,
    damping: 22,
    mass: 0.6
  });

  const handleMove = (e) => {
    if (disabled || prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (disabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective: "1100px" }} className={className}>
      <motion.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 5. Button to Progress (+ Add / Remove Stepper)
 * Pressing Add triggers a crisp progress fill sweep -> check mark -> live qty stepper.
 */
function ButtonToProgress({
  qty = 0,
  disabled = false,
  label = "Add to Cart",
  onAdd,
  onIncrement,
  onDecrement,
  className = ""
}) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState("idle"); // idle | progress | done
  const timerRef = useRef([]);

  useEffect(() => {
    return () => {
      timerRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const triggerAdd = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (disabled || phase !== "idle") return;
      if (prefersReduced) {
        onAdd?.();
        return;
      }
      setPhase("progress");
      const t1 = setTimeout(() => {
        onAdd?.();
        setPhase("done");
      }, 220);
      const t2 = setTimeout(() => {
        setPhase("idle");
      }, 620);
      timerRef.current.push(t1, t2);
    },
    [disabled, phase, prefersReduced, onAdd]
  );

  if (qty > 0 && phase === "idle") {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className={`inline-flex min-h-[42px] items-center justify-between rounded-xl border border-[#D4AF37]/45 bg-[#121216] p-1 text-[#F5F0E6] shadow-lg ${className}`}
      >
        <button
          type="button"
          onClick={onDecrement}
          aria-label="Remove one"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#F0CA65] transition hover:bg-[#D4AF37]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[28px] px-1.5 text-center font-mono text-xs font-bold tabular-nums text-[#F0CA65]">
          {qty}
        </span>
        <button
          type="button"
          onClick={onIncrement}
          aria-label="Add one more"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F0CA65] text-[#09090B] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={triggerAdd}
      className={`relative inline-flex min-h-[42px] cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E5BE4D] to-[#D4AF37] px-5 py-2 text-xs font-bold whitespace-nowrap text-[#09090B] shadow-[0_8px_22px_rgba(212,175,55,0.22)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CA65] ${className}`}
    >
      {phase === "progress" && (
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.22, ease: "linear" }}
          style={{ transformOrigin: "left" }}
          className="absolute inset-0 bg-[#09090B]/25"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {phase === "progress" ? (
          "Adding..."
        ) : phase === "done" ? (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>Added</span>
          </>
        ) : (
          <>
            <Plus className="h-3.5 w-3.5" />
            <span>{label}</span>
          </>
        )}
      </span>
    </button>
  );
}

/**
 * 6. Hold to Confirm
 * Press and hold (~650ms) to confirm high-intent actions (e.g., quick flask add or clear bag).
 */
function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding...",
  confirmedLabel = "Confirmed",
  durationMs = 650,
  disabled = false,
  onConfirm,
  variant = "gold",
  className = ""
}) {
  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const doneTimerRef = useRef(0);

  const cancelHold = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    setHolding(false);
    setProgress(0);
  }, []);

  const startHold = useCallback(
    (e) => {
      if (disabled || confirmed) return;
      e?.preventDefault?.();
      cancelHold();
      setHolding(true);
      startRef.current = performance.now();
      const tick = (now) => {
        const pct = Math.min(1, (now - startRef.current) / durationMs);
        setProgress(pct);
        if (pct >= 1) {
          setHolding(false);
          setProgress(1);
          setConfirmed(true);
          try {
            if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
              navigator.vibrate(25);
            }
          } catch {
            // ignore
          }
          onConfirm?.();
          doneTimerRef.current = setTimeout(() => {
            setConfirmed(false);
            setProgress(0);
          }, 900);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [disabled, confirmed, durationMs, cancelHold, onConfirm]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    };
  }, []);

  const isDanger = variant === "danger";

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) startHold(e);
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") cancelHold();
      }}
      className={`relative inline-flex min-h-[42px] select-none touch-none cursor-pointer items-center justify-center overflow-hidden rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
        isDanger
          ? "border-red-500/35 bg-red-950/30 text-red-200 hover:border-red-400/60"
          : "border-[#D4AF37]/35 bg-[#121216] text-[#F5F0E6] hover:border-[#D4AF37]/70"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }}
        className={`pointer-events-none absolute inset-0 transition-none ${
          isDanger ? "bg-red-500/45" : "bg-gradient-to-r from-[#D4AF37]/45 via-[#F0CA65]/55 to-[#D4AF37]/45"
        }`}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {confirmed ? (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>{confirmedLabel}</span>
          </>
        ) : holding ? (
          <span>{holdingLabel}</span>
        ) : (
          <span>{label}</span>
        )}
      </span>
    </button>
  );
}

export {
  ButtonToProgress,
  HoldToConfirmButton,
  LiquidHeartButton,
  SETTLE_EASE,
  SkeletonHandoff,
  TabPillGlide,
  VelocityTiltStage
};

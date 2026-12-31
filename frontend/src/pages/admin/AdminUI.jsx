import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export function AdminCard({ className = "", children, ...props }) {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#121216] text-[#F5F0E6] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function AdminSectionHeader({ title, description, actions, className = "" }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0">
        <h2 className="font-sans text-xl font-semibold tracking-tight text-[#F5F0E6]">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-xs text-[#9A9AA4]">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export function AdminMetricCard({ label, value, hint, tone = "default", onClick }) {
  const toneClass =
    tone === "gold"
      ? "text-[#F0CA65]"
      : tone === "success"
        ? "text-emerald-400"
        : tone === "warning"
          ? "text-amber-400"
          : tone === "danger"
            ? "text-rose-400"
            : "text-[#F5F0E6]";

  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#121216] p-4 text-left transition-colors ${
        onClick ? "cursor-pointer hover:border-[#D4AF37]/40 hover:bg-[#17171C]" : ""
      }`}
    >
      <span className="text-xs font-medium text-[#9A9AA4]">{label}</span>
      <span className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${toneClass}`}>
        {value}
      </span>
      {hint && <span className="mt-1 text-[11px] text-[#7A7A85]">{hint}</span>}
    </Tag>
  );
}

const STATUS_STYLES = {
  SUCCESS: "text-emerald-400",
  VERIFIED: "text-emerald-400",
  PAID: "text-emerald-400",
  DELIVERED: "text-emerald-400",
  ONLINE: "text-emerald-400",
  ACTIVE: "text-emerald-400",
  RESOLVED: "text-emerald-400",
  INFO: "text-sky-400",
  NEW: "text-[#F0CA65]",
  ACCEPTED: "text-[#F0CA65]",
  OPEN: "text-[#F0CA65]",
  WARNING: "text-amber-400",
  PENDING: "text-amber-400",
  PREPARING: "text-amber-400",
  READY: "text-amber-400",
  "OUT FOR DELIVERY": "text-amber-400",
  FAILED: "text-rose-400",
  DENIED: "text-rose-400",
  CRITICAL: "text-rose-400",
  REJECTED: "text-rose-400",
  CANCELLED: "text-rose-400",
  OFFLINE: "text-[#7A7A85]"
};

export function AdminStatusText({ value, label }) {
  const key = String(value || "").toUpperCase();
  const color = STATUS_STYLES[key] || "text-[#C2B89F]";
  return (
    <span className={`font-mono text-[11px] font-medium whitespace-nowrap ${color}`}>
      {label || value || "—"}
    </span>
  );
}

export function AdminButton({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}) {
  const base =
    "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/50 disabled:cursor-not-allowed disabled:opacity-45";
  const sizes = {
    sm: "min-h-[32px] px-3 py-1.5 text-xs",
    md: "min-h-[38px] px-4 py-2 text-xs",
    lg: "min-h-[42px] px-5 py-2.5 text-sm"
  };
  const variants = {
    primary: "bg-[#D4AF37] text-[#09090B] font-semibold hover:bg-[#E2BF52]",
    secondary: "border border-white/[0.12] bg-[#18181D] text-[#F5F0E6] hover:border-white/[0.24] hover:bg-[#1F1F26]",
    ghost: "text-[#A8A8B3] hover:bg-white/[0.06] hover:text-[#F5F0E6]",
    danger: "border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
  };
  return (
    <button
      type={type}
      className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.secondary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminInput({ className = "", ...props }) {
  return (
    <input
      className={`min-h-[38px] w-full rounded-lg border border-white/[0.12] bg-[#0B0B0E] px-3 text-xs text-[#F5F0E6] placeholder:text-[#6E6E78] transition-colors focus:border-[#D4AF37] focus:outline-none ${className}`}
      {...props}
    />
  );
}

export function AdminSelect({ className = "", children, ...props }) {
  return (
    <select
      className={`min-h-[38px] w-full rounded-lg border border-white/[0.12] bg-[#0B0B0E] px-3 text-xs text-[#F5F0E6] transition-colors focus:border-[#D4AF37] focus:outline-none ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function AdminEmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#0F0F13] px-6 py-12 text-center">
      {Icon && (
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/[0.04] text-[#9A9AA4]">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="mt-3 text-sm font-semibold text-[#F5F0E6]">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-[#8A8A96]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AdminSkeletonRows({ rows = 6, cols = 6 }) {
  return (
    <div className="divide-y divide-white/[0.06]">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="grid gap-4 px-4 py-3.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="h-3.5 animate-pulse rounded bg-white/[0.06]" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdminBanner({ tone = "info", message, onDismiss }) {
  if (!message) return null;
  const styles =
    tone === "error"
      ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
      : tone === "success"
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
        : "border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#F0CA65]";
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${styles}`}>
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="truncate sm:whitespace-normal">{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="shrink-0 opacity-75 hover:opacity-100" aria-label="Dismiss">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function AdminDrawer({ open, title, subtitle, onClose, widthClass = "max-w-xl", footer, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-white/[0.1] bg-[#0F0F12] text-[#F5F0E6] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate font-sans text-base font-semibold text-[#F5F0E6]">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-xs text-[#9A9AA4]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9A9AA4] transition hover:bg-white/[0.06] hover:text-[#F5F0E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="border-t border-white/[0.08] px-5 py-3.5">{footer}</div>
        )}
      </aside>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  User,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { ChuskifyWordmark } from "../../components/BrandLogo.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  ADMIN_NAV_GROUPS,
  ADMIN_SIDEBAR_COLLAPSED_KEY,
  formatRoleLabel,
  getNavItemMeta
} from "./adminConfig.js";

function readCollapsedState() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(ADMIN_SIDEBAR_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminLayout({
  activeTab,
  onSelectTab,
  badges = {},
  searchValue = "",
  onSearchChange,
  alarmOn = true,
  onToggleAlarm,
  unacknowledgedCount = 0,
  onSilenceAll,
  alerts = [],
  children
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(readCollapsedState);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [activeTab]);

  const meta = getNavItemMeta(activeTab);
  const breadcrumbParts = String(meta?.breadcrumb || "Admin").split("/").map((s) => s.trim());

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/admin/login", { replace: true });
  };

  const renderNavContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Brand Row */}
        <div
          className={`flex h-15 shrink-0 items-center border-b border-white/[0.08] px-4 ${
            isNarrow ? "justify-center px-2" : "justify-between"
          }`}
        >
          {isNarrow ? (
            <button
              type="button"
              onClick={() => onSelectTab("overview")}
              aria-label="Chuskify Admin Home"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#D4AF37] font-display text-sm font-bold text-[#09090B]"
            >
              C
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab("overview")}
              className="flex cursor-pointer items-center gap-2 text-left whitespace-nowrap shrink-0"
            >
              <ChuskifyWordmark variant="dark" className="h-5 w-auto" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9A9AA4] hover:bg-white/[0.06] hover:text-[#F5F0E6]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4" aria-label="Admin navigation">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.id}>
              {!isNarrow && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#6E6E78] uppercase">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const badge = item.badgeKey ? badges[item.badgeKey] : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={isNarrow ? item.label : undefined}
                      onClick={() => onSelectTab(item.id)}
                      className={`group flex w-full cursor-pointer items-center rounded-lg transition-colors ${
                        isNarrow ? "justify-center p-2.5" : "justify-between gap-2 px-2.5 py-2"
                      } ${
                        active
                          ? "bg-[#D4AF37]/15 text-[#F0CA65]"
                          : "text-[#A0A0AC] hover:bg-white/[0.04] hover:text-[#F5F0E6]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-[#D4AF37]" : "text-[#7A7A86] group-hover:text-[#D5D5DC]"
                          }`}
                        />
                        {!isNarrow && (
                          <span className="truncate text-[13px] font-medium whitespace-nowrap">
                            {item.label}
                          </span>
                        )}
                      </span>
                      {!isNarrow && badge > 0 && (
                        <span
                          className={`shrink-0 font-mono text-[10px] font-semibold tabular-nums ${
                            active ? "text-[#F0CA65]" : "text-rose-400"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Storefront Link & Collapse Toggle */}
        <div className="shrink-0 space-y-1 border-t border-white/[0.08] p-2.5">
          <Link
            to="/"
            className={`flex items-center rounded-lg text-[12px] font-medium text-[#9A9AA4] transition-colors hover:bg-white/[0.04] hover:text-[#F5F0E6] ${
              isNarrow ? "justify-center p-2" : "gap-2 px-2.5 py-2"
            }`}
            title={isNarrow ? "Open Storefront" : undefined}
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            {!isNarrow && <span className="truncate whitespace-nowrap">View Storefront</span>}
          </Link>
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className={`flex w-full cursor-pointer items-center rounded-lg text-[12px] font-medium text-[#7A7A86] transition-colors hover:bg-white/[0.04] hover:text-[#F5F0E6] ${
                isNarrow ? "justify-center p-2" : "justify-between px-2.5 py-2"
              }`}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {!isNarrow && <span className="whitespace-nowrap">Collapse</span>}
              {isNarrow ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="chuskify-admin flex min-h-screen bg-[#09090B] text-[#F5F0E6]">
      {/* Desktop Sticky Left Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-white/[0.08] bg-[#0F0F12] transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? "w-[68px]" : "w-[248px]"
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[75] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[85vw] border-r border-white/[0.08] bg-[#0F0F12]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Global Admin Header */}
        <header className="sticky top-0 z-40 flex h-15 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0F0F12]/95 px-4 backdrop-blur-sm sm:px-6">
          {/* Left: Hamburger + Breadcrumb / Page Title */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] text-[#D5D5DC] hover:bg-white/[0.06] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7A7A86] whitespace-nowrap">
                <span>{breadcrumbParts[0]}</span>
                {breadcrumbParts[1] && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="truncate font-medium text-[#D4AF37]">{breadcrumbParts[1]}</span>
                  </>
                )}
              </div>
              <h1 className="truncate font-sans text-sm font-semibold tracking-tight text-[#F5F0E6] sm:text-base">
                {meta?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          {/* Center: Global Search */}
          {typeof onSearchChange === "function" && (
            <div className="relative hidden w-full max-w-sm md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E78]" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search orders, items, customers..."
                className="min-h-[36px] w-full rounded-lg border border-white/[0.1] bg-[#09090B] py-1.5 pr-3 pl-8.5 text-xs text-[#F5F0E6] placeholder:text-[#6E6E78] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          )}

          {/* Right: Live Sound Toggle + Notifications + Profile Menu */}
          <div className="flex shrink-0 items-center gap-2">
            {unacknowledgedCount > 0 && alarmOn && onSilenceAll && (
              <button
                type="button"
                onClick={onSilenceAll}
                className="min-h-[34px] cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-medium text-rose-300 whitespace-nowrap hover:bg-rose-500/25"
              >
                Mute ({unacknowledgedCount})
              </button>
            )}

            {typeof onToggleAlarm === "function" && (
              <button
                type="button"
                onClick={onToggleAlarm}
                title={alarmOn ? "Order alert bell active" : "Order alert bell muted"}
                aria-label={alarmOn ? "Mute order bell" : "Enable order bell"}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                  alarmOn
                    ? "border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#F0CA65]"
                    : "border-white/[0.1] bg-transparent text-[#7A7A86] hover:text-[#F5F0E6]"
                }`}
              >
                {alarmOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            )}

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] text-[#B8B8C4] transition-colors hover:bg-white/[0.06] hover:text-[#F5F0E6]"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#D4AF37]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-white/[0.1] bg-[#121216] p-3 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <span className="text-xs font-semibold text-[#F5F0E6]">Operational Alerts</span>
                      <span className="font-mono text-[10px] text-[#9A9AA4] tabular-nums">{alerts.length}</span>
                    </div>
                    <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {alerts.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#7A7A86]">All systems quiet. No active alerts.</p>
                      ) : (
                        alerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (al.tab) onSelectTab(al.tab);
                            }}
                            className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-white/[0.05]"
                          >
                            <span className="text-[#E5E0D5]">{al.title}</span>
                            <span
                              className={`shrink-0 font-mono text-[10px] font-medium uppercase ${
                                al.level === "critical"
                                  ? "text-rose-400"
                                  : al.level === "warning"
                                    ? "text-amber-400"
                                    : "text-sky-400"
                              }`}
                            >
                              {al.level}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Admin Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-white/[0.1] bg-[#16161B] px-2.5 py-1.5 text-left transition-colors hover:border-white/[0.2]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#D4AF37]/20 font-mono text-[11px] font-semibold text-[#F0CA65]">
                  {(user?.fullName || "A").charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#F5F0E6] sm:block">
                  {user?.fullName || "Admin"}
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#7A7A86] sm:block" />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-white/[0.1] bg-[#121216] p-2 shadow-2xl">
                    <div className="border-b border-white/[0.08] px-2.5 py-2">
                      <p className="truncate text-xs font-semibold text-[#F5F0E6]">{user?.fullName}</p>
                      <p className="truncate font-mono text-[10px] text-[#9A9AA4]">{user?.email}</p>
                      <p className="mt-0.5 text-[10px] font-medium text-[#D4AF37]">{formatRoleLabel(user?.role)}</p>
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onSelectTab("night-ops");
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#D5D5DC] hover:bg-white/[0.05]"
                      >
                        <User className="h-3.5 w-3.5 text-[#9A9AA4]" />
                        <span>Account &amp; Outlet Settings</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Scrollable Workspace */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

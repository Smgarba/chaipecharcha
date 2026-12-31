import {
  Activity,
  BarChart3,
  Bell,
  ChefHat,
  FileCheck2,
  Handshake,
  Headphones,
  History,
  Images,
  IndianRupee,
  KeyRound,
  Layers,
  LayoutDashboard,
  MapPin,
  Music2,
  Palette,
  QrCode,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Truck,
  Users,
  UtensilsCrossed
} from "lucide-react";

export const ADMIN_SIDEBAR_COLLAPSED_KEY = "chuskify_admin_sidebar_collapsed_v1";
export const ADMIN_TAB_STORAGE_KEY = "cpc_admin_active_tab_v1";

export const ADMIN_NAV_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard, breadcrumb: "Overview / Dashboard" },
      { id: "traffic-sources", label: "Analytics & Traffic", icon: BarChart3, breadcrumb: "Overview / Analytics & Traffic" },
      { id: "live-map", label: "Live Visitors Map", icon: MapPin, breadcrumb: "Overview / Live Visitors Map" }
    ]
  },
  {
    id: "business",
    label: "Business Management",
    items: [
      { id: "live-orders", label: "Orders", icon: ReceiptText, badgeKey: "newCount", breadcrumb: "Business / Orders" },
      { id: "kds", label: "Kitchen Display", icon: ChefHat, breadcrumb: "Business / Kitchen Display" },
      { id: "menu", label: "Products & Menu", icon: UtensilsCrossed, breadcrumb: "Business / Products & Menu" },
      { id: "inventory", label: "Inventory", icon: Layers, badgeKey: "lowStock", breadcrumb: "Business / Inventory" },
      { id: "delivery", label: "Delivery Fleet", icon: Truck, breadcrumb: "Business / Delivery Fleet" },
      { id: "crm-staff", label: "Customers & Wallet", icon: Users, breadcrumb: "Business / Customers & Wallet" }
    ]
  },
  {
    id: "finance",
    label: "Financial Management",
    items: [
      { id: "finance", label: "Payments & Ledger", icon: IndianRupee, breadcrumb: "Finance / Payments & Ledger" }
    ]
  },
  {
    id: "loyalty",
    label: "Loyalty & Campaigns",
    items: [
      { id: "coupons", label: "Coupons & Chai Club", icon: Tag, breadcrumb: "Campaigns / Coupons & Chai Club" },
      { id: "ipp", label: "Influencer Partners", icon: Handshake, breadcrumb: "Campaigns / Influencer Partners" },
      { id: "slider", label: "Hero Slider", icon: Images, breadcrumb: "Campaigns / Hero Slider" },
      { id: "theme", label: "Store Themes", icon: Palette, breadcrumb: "Campaigns / Store Themes" },
      { id: "stories-music", label: "Stories & Audio", icon: Music2, breadcrumb: "Campaigns / Stories & Audio" }
    ]
  },
  {
    id: "communication",
    label: "Communication",
    items: [
      { id: "support", label: "Customer Support", icon: Headphones, badgeKey: "openTickets", breadcrumb: "Communication / Customer Support" },
      { id: "notifications", label: "Notifications", icon: Bell, breadcrumb: "Communication / Notifications" },
      { id: "charcha-mod", label: "Community Activity", icon: Activity, breadcrumb: "Communication / Community Activity" }
    ]
  },
  {
    id: "security",
    label: "Security & Access",
    items: [
      { id: "audit-logs", label: "Audit Logs", icon: History, breadcrumb: "Security / Audit Logs", badgeKey: "criticalEvents" },
      { id: "security-events", label: "Security Events", icon: ShieldAlert, breadcrumb: "Security / Security Events" },
      { id: "roles", label: "Roles & Permissions", icon: KeyRound, breadcrumb: "Security / Roles & Permissions" },
      { id: "login-history", label: "Login History", icon: QrCode, breadcrumb: "Security / Login History" }
    ]
  },
  {
    id: "system",
    label: "System",
    items: [
      { id: "night-ops", label: "General Settings", icon: Settings, breadcrumb: "System / General Settings" },
      { id: "trust-docs", label: "Trust & Compliance", icon: FileCheck2, breadcrumb: "System / Trust & Compliance" },
      { id: "production", label: "System Health", icon: ShieldCheck, breadcrumb: "System / System Health" }
    ]
  }
];

export const ALL_ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);
export const VALID_ADMIN_TABS = new Set(ALL_ADMIN_NAV_ITEMS.map((i) => i.id));

export function getNavItemMeta(tabId) {
  return ALL_ADMIN_NAV_ITEMS.find((i) => i.id === tabId) || ALL_ADMIN_NAV_ITEMS[0];
}

export function formatInr(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(num);
}

export function formatLocalDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
}

export function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

export function formatRoleLabel(role) {
  return String(role || "customer")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

export const SUPER_ADMIN_ROLES = new Set(["super_admin", "admin", "owner"]);
export function canUserViewAudit(role) {
  const r = String(role || "").toLowerCase();
  return SUPER_ADMIN_ROLES.has(r) || r === "manager" || r === "finance_manager";
}

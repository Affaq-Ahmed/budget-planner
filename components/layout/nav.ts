import {
  LayoutDashboard,
  ArrowRightLeft,
  Wallet,
  Grid3x3,
  LineChart,
  History,
  PiggyBank,
  Handshake,
  CreditCard,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  // Mobile bottom tab placement; "more" means tucked under the More sheet.
  tab: "dashboard" | "transactions" | "budgets" | "analytics" | "more";
}

// Order here is the desktop sidebar order (§9.3).
export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    tab: "dashboard",
  },
  {
    label: "Transactions",
    href: "/transactions",
    icon: ArrowRightLeft,
    tab: "transactions",
  },
  { label: "Budgets", href: "/budgets", icon: Wallet, tab: "budgets" },
  { label: "Categories", href: "/categories", icon: Grid3x3, tab: "more" },
  { label: "Analytics", href: "/analytics", icon: LineChart, tab: "analytics" },
  { label: "History", href: "/history", icon: History, tab: "more" },
  { label: "Savings", href: "/savings", icon: PiggyBank, tab: "more" },
  { label: "Debts", href: "/debts", icon: Handshake, tab: "more" },
  { label: "Accounts", href: "/accounts", icon: CreditCard, tab: "more" },
  { label: "Settings", href: "/settings", icon: Settings, tab: "more" },
] as const;

// Mobile bottom tab bar (5 slots: 4 nav items + More).
export const MOBILE_TABS = NAV_ITEMS.filter((n) => n.tab !== "more").slice(
  0,
  4,
);

export const MORE_ITEMS = NAV_ITEMS.filter((n) => n.tab === "more");

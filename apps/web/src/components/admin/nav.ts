import { canSeeAdminPage, type AdminAccess, type AdminPageKey } from "@cleanconnect/shared";

export interface AdminNavItem {
  href: string; label: string; title: string; sub: string; group?: string;
  /** Key in the badge counts passed to the shell. */
  badge?: "approvals" | "requests" | "tickets";
  /** Shows the month picker in the header. */
  period?: boolean;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin/overview", label: "Overview", group: "DASHBOARD", title: "Overview", sub: "Everything at a glance · live data", period: true },
  { href: "/admin/approvals", label: "Provider approvals", group: "PEOPLE", badge: "approvals", title: "Provider approvals", sub: "Check CAC, NIN and BVN before providers go live" },
  { href: "/admin/registrations", label: "Registrations & logins", title: "Registrations & logins", sub: "Sign-ups and account activity" },
  { href: "/admin/applications", label: "Job applications", title: "Job applications", sub: "Car wash partners and staff applicants" },
  { href: "/admin/staff", label: "Staff & locations", title: "Staff & locations", sub: "Employees and service providers by area" },
  { href: "/admin/orders", label: "All orders", group: "OPERATIONS", title: "Orders", sub: "Every order on the platform, newest first" },
  { href: "/admin/requests", label: "User requests", badge: "requests", title: "User requests", sub: "Managed car wash requests waiting for a partner" },
  { href: "/admin/vip", label: "VIP calls", title: "VIP calls", sub: "Upgrades, renewals and promotion set-ups" },
  { href: "/admin/income", label: "Income & profit", group: "MONEY", title: "Income & profit", sub: "Revenue, payouts and how profit is calculated", period: true },
  { href: "/admin/payouts", label: "Payouts & disputes", title: "Payouts & disputes", sub: "Settle withdrawals and decide disputed orders" },
  { href: "/admin/support", label: "Support & help", group: "SUPPORT", badge: "tickets", title: "Support & help", sub: "Open tickets and live chat" },
  { href: "/admin/chat", label: "Chat", title: "Chat", sub: "Live conversations with customers and providers" },
  { href: "/admin/team", label: "Employees", group: "SYSTEM", title: "Employees", sub: "Create logins, choose what each person can see, reset passwords" },
  { href: "/admin/settings", label: "Settings", title: "Settings", sub: "Platform rules and prices in force" },
  { href: "/admin/password", label: "My password", title: "My password", sub: "Change the password you sign in with" },
];

const SEARCH: AdminNavItem = { href: "/admin/search", label: "Search", title: "Search results", sub: "Users, providers and orders matching your search" };

/** Pages everyone in the console has, and pages only the main admin has. */
export function mayOpen(href: string, user: AdminAccess): boolean {
  const key = href.split("/")[2];
  if (key === "password") return true;
  return canSeeAdminPage(user, key === "settings" || key === "team" ? "main" : (key as AdminPageKey));
}

export function navFor(path: string): AdminNavItem {
  if (path.startsWith("/admin/search")) return SEARCH;
  return ADMIN_NAV.find((n) => path === n.href || path.startsWith(`${n.href}/`)) ?? ADMIN_NAV[0];
}

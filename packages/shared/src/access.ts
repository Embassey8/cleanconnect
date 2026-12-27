/** Admin console access. The main admin sees everything; an employee sees only the pages ticked for them. */
export const ADMIN_PAGES = [
  { key: "overview", label: "Overview", hint: "Totals, including money figures" },
  { key: "approvals", label: "Provider approvals", hint: "Approve or reject providers" },
  { key: "registrations", label: "Registrations & logins", hint: "Sign-ups and recent sign-ins" },
  { key: "applications", label: "Job applications", hint: "Partner and staff applicants" },
  { key: "staff", label: "Staff & locations", hint: "Employees and providers by area" },
  { key: "orders", label: "All orders", hint: "View every order" },
  { key: "requests", label: "User requests", hint: "Assign car wash partners" },
  { key: "vip", label: "VIP calls", hint: "Upgrades and renewals" },
  { key: "income", label: "Income & profit", hint: "Revenue and entries" },
  { key: "payouts", label: "Payouts & disputes", hint: "Pay providers, refund customers" },
  { key: "support", label: "Support & help", hint: "Answer tickets" },
  { key: "chat", label: "Chat", hint: "Live conversations" },
  { key: "search", label: "Search", hint: "Search users, providers and orders" },
] as const;

export type AdminPageKey = (typeof ADMIN_PAGES)[number]["key"];

export interface AdminAccess {
  role: string;
  adminRole?: string | null;
  /** null or undefined = not an employee. */
  adminPages?: readonly string[] | null;
}

export const isMainAdmin = (u: AdminAccess): boolean =>
  u.role === "admin" && u.adminPages == null && (u.adminRole == null || u.adminRole === "super_admin");

/** Settings and employee management are "main": no employee can be given them. */
export function canSeeAdminPage(u: AdminAccess, page: AdminPageKey | "main"): boolean {
  if (u.role !== "admin") return false;
  if (page === "main") return isMainAdmin(u);
  return u.adminPages == null || u.adminPages.includes(page);
}

/** Keeps only real page keys, without duplicates. */
export const cleanAdminPages = (keys: readonly string[]): AdminPageKey[] =>
  ADMIN_PAGES.map((p) => p.key).filter((k) => keys.includes(k));

export const MIN_STAFF_PASSWORD = 10;

/** Why a new admin or employee password is not acceptable, or null when it is. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < MIN_STAFF_PASSWORD) return `Use at least ${MIN_STAFF_PASSWORD} characters.`;
  if (pw.length > 72) return "Use 72 characters or fewer.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Include at least one letter and one number.";
  return null;
}

export interface PlatformSettings {
  feePercent: number;
  serviceFee: number;
  mobileBonus: number;
  autoConfirmHours: number;
  vipPrice: number;
  vipPeriodDays: number;
  vipPayoutHours: number;
  standardPayoutHours: number;
  minFunding: number;
  maxFunding: number;
  minWithdrawal: number;
}

export interface CarwashRate { package: string; vehicle: string; customerPrice: number; partnerPayout: number }

const whole = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Returns the first problem with edited settings, or null. Money is whole naira. */
export function settingsProblem(s: PlatformSettings, rates: readonly CarwashRate[]): string | null {
  if (!(s.feePercent >= 0 && s.feePercent <= 50) || !Number.isInteger(Math.round(s.feePercent * 1000) / 100)) return "Service fee must be 0 to 50%, with at most one decimal.";
  const fields: [number, string, number, number][] = [
    [s.serviceFee, "Car wash service fee", 0, 1_000_000], [s.mobileBonus, "Car wash mobile bonus", 0, 1_000_000],
    [s.autoConfirmHours, "Auto-confirm hours", 1, 720], [s.vipPrice, "VIP price", 1, 10_000_000], [s.vipPeriodDays, "VIP billing days", 1, 366],
    [s.vipPayoutHours, "VIP payout hours", 1, 720], [s.standardPayoutHours, "Standard payout hours", 1, 720],
    [s.minFunding, "Minimum top-up", 1, 100_000_000], [s.maxFunding, "Maximum top-up", 1, 100_000_000], [s.minWithdrawal, "Minimum withdrawal", 1, 100_000_000],
  ];
  for (const [v, label, min, max] of fields) if (!whole(v, min, max)) return `${label} must be a whole number from ${min.toLocaleString("en-NG")} to ${max.toLocaleString("en-NG")}.`;
  if (s.minFunding > s.maxFunding) return "Minimum top-up cannot be more than the maximum.";
  for (const r of rates) {
    if (!whole(r.customerPrice, 0, 10_000_000) || !whole(r.partnerPayout, 0, 10_000_000)) return "Car wash prices must be whole naira amounts.";
    if (r.partnerPayout > r.customerPrice) return "A partner payout cannot be more than the customer price.";
  }
  return null;
}

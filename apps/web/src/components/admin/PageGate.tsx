import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { AdminPageKey } from "@cleanconnect/shared";
import { ADMIN_NAV, mayOpen } from "@/components/admin/nav";
import { CleanLoader } from "@/components/shell/CleanLoader";
import { getSessionUser } from "@/lib/auth/session";

async function Check({ page, children }: { page: AdminPageKey | "main"; children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const href = page === "main" ? "/admin/settings" : `/admin/${page}`;
  if (!mayOpen(href, user)) redirect(ADMIN_NAV.find((n) => mayOpen(n.href, user))?.href ?? "/admin/password");
  return <>{children}</>;
}

/** Keeps a page from anyone it isn't ticked for. The database enforces the same rule on actions. */
export function PageGate({ page, children }: { page: AdminPageKey | "main"; children: React.ReactNode }) {
  return <Suspense fallback={<CleanLoader />}><Check page={page}>{children}</Check></Suspense>;
}

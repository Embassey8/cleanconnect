import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { homeFor, type AdminRole, type Role, type SessionUser } from "@cleanconnect/shared";

/** Cached per request, so the layout, page and components share one set of lookups. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims?.sub;
  if (!id) return null;
  const { data: row } = await supabase
    .from("users")
    .select("id, role, name, admin_role, admin_pages")
    .eq("id", id)
    .single();
  if (!row) return null;
  // Staff tokens are also checked with the auth server, so a password reset or removal signs them out at once.
  if (row.role === "admin" && (await supabase.auth.getUser()).error) return null;
  const { data: provider } = await supabase
    .from("providers")
    .select("service")
    .eq("owner_id", id)
    .limit(1)
    .maybeSingle();
  return {
    id: row.id,
    role: row.role as Role,
    name: row.name,
    adminRole: (row.admin_role as AdminRole | null) ?? undefined,
    providerService: provider?.service ?? undefined,
    adminPages: (row.admin_pages as string[] | null) ?? null,
  };
});

/** Server-side authorization. Redirects signed-out users to /login and others to their home. */
export async function requireRole(roles: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect(homeFor(user));
  return user;
}

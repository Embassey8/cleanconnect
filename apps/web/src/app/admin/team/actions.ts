"use server";

import { revalidatePath } from "next/cache";
import { cleanAdminPages, isMainAdmin, passwordProblem } from "@cleanconnect/shared";
import { getSessionUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export interface FormState { error?: string; ok?: string }

/** The service-role client, only for the main admin. */
async function manager() {
  const me = await getSessionUser();
  if (!me || !isMainAdmin(me)) return { error: "Only the main admin can manage employees." } as const;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { error: "Employee management isn't set up on this server (service key missing)." } as const;
  return { db: createAdminClient() } as const;
}

/** Refuses anything that is not an employee, so these actions can't touch customers or the main admin. */
async function employee(id: string) {
  const m = await manager();
  if ("error" in m) return m;
  const { data } = await m.db.from("users").select("id, role, admin_pages").eq("id", id).maybeSingle();
  if (!data || data.role !== "admin" || data.admin_pages == null) return { error: "That employee no longer exists." } as const;
  return m;
}

const pagesFrom = (form: FormData) => cleanAdminPages(form.getAll("page").map(String));

export async function createEmployee(_: FormState, form: FormData): Promise<FormState> {
  const m = await manager();
  if ("error" in m) return { error: m.error };
  const name = String(form.get("name") ?? "").trim(), email = String(form.get("email") ?? "").trim().toLowerCase(), password = String(form.get("password") ?? "");
  if (!name) return { error: "Enter the employee's name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email address." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const { data, error } = await m.db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (error || !data.user) return { error: /registered|exists/i.test(error?.message ?? "") ? "An account with that email already exists. Use a different email." : error?.message ?? "Couldn't create the login." };
  const { error: roleError } = await m.db.from("users").update({ role: "admin", name, admin_pages: pagesFrom(form) }).eq("id", data.user.id);
  if (roleError) {
    await m.db.auth.admin.deleteUser(data.user.id);
    return { error: "Couldn't set up the employee. Nothing was created." };
  }
  revalidatePath("/admin/team");
  return { ok: `${name} can now sign in with ${email}.` };
}

export async function saveAccess(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id"));
  const m = await employee(id);
  if ("error" in m) return { error: m.error };
  const { error } = await m.db.from("users").update({ admin_pages: pagesFrom(form) }).eq("id", id);
  if (error) return { error: "Couldn't save the access." };
  revalidatePath("/admin/team");
  return { ok: "Access saved." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id")), password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const m = await employee(id);
  if ("error" in m) return { error: m.error };
  const { error } = await m.db.auth.admin.updateUserById(id, { password });
  if (error) return { error: error.message };
  const { error: endError } = await m.db.rpc("admin_end_sessions", { p_user: id });
  return { ok: endError ? "Password changed, but they may stay signed in for a while." : "Password changed and they've been signed out." };
}

export async function removeEmployee(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id"));
  const m = await employee(id);
  if ("error" in m) return { error: m.error };
  const { error } = await m.db.from("users").update({ role: "customer", admin_pages: null }).eq("id", id);
  if (error) return { error: "Couldn't remove their access." };
  const { error: banError } = await m.db.auth.admin.updateUserById(id, { ban_duration: "876000h" });
  await m.db.rpc("admin_end_sessions", { p_user: id });
  revalidatePath("/admin/team");
  return banError ? { error: "Admin access removed, but the login itself could not be blocked." } : { ok: "Removed. They can no longer sign in." };
}

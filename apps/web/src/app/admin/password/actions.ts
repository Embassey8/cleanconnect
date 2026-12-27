"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { passwordProblem } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";

export interface FormState { error?: string; ok?: string }

export async function changeMyPassword(_: FormState, form: FormData): Promise<FormState> {
  const current = String(form.get("current") ?? ""), next = String(form.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== String(form.get("again") ?? "")) return { error: "The two new passwords don't match." };
  if (next === current) return { error: "Choose a password you aren't using now." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Sign in again, then retry." };
  // Check the current password on a throwaway client so the signed-in session is untouched.
  const check = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: wrong } = await check.auth.signInWithPassword({ email: user.email, password: current });
  if (wrong) return { error: "Your current password isn't right." };
  await check.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: error.message };
  await supabase.auth.signOut({ scope: "others" });
  return { ok: "Password changed. Other devices have been signed out." };
}

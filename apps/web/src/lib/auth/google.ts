/** Whether Google sign-in is switched on in Supabase, so the button never leads to an error page. */
export async function googleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    return res.ok && (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}

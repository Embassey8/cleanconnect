import { NextResponse, type NextRequest } from "next/server";
import { homeFor } from "@cleanconnect/shared";
import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Landing point after Google sign-in and from the confirmation link in the signup email. For email, the
 *  address is already confirmed at Supabase; if we can't sign the person straight in (link opened in another
 *  browser or app) they are sent to the sign-in page with a confirmation notice. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = safeNext ? null : await getSessionUser();
      return NextResponse.redirect(new URL(safeNext ?? (user ? homeFor(user) : "/account"), origin));
    }
  }
  const login = new URL("/login", origin);
  if (request.nextUrl.searchParams.get("via") === "google") login.searchParams.set("error", "google");
  else login.searchParams.set("confirmed", "1");
  if (safeNext) login.searchParams.set("next", safeNext);
  return NextResponse.redirect(login);
}

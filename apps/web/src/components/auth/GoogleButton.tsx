"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Signs in (or up) with Google; Supabase returns the visitor to /auth/callback. */
export function GoogleButton({ next }: { next?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("via", "google");
    if (next) callback.searchParams.set("next", next);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (error) {
      setError("We couldn't reach Google. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm space-y-4">
      <button type="button" onClick={start} disabled={busy}
        className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-border bg-surface text-[15px] font-bold text-ink hover:border-primary active:scale-[.99] disabled:opacity-60">
        {/* Google's mark keeps its own brand colours. */}
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.4 6.9-17.7z" />
          <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <p role="alert" className="rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
      <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or use your email</p>
    </div>
  );
}

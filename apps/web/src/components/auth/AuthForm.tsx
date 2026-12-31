"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { GoogleButton } from "./GoogleButton";
import { resendConfirmation, type AuthState } from "@/app/login/actions";

const input = "mt-1.5 min-h-[52px] w-full rounded-xl border border-border bg-bg px-4 text-[15px] font-normal transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-4 focus:ring-primary/15";
const primary = "min-h-[52px] w-full rounded-xl bg-primary text-[15px] font-bold text-white shadow-[0_14px_28px_-16px_rgb(11_107_87/.8)] hover:bg-primary-hover active:scale-[.99] disabled:opacity-60";

export function AuthForm({
  mode, action, next, google = false,
}: { mode: "login" | "signup"; action: (s: AuthState, f: FormData) => Promise<AuthState>; next?: string; google?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [resent, resendAction, resending] = useActionState(resendConfirmation, {});
  const login = mode === "login";
  const [show, setShow] = useState(false);
  const confirmEmail = resent.confirmEmail ?? state.confirmEmail;
  if (confirmEmail) {
    return (
      <div className="mx-auto w-full max-w-sm space-y-4" role="status">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary-tint" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0b6b57" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
        </div>
        <h1 className="text-xl font-extrabold">Confirm your email address</h1>
        <p className="text-sm text-text-2">
          We sent a link to <strong className="break-all text-ink">{confirmEmail}</strong>. Open it to activate your account, then come back and sign in.
        </p>
        <p className="text-sm text-muted">Can&apos;t see it? Check your spam or promotions folder.</p>
        {resent.notice && <p className="rounded-input bg-primary-tint px-3 py-2 text-sm text-primary">{resent.notice}</p>}
        {resent.error && <p role="alert" className="rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">{resent.error}</p>}
        <form action={resendAction} className="space-y-3">
          <input type="hidden" name="email" value={confirmEmail} />
          {next && <input type="hidden" name="next" value={next} />}
          <button disabled={resending}
            className="min-h-11 w-full rounded-input border border-border text-sm font-bold text-ink hover:border-primary disabled:opacity-60">
            {resending ? "Sending…" : "Send the email again"}
          </button>
        </form>
        <Link href="/login" className="block text-center text-sm font-semibold text-primary">Go to sign in</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-sm space-y-4">
      <div className="pb-1">
        <h1 className="text-2xl font-extrabold tracking-tight">{login ? "Sign in" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-muted">{login ? "Welcome. Choose how to sign in." : "It takes less than a minute."}</p>
      </div>
      {google && <GoogleButton next={next} />}
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {!login && (
        <label className="block text-sm font-semibold">Full name
          <input name="name" required autoComplete="name" className={input} />
        </label>
      )}
      <label className="block text-sm font-semibold">Email
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <div>
        <label htmlFor="password" className="block text-sm font-semibold">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} required minLength={8}
            autoComplete={login ? "current-password" : "new-password"} className={`${input} pr-16`} />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label="Show password"
            className="absolute bottom-0 right-1 flex min-h-[52px] items-center px-3 text-[13px] font-bold text-primary">
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {!login && <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>}
      </div>
      {state.error && <p role="alert" className="rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className={primary}>
        {pending ? "Please wait…" : login ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        {login ? "New here? " : "Already have an account? "}
        <Link href={login ? "/signup" : "/login"} className="tap font-semibold text-primary">
          {login ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
    </div>
  );
}

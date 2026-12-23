"use client";

import Link from "next/link";

/** Branded fallback for unexpected errors. `reset` retries rendering the segment. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-danger-bg text-danger" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5h.01" /></svg>
      </span>
      <h1 className="text-2xl font-extrabold text-ink">Something went wrong</h1>
      <p className="text-muted">We couldn&apos;t load this page. Your wallet and orders are safe. Try again, or head back home.</p>
      {error.digest && <p className="text-xs text-muted">Reference: {error.digest}</p>}
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-bold text-white">Try again</button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 font-bold text-ink">Go home</Link>
      </div>
    </main>
  );
}

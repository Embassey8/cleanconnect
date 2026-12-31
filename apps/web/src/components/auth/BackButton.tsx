"use client";

import { useRouter } from "next/navigation";

/** Back to wherever the visitor came from, or home if they opened this page directly. */
export function BackButton() {
  const router = useRouter();
  return (
    <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
      className="flex min-h-11 items-center gap-1.5 self-start rounded-full border border-white/20 bg-white/10 pl-3 pr-4 text-sm font-semibold text-white backdrop-blur hover:bg-white/20">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      Back
    </button>
  );
}

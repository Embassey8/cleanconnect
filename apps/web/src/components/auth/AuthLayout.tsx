import type { ReactNode } from "react";
import { BackButton } from "./BackButton";

const POINTS = [
  { t: "Every provider is ID-verified", d: "CAC for shops, NIN and BVN for individuals." },
  { t: "Your money is held safely", d: "Released only when you confirm the job is done." },
  { t: "Track every order live", d: "Message your provider and follow each step." },
];

/** Full-screen sign-in / sign-up: no site header or footer, only a way back. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-surface lg:grid lg:grid-cols-[1fr_1.05fr]">
      <aside className="hero-bg hero-grid on-dark relative flex flex-col gap-6 overflow-hidden px-5 pb-14 pt-[calc(1rem+env(safe-area-inset-top))] text-white lg:justify-between lg:gap-10 lg:p-12">
        <div className="hero-glow -right-20 -top-20 size-[280px] bg-accent/12" aria-hidden="true" />
        <div className="relative flex items-center justify-between gap-3">
          <BackButton />
          <span className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/15" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z" /><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></svg>
            </span>
            CleanConnect
          </span>
        </div>
        <div className="relative flex max-w-md flex-col gap-2 lg:gap-3">
          <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-tight lg:text-[44px]">{title}</h2>
          <p className="text-[15px] leading-relaxed text-primary-tint lg:text-lg">{subtitle}</p>
        </div>
        <ul className="relative flex max-w-md flex-col gap-4 max-lg:hidden">
          {POINTS.map((p) => (
            <li key={p.t} className="flex gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
              </span>
              <span className="flex flex-col"><span className="text-[15px] font-bold">{p.t}</span><span className="text-sm text-primary-tint">{p.d}</span></span>
            </li>
          ))}
        </ul>
      </aside>
      <main id="main" className="relative -mt-7 flex flex-1 flex-col gap-6 rounded-t-[28px] bg-surface px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-7 sm:px-8 lg:mt-0 lg:justify-center lg:rounded-none lg:p-12">
        {children}
        <p className="mt-auto flex items-center justify-center gap-2 text-xs text-muted lg:mt-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>
          Your money is held safely until the job is done.
        </p>
      </main>
    </div>
  );
}

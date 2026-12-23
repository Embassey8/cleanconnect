import type { ReactNode } from "react";

const POINTS = [
  { t: "Every provider is ID-verified", d: "CAC for shops, NIN and BVN for individuals." },
  { t: "Your money is held safely", d: "Released only when you confirm the job is done." },
  { t: "Track every order live", d: "Message your provider and follow each step." },
];

/** Two-column sign-in / sign-up frame: brand panel on large screens, the form everywhere. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1000px] overflow-hidden rounded-[22px] border border-border bg-surface lg:min-h-[560px] lg:grid-cols-[1fr_1.05fr] lg:shadow-[0_24px_60px_-30px_rgb(16_32_27/.35)]">
      <aside className="hero-bg hero-grid on-dark relative hidden flex-col justify-between gap-8 overflow-hidden p-10 text-white lg:flex">
        <div className="hero-glow -right-20 -top-20 size-[260px] bg-accent/12" aria-hidden="true" />
        <div className="relative flex flex-col gap-3">
          <h2 className="text-[32px] font-extrabold leading-tight tracking-tight">{title}</h2>
          <p className="text-base leading-relaxed text-primary-tint">{subtitle}</p>
        </div>
        <ul className="relative flex flex-col gap-4">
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
      <div className="flex flex-col justify-center gap-4 p-5 sm:p-8 lg:p-10">{children}</div>
    </div>
  );
}

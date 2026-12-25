const STEPS = ["Request sent", "Provider accepted", "Pickup or arrival", "In progress", "Done, you confirm"];

/** Decorative "your order, live" card for the home hero (large screens). Illustrative only: no real data. */
export function HeroTracker() {
  return (
    <div aria-hidden="true" className="rise rise-3 hidden w-[300px] shrink-0 flex-col gap-3 rounded-[20px] border border-white/20 bg-white/10 p-5 text-white shadow-[0_30px_60px_-30px_rgb(0,0,0,.6)] backdrop-blur-md lg:flex">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.08em] text-primary-tint">How tracking looks</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-white"><i className="size-2 animate-pulse rounded-full bg-accent" />Live</span>
      </div>
      <ol className="flex flex-col gap-0">
        {STEPS.map((s, i) => (
          <li key={s} className="track-step relative flex items-center gap-3 py-2" style={{ "--i": i } as React.CSSProperties}>
            <span className="track-dot relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-white/40 text-[11px] font-extrabold">
              <svg className="track-check" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
            </span>
            {i < STEPS.length - 1 && <span className="track-line absolute left-3 top-[34px] h-[calc(100%-12px)] w-0.5 -translate-x-1/2 bg-white/20" />}
            <span className="track-label text-sm font-semibold">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

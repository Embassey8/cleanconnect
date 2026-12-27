const DIRT = ["left-[12%] top-[16%] h-[30px] w-[42px]", "left-[58%] top-[10%] size-[26px]", "left-[40%] top-[48%] h-[22px] w-[34px]", "left-[72%] top-[62%] h-[28px] w-[36px]", "left-[8%] top-[68%] h-[18px] w-[22px]"];
const FOAM = ["a left-[14%] top-[20%] size-[30px]", "a left-[62%] top-[24%] size-[24px]", "b left-[36%] top-[30%] size-[20px]", "b left-[16%] top-[58%] size-[28px]", "c left-[54%] top-[58%] size-[34px]", "c left-[76%] top-[70%] size-[22px]"];

/** Loading screen: a sponge soaps a grimy window and a squeegee wipes it clean. CSS only, so it shows before any script runs. */
export function CleanLoader({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`wipe flex w-full flex-1 flex-col items-center justify-center gap-5 px-6 ${compact ? "py-6" : "min-h-[60vh] py-12"}`} role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="relative h-[150px] w-[200px]" aria-hidden="true">
        <div className="wipe-glass">
          <i className="wipe-bar" />
          <div className="wipe-grime">
            {DIRT.map((d) => <i key={d} className={`wipe-dirt ${d}`} />)}
            {FOAM.map((f) => <i key={f} className={`wipe-foam ${f}`} />)}
          </div>
          <i className="wipe-sponge" />
          <i className="wipe-glint" />
          <div className="wipe-tool"><i /></div>
        </div>
        {["left-[18px] top-[20px]", "right-[22px] top-[44px]", "left-[78px] bottom-[20px]"].map((pos, n) => (
          <svg key={pos} className={`wipe-spark ${pos}`} style={{ animationDelay: `${n * 0.12}s` }} width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1c1 6.5 4.5 10 11 11-6.5 1-10 4.5-11 11-1-6.5-4.5-10-11-11 6.5-1 10-4.5 11-11z" />
          </svg>
        ))}
        {[0, 1, 2, 3].map((n) => <i key={n} className="wipe-bubble" />)}
      </div>
      <div className="relative h-5 w-full text-center text-sm font-semibold text-text-2" aria-hidden="true">
        {["Soaping up…", "Wiping down…", "All shiny!"].map((t) => <span key={t} className="wipe-word">{t}</span>)}
      </div>
    </div>
  );
}

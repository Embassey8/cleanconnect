/** Loading screen: a squeegee wipes a grimy window clean. CSS only, so it shows before any script runs. */
export function CleanLoader() {
  return (
    <div className="wipe flex min-h-[60vh] w-full flex-1 flex-col items-center justify-center gap-5 px-6 py-12" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="relative h-[150px] w-[200px]" aria-hidden="true">
        <div className="wipe-glass">
          <i className="wipe-bar" />
          <div className="wipe-dirt"><i /><i /><i /><i /><i /></div>
          <div className="wipe-tool"><i /></div>
        </div>
        {["left-[18px] top-[20px]", "right-[22px] top-[44px]", "left-[78px] bottom-[20px]"].map((pos, n) => (
          <svg key={pos} className={`wipe-spark ${pos}`} style={{ animationDelay: `${n * 0.14}s` }} width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1c1 6.5 4.5 10 11 11-6.5 1-10 4.5-11 11-1-6.5-4.5-10-11-11 6.5-1 10-4.5 11-11z" />
          </svg>
        ))}
        {[0, 1, 2, 3].map((n) => <i key={n} className="wipe-bubble" />)}
      </div>
      <div className="relative h-5 w-full text-center text-sm font-semibold text-text-2" aria-hidden="true">
        {["Soaping up…", "Wiping down…", "Making it shine…"].map((t, n) => (
          <span key={t} className="wipe-word" style={{ animationDelay: `${n * 2.4}s` }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

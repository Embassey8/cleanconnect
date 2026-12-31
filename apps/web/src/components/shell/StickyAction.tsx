/** Phone only: keeps the total and the main button in reach, just above the tab bar. */
export function StickyAction({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <>
      <div className="h-20 w-full md:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-[calc(63px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-2.5 shadow-[0_-10px_24px_-18px_rgb(16_32_27/.45)] md:hidden">
        <span className="flex min-w-0 flex-col"><span className="text-xs text-muted">{label}</span><span className="num text-xl font-extrabold leading-tight">{value}</span></span>
        {children}
      </div>
    </>
  );
}

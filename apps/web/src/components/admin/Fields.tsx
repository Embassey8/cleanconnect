"use client";

export const inputCls = "min-h-11 w-full min-w-0 rounded-input border border-border bg-surface px-3 text-base text-ink";
export const primaryBtn = "min-h-11 rounded-input bg-primary px-5 text-sm font-bold text-white disabled:opacity-60";
export const quietBtn = "min-h-11 rounded-input border border-border bg-surface px-4 text-sm font-semibold disabled:opacity-60";

export function Field({ label, note, ...input }: { label: string; note?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      <input {...input} className={inputCls} />
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </label>
  );
}

export function Result({ state }: { state: { error?: string; ok?: string } }) {
  return (
    <p role="status" className={state.error ? "rounded-input bg-danger-bg p-3 text-sm font-semibold text-danger" : state.ok ? "rounded-input bg-primary-tint p-3 text-sm font-semibold text-primary" : "sr-only"}>
      {state.error ?? state.ok}
    </p>
  );
}

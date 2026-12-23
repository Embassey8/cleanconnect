"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { DISPUTE_DETAILS_MAX, DISPUTE_REASONS, type DisputeReasonId } from "@cleanconnect/shared";
import { reportProblem } from "@/app/account/orders/actions";

/** "Report a problem" for customers: asks what went wrong, then raises the dispute with the reason attached. */
export function ReportProblem({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DisputeReasonId | "">("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string>();
  const [warning, setWarning] = useState<string>();
  const [pending, start] = useTransition();
  const id = useId();

  if (warning) {
    return (
      <p role="status" className="max-w-md rounded-input bg-warning-bg px-3 py-2 text-sm text-warning">
        {warning} <Link href="/support" className="tap font-bold underline">Message support</Link>
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="min-h-11 rounded-input border border-border bg-surface px-4 text-sm font-bold text-danger">Report a problem</button>
    );
  }
  const submit = () => start(async () => {
    setError(undefined);
    const r = await reportProblem(orderId, reason, details);
    if (r.error) setError(r.error); else if (r.warning) setWarning(r.warning);
  });
  return (
    <section aria-labelledby={`${id}-h`} className="w-full max-w-xl rounded-card border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h2 id={`${id}-h`} className="font-extrabold">What went wrong?</h2>
      <p className="mt-1 text-sm text-text-2">Your payment stays held in escrow while CleanConnect support looks into it. Nobody is paid until it&apos;s decided.</p>
      <fieldset className="mt-3 flex flex-col gap-2">
        <legend className="sr-only">Reason</legend>
        {DISPUTE_REASONS.map((r) => (
          <label key={r.id} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-input border px-3 text-sm ${reason === r.id ? "border-primary bg-primary-tint font-semibold" : "border-border"}`}>
            <input type="radio" name={`${id}-reason`} checked={reason === r.id} onChange={() => setReason(r.id)} />
            {r.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor={`${id}-d`} className="mt-3 block text-sm font-semibold">Tell us what happened</label>
      <textarea id={`${id}-d`} value={details} onChange={(e) => setDetails(e.target.value)} rows={4} maxLength={DISPUTE_DETAILS_MAX}
        className="mt-1.5 w-full rounded-input border border-border bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25" />
      {error && <p role="alert" className="mt-2 rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={submit} className="min-h-11 rounded-input bg-primary px-5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">
          {pending ? "Sending…" : "Send report"}
        </button>
        <button type="button" disabled={pending} onClick={() => setOpen(false)} className="min-h-11 rounded-input border border-border bg-surface px-4 text-sm font-bold">Never mind</button>
      </div>
      <p className="mt-2 text-xs text-muted">This can&apos;t be undone once sent.</p>
    </section>
  );
}

"use client";

import { useState, useTransition } from "react";
import { reviewProvider } from "@/app/admin/approvals/actions";

export function ReviewButtons({ providerId, missing = [] }: { providerId: string; missing?: string[] }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  const run = (approve: boolean) =>
    start(async () => {
      const r = await reviewProvider(providerId, approve, reason);
      if (r.error) setError(r.error);
    });

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button disabled={pending || missing.length > 0} onClick={() => run(true)} aria-describedby={missing.length > 0 ? `why-${providerId}` : undefined}
          className="min-h-11 rounded-input bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">Approve</button>
        <button disabled={pending} onClick={() => { setRejecting((v) => !v); }}
          className="min-h-11 rounded-input border border-border bg-surface px-4 text-sm font-bold text-danger">Reject</button>
      </div>
      {missing.length > 0 && (
        <p id={`why-${providerId}`} className="rounded-input bg-warning-bg px-3 py-2 text-sm font-semibold text-warning">
          Can&apos;t approve until {missing.join(" and ")} {missing.length === 1 ? "is" : "are"} verified.
        </p>
      )}
      {rejecting && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (shown to the provider)"
            className="min-h-11 w-full flex-1 rounded-input border border-border px-3 text-sm" />
          <button disabled={pending || !reason.trim()} onClick={() => run(false)}
            className="min-h-11 rounded-input bg-danger px-4 text-sm font-bold text-white disabled:opacity-60">Confirm</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

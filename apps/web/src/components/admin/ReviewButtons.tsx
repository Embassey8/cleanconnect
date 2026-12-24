"use client";

import { useState, useTransition } from "react";
import { reviewProvider } from "@/app/admin/approvals/actions";

export function ReviewButtons({ providerId, unverified = 0 }: { providerId: string; unverified?: number }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [confirming, setConfirming] = useState(false);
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
        <button disabled={pending} onClick={() => (unverified > 0 && !confirming ? (setConfirming(true), setRejecting(false)) : run(true))}
          className="min-h-11 rounded-input bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">{confirming ? "Yes, approve" : "Approve"}</button>
        <button disabled={pending} onClick={() => { setRejecting((v) => !v); setConfirming(false); }}
          className="min-h-11 rounded-input border border-border bg-surface px-4 text-sm font-bold text-danger">Reject</button>
      </div>
      {confirming && (
        <p role="alert" className="rounded-input bg-warning-bg px-3 py-2 text-sm font-semibold text-warning">
          {unverified} identity check{unverified === 1 ? " isn't" : "s aren't"} verified yet. Customers will see this provider as soon as you approve. Approve anyway?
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

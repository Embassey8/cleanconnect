"use client";

import { useState, useTransition } from "react";
import { markPayout, resolveDispute, runJobs } from "@/app/wallet/actions";

const base = "min-h-11 rounded-input px-4 text-sm font-bold disabled:opacity-60";

export function PayoutButtons({ payoutId }: { payoutId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (s: "paid" | "failed") => start(async () => setError((await markPayout(payoutId, s)).error));
  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button disabled={pending} onClick={() => run("paid")} className={`${base} bg-primary text-white hover:bg-primary-hover`}>Mark paid</button>
        <button disabled={pending} onClick={() => run("failed")} className={`${base} border border-border bg-surface text-danger`}>Failed</button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function DisputeButtons({ orderId, total, commission = 0 }: { orderId: string; total: number; commission?: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [choice, setChoice] = useState<"release" | "refund" | null>(null);
  const confirm = (o: "release" | "refund") => start(async () => {
    const r = await resolveDispute(orderId, o);
    setError(r.error);
    if (!r.error) setChoice(null);
  });
  const fmt = (n: number) => `₦${n.toLocaleString("en-NG")}`;
  if (choice) {
    const release = choice === "release";
    return (
      <div className="space-y-2 rounded-input border border-border bg-bg p-3" role="group" aria-label="Confirm decision">
        <p className="text-sm font-semibold">
          {release
            ? `Pay the provider? They receive ${commission > 0 ? fmt(total - commission) : `${fmt(total)} minus commission`} and the order is marked completed.`
            : `Refund ${fmt(total)} to the customer? The order is marked cancelled.`} This can&apos;t be undone.
        </p>
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          <button disabled={pending} onClick={() => confirm(choice)} className={`${base} ${release ? "bg-primary text-white hover:bg-primary-hover" : "bg-danger text-white"}`}>
            {pending ? "Working…" : release ? "Yes, pay provider" : "Yes, refund customer"}
          </button>
          <button disabled={pending} onClick={() => setChoice(null)} className={`${base} border border-border bg-surface`}>Back</button>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button onClick={() => setChoice("release")} className={`${base} bg-primary text-white hover:bg-primary-hover`}>Pay provider</button>
        <button onClick={() => setChoice("refund")} className={`${base} border border-border bg-surface text-danger`}>Refund customer</button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function RunJobsButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <div className="space-y-1">
      <button disabled={pending} onClick={() => start(async () => { const r = await runJobs(); setMsg(r.error ?? r.summary); })}
        className={`${base} border border-border bg-surface max-sm:w-full`}>
        {pending ? "Running…" : "Run scheduled jobs now"}
      </button>
      {msg && <p role="status" className="text-sm text-text-2">{msg}</p>}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { formatNaira, shortfall } from "@cleanconnect/shared";
import { payOrder } from "@/app/wallet/actions";

const LOCK = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

export function PayCard({ orderId, total, available }: { orderId: string; total: number; available: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const short = shortfall(total, available);
  const cover = Math.min(100, Math.round((available / Math.max(total, 1)) * 100));
  return (
    <section aria-labelledby="pay-h" className="num overflow-hidden rounded-card border border-primary bg-surface shadow-[0_12px_32px_-24px_rgb(11_107_87/.6)]">
      <div className="flex flex-wrap items-end justify-between gap-3 bg-primary-tint p-4 sm:p-5">
        <div>
          <h2 id="pay-h" className="font-extrabold">Pay to confirm your booking</h2>
          <p className="mt-0.5 text-sm text-text-2">The provider can accept once you&apos;ve paid.</p>
        </div>
        <p className="text-[28px] font-extrabold leading-none text-primary">{formatNaira(total)}</p>
      </div>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-text-2">Wallet balance</span>
            <strong>{formatNaira(available)}</strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-bg-admin" role="img" aria-label={`Your wallet covers ${cover}% of this order`}>
            <div className={`bar-fill h-full rounded-full ${short > 0 ? "bg-accent" : "bg-primary"}`} style={{ width: `${cover}%` }} />
          </div>
          <p className={`text-xs ${short > 0 ? "font-semibold text-warning" : "text-muted"}`}>
            {short > 0 ? `${formatNaira(short)} short. Add it to your wallet to pay.` : `${formatNaira(available - total)} left in your wallet after paying.`}
          </p>
        </div>
        {short > 0 ? (
          <Link href="/account/wallet#fund" className="tap flex min-h-12 items-center justify-center rounded-input bg-primary px-5 font-bold text-white hover:bg-primary-hover">
            Add {formatNaira(short)} to your wallet
          </Link>
        ) : (
          <button disabled={pending} onClick={() => start(async () => setError((await payOrder(orderId)).error))}
            className="min-h-12 rounded-input bg-primary px-5 font-bold text-white hover:bg-primary-hover disabled:opacity-60">
            {pending ? <span className="flex items-center justify-center gap-2"><i className="spinner" />Paying…</span> : `Pay ${formatNaira(total)} from wallet`}
          </button>
        )}
        {error && <p role="alert" className="rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <span className="mt-px text-primary">{LOCK}</span>
          <span>Your money is held safely until the job is done. You get a full refund if the provider declines.</span>
        </p>
      </div>
    </section>
  );
}

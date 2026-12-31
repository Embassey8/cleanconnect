"use client";

import { useActionState, useState } from "react";
import { Field, Result, inputCls, primaryBtn } from "@/components/admin/Fields";
import { saveSettings, type FormState } from "./actions";

const card = "flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]";
const PKG: Record<string, string> = { exterior: "Exterior", full: "Full", interior: "Interior", detailing: "Detailing" };
const VEH: Record<string, string> = { saloon: "Saloon", suv: "SUV", bus: "Bus", truck: "Truck", van: "Van", pickup: "Pickup" };

export interface Rate { package: string; vehicle: string; customer_price: number; partner_payout: number }

export function SettingsForm({ values, rates }: { values: Record<string, string>; rates: Rate[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  // Controlled, so typed values survive the form reset React performs after an action (including a rejected one).
  const [v, setV] = useState<Record<string, string>>(() => ({
    ...values,
    ...Object.fromEntries(rates.flatMap((r) => [[`price:${r.package}/${r.vehicle}`, String(r.customer_price)], [`payout:${r.package}/${r.vehicle}`, String(r.partner_payout)]])),
  }));
  const bind = (name: string) => ({ name, value: v[name] ?? "", required: true, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [name]: e.target.value }) });
  const num = (name: string, label: string, note?: string) => <Field label={label} note={note} type="number" inputMode="numeric" min={0} {...bind(name)} />;

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <section className={card} aria-labelledby="fees-h">
          <h2 id="fees-h" className="text-lg font-bold">Fees and escrow</h2>
          <Field label="Service fee on laundry and cleaning (%)" type="number" inputMode="decimal" step="0.1" min={0} max={50} note="Saved on each order when it is placed. Older orders keep their fee." {...bind("feePercent")} />
          {num("serviceFee", "Car wash service fee (₦)", "Added to car wash orders")}
          {num("mobileBonus", "Car wash mobile bonus (₦)", "Extra when the partner comes to the customer")}
          {num("autoConfirmHours", "Auto-confirm after (hours)", "If the customer stays silent after delivery, payment is released")}
        </section>
        <section className={card} aria-labelledby="vip-h">
          <h2 id="vip-h" className="text-lg font-bold">VIP plan and payouts</h2>
          {num("vipPrice", "VIP price (₦)")}
          {num("vipPeriodDays", "VIP billing period (days)")}
          {num("vipPayoutHours", "VIP payout time (hours)", "How fast VIP withdrawals are settled")}
          {num("standardPayoutHours", "Standard payout time (hours)")}
        </section>
        <section className={card} aria-labelledby="wal-h">
          <h2 id="wal-h" className="text-lg font-bold">Wallet limits</h2>
          {num("minFunding", "Minimum top-up (₦)")}
          {num("maxFunding", "Maximum top-up (₦)")}
          {num("minWithdrawal", "Minimum withdrawal (₦)")}
        </section>
        <section className={card} aria-labelledby="cw-h">
          <h2 id="cw-h" className="text-lg font-bold">Car wash rates</h2>
          {rates.length === 0 ? <p className="rounded-xl bg-bg p-4 text-sm text-muted">No rates set yet.</p> : rates.map((r) => {
            const key = `${r.package}/${r.vehicle}`, title = `${PKG[r.package] ?? r.package} · ${VEH[r.vehicle] ?? r.vehicle}`;
            return (
              <fieldset key={key} className="border-b border-bg-admin pb-3 last:border-0">
                <legend className="mb-1 text-sm font-semibold">{title}</legend>
                <input type="hidden" name="rate" value={key} />
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">Customer price (₦)<input type="number" inputMode="numeric" min={0} aria-label={`${title} customer price`} className={inputCls} {...bind(`price:${key}`)} /></label>
                  <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">Partner payout (₦)<input type="number" inputMode="numeric" min={0} aria-label={`${title} partner payout`} className={inputCls} {...bind(`payout:${key}`)} /></label>
                </div>
              </fieldset>
            );
          })}
        </section>
      </div>
      <Result state={state} />
      <button className={`${primaryBtn} self-start max-md:sticky max-md:bottom-[calc(72px+env(safe-area-inset-bottom))] max-md:w-full max-md:shadow-lg`} disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

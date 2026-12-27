import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CleanLoader } from "@/components/shell/CleanLoader";
import { SettingsForm } from "./SettingsForm";

async function Settings() {
  const supabase = await createClient();
  const [{ data: m }, { data: cs }, { data: rates }] = await Promise.all([
    supabase.from("money_settings").select("*").maybeSingle(),
    supabase.from("carwash_settings").select("service_fee, mobile_bonus").maybeSingle(),
    supabase.from("carwash_rates").select("package, vehicle, customer_price, partner_payout").order("package").order("vehicle"),
  ]);
  if (!m || !cs) return <p className="rounded-2xl bg-danger-bg p-4 text-sm text-danger">Couldn&apos;t load the settings. Reload the page.</p>;
  const live = m.payments_mode === "live";
  const values = Object.fromEntries(Object.entries({
    feePercent: Math.round(Number(m.commission_rate) * 1000) / 10, serviceFee: cs.service_fee, mobileBonus: cs.mobile_bonus, autoConfirmHours: m.auto_confirm_hours,
    vipPrice: m.vip_price, vipPeriodDays: m.vip_period_days, vipPayoutHours: m.vip_payout_eta_hours, standardPayoutHours: m.standard_payout_eta_hours,
    minFunding: m.min_funding, maxFunding: m.max_funding, minWithdrawal: m.min_withdrawal,
  }).map(([k, v]) => [k, String(v)]));

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Payments mode" className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5 ${live ? "border-primary bg-primary-tint" : "border-warning bg-warning-bg"}`}>
        <div>
          <p className={`font-extrabold ${live ? "text-primary" : "text-warning"}`}>{live ? "Payments are live" : "Payments are in test mode"}</p>
          <p className="text-sm text-text-2">{live ? "Wallet top-ups move real money." : "Wallet top-ups are simulated. No real money moves until live payments are switched on."}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${live ? "bg-primary text-white" : "bg-warning text-white"}`}>{live ? "LIVE" : "TEST"}</span>
      </section>

      <SettingsForm values={values} rates={rates ?? []} />
    </div>
  );
}

export default function AdminSettings() {
  return <Suspense fallback={<CleanLoader />}><Settings /></Suspense>;
}

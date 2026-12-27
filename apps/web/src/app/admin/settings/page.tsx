import { Suspense } from "react";
import { formatNaira } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import { CleanLoader } from "@/components/shell/CleanLoader";

const card = "flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]";
const PKG: Record<string, string> = { exterior: "Exterior", full: "Full", interior: "Interior", detailing: "Detailing" };
const VEH: Record<string, string> = { saloon: "Saloon", suv: "SUV", bus: "Bus", truck: "Truck" };

function Rule({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-x-4 border-b border-bg-admin py-3 last:border-0">
      <dt className="min-w-0 flex-1"><span className="font-semibold">{label}</span>{note && <span className="block text-[13px] text-muted">{note}</span>}</dt>
      <dd className="num shrink-0 whitespace-nowrap font-extrabold">{value}</dd>
    </div>
  );
}

async function Settings() {
  const supabase = await createClient();
  const me = await getSessionUser();
  const [{ data: m }, { data: cs }, { data: rates }, { data: last }] = await Promise.all([
    supabase.from("money_settings").select("*").maybeSingle(),
    supabase.from("carwash_settings").select("service_fee, mobile_bonus").maybeSingle(),
    supabase.from("carwash_rates").select("package, vehicle, customer_price, partner_payout").order("package").order("vehicle"),
    supabase.from("orders").select("commission_rate").neq("service", "carwash").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const live = m?.payments_mode === "live";
  const pct = last?.commission_rate != null ? `${Math.round(Number(last.commission_rate) * 1000) / 10}%` : "15%";
  const naira = (n: number | null | undefined) => (n == null ? "—" : formatNaira(n));
  const hrs = (h: number | null | undefined) => (h == null ? "—" : h % 24 === 0 ? `${h / 24} day${h === 24 ? "" : "s"}` : `${h} hours`);
  const grid = new Map((rates ?? []).map((r) => [`${r.package}/${r.vehicle}`, r]));
  const pkgs = [...new Set((rates ?? []).map((r) => r.package))]; const vehs = [...new Set((rates ?? []).map((r) => r.vehicle))];

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Payments mode" className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5 ${live ? "border-primary bg-primary-tint" : "border-warning bg-warning-bg"}`}>
        <div>
          <p className={`font-extrabold ${live ? "text-primary" : "text-warning"}`}>{live ? "Payments are live" : "Payments are in test mode"}</p>
          <p className="text-sm text-text-2">{live ? "Wallet top-ups move real money." : "Wallet top-ups are simulated. No real money moves until live payments are switched on."}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${live ? "bg-primary text-white" : "bg-warning text-white"}`}>{live ? "LIVE" : "TEST"}</span>
      </section>

      <p className="rounded-xl bg-bg p-4 text-sm text-text-2">These are the values the app uses today. Many are placeholders until the open decisions in the build brief are settled, and they can&apos;t be changed from this page yet.{me?.role !== "admin" && " You are viewing as a non-admin."}</p>

      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <section className={card} aria-labelledby="fees-h">
          <h2 id="fees-h" className="text-lg font-bold">Fees and escrow</h2>
          <dl>
            <Rule label="Service fee on laundry and cleaning" value={pct} note="Taken from the order when it completes. Saved on each order when it is placed." />
            <Rule label="Car wash service fee" value={naira(cs?.service_fee)} note="Added to car wash orders" />
            <Rule label="Car wash mobile bonus" value={naira(cs?.mobile_bonus)} note="Extra when the partner comes to the customer" />
            <Rule label="Auto-confirm after" value={hrs(m?.auto_confirm_hours)} note="If the customer stays silent after delivery, payment is released" />
          </dl>
        </section>

        <section className={card} aria-labelledby="vip-h">
          <h2 id="vip-h" className="text-lg font-bold">VIP plan</h2>
          <dl>
            <Rule label="Price" value={naira(m?.vip_price)} />
            <Rule label="Billing period" value={m?.vip_period_days ? `${m.vip_period_days} days` : "—"} />
            <Rule label="VIP payout time" value={hrs(m?.vip_payout_eta_hours)} note="How fast VIP withdrawals are settled" />
            <Rule label="Standard payout time" value={hrs(m?.standard_payout_eta_hours)} />
          </dl>
        </section>

        <section className={card} aria-labelledby="wal-h">
          <h2 id="wal-h" className="text-lg font-bold">Wallet limits</h2>
          <dl>
            <Rule label="Minimum top-up" value={naira(m?.min_funding)} />
            <Rule label="Maximum top-up" value={naira(m?.max_funding)} />
            <Rule label="Minimum withdrawal" value={naira(m?.min_withdrawal)} />
          </dl>
        </section>

        <section className={card} aria-labelledby="cw-h">
          <h2 id="cw-h" className="text-lg font-bold">Car wash rates</h2>
          {pkgs.length === 0 ? <p className="rounded-xl bg-bg p-4 text-sm text-muted">No rates set yet.</p> : (
            <>
              <div className="-mx-2 overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead><tr className="text-left text-xs text-muted"><th className="px-2 py-2 font-semibold">Package</th>{vehs.map((v) => <th key={v} className="px-2 py-2 text-right font-semibold capitalize">{VEH[v] ?? v}</th>)}</tr></thead>
                  <tbody className="divide-y divide-bg-admin">
                    {pkgs.map((pk) => (
                      <tr key={pk}><td className="px-2 py-2.5 font-semibold">{PKG[pk] ?? pk}</td>
                        {vehs.map((v) => { const r = grid.get(`${pk}/${v}`); return <td key={v} className="num px-2 py-2.5 text-right">{r ? <>{formatNaira(r.customer_price)}<span className="block text-[11px] text-muted">partner {formatNaira(r.partner_payout)}</span></> : "—"}</td>; })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted">Customer price, with the partner&apos;s fixed payout underneath. The difference is CleanConnect&apos;s margin.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  return <Suspense fallback={<CleanLoader />}><Settings /></Suspense>;
}

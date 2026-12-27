import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { formatNaira } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/time";
import { CleanLoader } from "@/components/shell/CleanLoader";

const SVC: Record<string, string> = { cleaning: "House cleaning", laundry: "Laundry", carwash: "Car wash" };
const clock = () => Date.now();
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const card = "flex min-w-0 flex-col gap-3 sm:rounded-2xl sm:border sm:border-vip-border sm:bg-surface sm:p-[22px]";

interface Sub { id: string; status: string; price: number; started_at: string; current_period_end: string; auto_renew: boolean;
  providers: { display_name: string; slug: string; service: string; areas: string[] | null } | { display_name: string; slug: string; service: string; areas: string[] | null }[] | null }

async function Vip() {
  await connection(); // renewal countdowns read the clock
  const supabase = await createClient();
  const { data } = await supabase.from("vip_subscriptions")
    .select("id, status, price, started_at, current_period_end, auto_renew, providers(display_name, slug, service, areas)").order("current_period_end");
  const all = (data ?? []) as unknown as Sub[];
  const active = all.filter((s) => s.status === "active");
  const lapsed = all.filter((s) => s.status !== "active").reverse().slice(0, 10);
  const now = clock();
  const days = (iso: string) => Math.ceil((new Date(iso).getTime() - now) / 86_400_000);
  const mrr = active.filter((s) => s.auto_renew).reduce((a, s) => a + s.price, 0);
  const soon = active.filter((s) => days(s.current_period_end) <= 7);
  const leaving = active.filter((s) => !s.auto_renew);
  const tile = "flex flex-col gap-1 rounded-[14px] border border-border bg-surface p-3.5 sm:p-[18px]";

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="VIP summary" className="stagger grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="flex flex-col gap-1 rounded-[14px] border border-vip-border bg-vip-bg p-3.5 sm:p-[18px]"><span className="text-[13px] text-vip">Active VIP providers</span><span className="num text-[26px] font-extrabold text-vip">{active.length}</span><span className="text-xs text-text-2">{lapsed.length} lapsed</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Monthly recurring</span><span className="num text-[26px] font-extrabold">{formatNaira(mrr)}</span><span className="text-xs text-muted">From plans set to renew</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Renewing within 7 days</span><span className="num text-[26px] font-extrabold">{soon.length}</span><span className="text-xs text-muted">{formatNaira(soon.filter((s) => s.auto_renew).reduce((a, s) => a + s.price, 0))} expected</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Won&apos;t renew</span><span className={`num text-[26px] font-extrabold ${leaving.length ? "text-danger" : ""}`}>{leaving.length}</span><span className="text-xs text-muted">Worth a call before they lapse</span></div>
      </section>

      <section className={card} aria-labelledby="act-h">
        <h2 id="act-h" className="text-lg font-bold">Active VIP providers <span className="text-sm font-medium text-muted">· {active.length}</span></h2>
        {active.length === 0 ? <p className="rounded-xl bg-bg p-5 text-sm text-muted">No VIP subscriptions yet. Upgrade enquiries and email campaigns aren&apos;t tracked yet.</p> : (
          <ul className="stagger grid gap-3 lg:grid-cols-2">
            {active.map((s) => {
              const p = one(s.providers); const d = days(s.current_period_end);
              const total = Math.max(1, Math.round((new Date(s.current_period_end).getTime() - new Date(s.started_at).getTime()) / 86_400_000));
              const used = Math.min(100, Math.max(0, ((total - d) / total) * 100));
              return (
                <li key={s.id} className={`flex flex-col gap-3 rounded-2xl border bg-surface p-4 ${!s.auto_renew ? "border-danger/50" : d <= 7 ? "border-warning/60" : "border-border"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/p/${p?.slug}`} className="flex min-h-11 items-center gap-2 text-lg font-extrabold hover:text-primary">{p?.display_name}<span className="rounded-md bg-vip-bg px-2 py-0.5 text-[11px] font-extrabold text-vip">VIP</span></Link>
                      <p className="text-sm text-text-2">{SVC[p?.service ?? ""] ?? p?.service}{p?.areas?.length ? ` · ${p.areas.join(", ")}` : ""}</p>
                    </div>
                    <span className="num text-right text-sm font-bold">{formatNaira(s.price)}<span className="font-normal text-muted">/month</span></span>
                  </div>
                  <div>
                    <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-bg-admin"><span className="bar-fill block h-full rounded-full bg-vip" style={{ width: `${used}%` }} /></div>
                    <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-xs text-muted"><span className="max-sm:hidden">Since {formatWhen(s.started_at)}</span><span>{d <= 0 ? "Renewal due now" : `${s.auto_renew ? "Renews" : "Ends"} in ${d} day${d === 1 ? "" : "s"} · ${formatWhen(s.current_period_end)}`}</span></p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                    <span className={`rounded-full px-2.5 py-1 ${s.auto_renew ? "bg-primary-tint text-primary" : "bg-danger-bg text-danger"}`}>{s.auto_renew ? "Auto-renews" : "Won't renew"}</span>
                    {d <= 7 && d > 0 && <span className="rounded-full bg-warning-bg px-2.5 py-1 text-warning">{s.auto_renew ? "Renewal due" : "Ends soon"}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {lapsed.length > 0 && (
        <section className={`${card} sm:!border-border`} aria-labelledby="lap-h">
          <h2 id="lap-h" className="text-lg font-bold">Lapsed</h2>
          <ul className="divide-y divide-bg-admin text-sm">
            {lapsed.map((s) => { const p = one(s.providers); return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="font-semibold">{p?.display_name}</span> <span className="text-muted">· {SVC[p?.service ?? ""] ?? p?.service}</span></span><span className="text-xs text-muted">Ended {formatWhen(s.current_period_end)} · was {formatNaira(s.price)}/month</span></li>
            ); })}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function AdminVip() {
  return <Suspense fallback={<CleanLoader />}><Vip /></Suspense>;
}

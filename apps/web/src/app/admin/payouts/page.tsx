import { Suspense } from "react";
import Link from "next/link";
import { formatNaira } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen, timeAgo } from "@/lib/time";
import { connection } from "next/server";
import { DisputeButtons, PayoutButtons, RunJobsButton } from "@/components/admin/MoneyButtons";
import { CleanLoader } from "@/components/shell/CleanLoader";

const clock = () => Date.now();
const ROLE: Record<string, string> = { provider: "Provider", partner: "Car wash partner", customer: "Customer" };

async function Payouts() {
  await connection(); // overdue checks read the clock
  const supabase = await createClient();
  const [{ data }, { data: done }] = await Promise.all([
    supabase.from("payouts").select("id, amount, bank_name, account_name, account_last4, eta_hours, created_at, users(name, role)").eq("status", "pending").order("created_at"),
    supabase.from("payouts").select("id, amount, bank_name, account_last4, status, settled_at, created_at, users(name)").neq("status", "pending").order("created_at", { ascending: false }).limit(5),
  ]);
  const rows = data ?? [];
  const now = clock();
  const total = rows.reduce((a, p) => a + p.amount, 0);
  return (
    <>
      <p className="text-sm text-text-2">{rows.length === 0 ? "Nothing waiting." : `${rows.length} waiting · ${formatNaira(total)} to send`}</p>
      {rows.length === 0 ? <p className="rounded-xl bg-bg p-5 text-sm text-muted">No withdrawals waiting. New requests appear here, oldest first.</p> : (
        <ul className="stagger flex flex-col gap-3">
          {rows.map((p) => {
            const u = (Array.isArray(p.users) ? p.users[0] : p.users) as { name: string; role: string } | null;
            const dueAt = new Date(p.created_at).getTime() + p.eta_hours * 3600_000;
            const late = dueAt < now;
            const left = Math.max(0, Math.round((dueAt - now) / 3600_000));
            return (
              <li key={p.id} className={`flex flex-col gap-3 rounded-2xl border bg-surface p-4 ${late ? "border-danger" : "border-border"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="num text-2xl font-extrabold">{formatNaira(p.amount)}</p>
                    <p className="text-sm text-text-2">{u?.name || "User"}{u?.role && <span className="ml-2 rounded-full bg-bg px-2 py-0.5 text-xs font-bold">{ROLE[u.role] ?? u.role}</span>}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${late ? "bg-danger-bg text-danger" : left <= 6 ? "bg-warning-bg text-warning" : "bg-bg-admin text-text-2"}`}>{late ? "Overdue" : `Due in ${left}h`}</span>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-input bg-bg p-3 text-sm">
                  <dt className="text-muted">Send to</dt><dd className="font-semibold">{p.account_name}</dd>
                  <dt className="text-muted">Bank</dt><dd className="font-semibold">{p.bank_name} ····{p.account_last4}</dd>
                  <dt className="text-muted">Requested</dt><dd>{formatWhen(p.created_at)} ({timeAgo(p.created_at)})</dd>
                </dl>
                <PayoutButtons payoutId={p.id} />
              </li>
            );
          })}
        </ul>
      )}
      {(done ?? []).length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-bold text-text-2">Recently settled</h3>
          <ul className="divide-y divide-bg-admin text-sm">
            {(done ?? []).map((p) => {
              const u = (Array.isArray(p.users) ? p.users[0] : p.users) as { name: string } | null;
              return <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span><span className="font-semibold">{u?.name}</span> <span className="text-muted">· {p.bank_name} ····{p.account_last4} · {formatWhen(p.settled_at ?? p.created_at)}</span></span>
                <span className="flex items-center gap-2"><strong className="num">{formatNaira(p.amount)}</strong><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.status === "paid" ? "bg-primary-tint text-primary" : "bg-danger-bg text-danger"}`}>{p.status === "paid" ? "Paid" : "Failed"}</span></span></li>;
            })}
          </ul>
        </div>
      )}
    </>
  );
}

async function Disputes() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, service, total, commission_amount, scheduled_at, created_at, providers(display_name), users!orders_customer_id_fkey(name)")
    .eq("status", "disputed").eq("escrow_status", "held").order("created_at");
  const rows = data ?? [];
  if (rows.length === 0) return <p className="rounded-xl bg-bg p-5 text-sm text-muted">No open disputes. Customer reports appear here with the money held in escrow.</p>;
  const { data: tickets } = await supabase.from("support_tickets").select("id, order_id, subject, created_at")
    .in("order_id", rows.map((o) => o.id)).eq("category", "dispute").order("created_at", { ascending: false });
  const ticketOf = new Map<string, { id: string; subject: string }>();
  for (const t of tickets ?? []) if (t.order_id && !ticketOf.has(t.order_id)) ticketOf.set(t.order_id, t);
  const { data: msgs } = ticketOf.size
    ? await supabase.from("ticket_messages").select("ticket_id, body, created_at").in("ticket_id", [...ticketOf.values()].map((t) => t.id)).eq("internal", false).order("created_at")
    : { data: [] };
  const firstMsg = new Map<string, string>();
  for (const m of msgs ?? []) if (!firstMsg.has(m.ticket_id)) firstMsg.set(m.ticket_id, m.body);
  return (
    <ul className="stagger flex flex-col gap-3">
      {rows.map((o) => {
        const p = (Array.isArray(o.providers) ? o.providers[0] : o.providers) as { display_name: string } | null;
        const c = (Array.isArray(o.users) ? o.users[0] : o.users) as { name: string } | null;
        const t = ticketOf.get(o.id);
        const note = t ? firstMsg.get(t.id) : undefined;
        return (
          <li key={o.id} className="flex flex-col gap-3 rounded-2xl border border-danger/40 bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-extrabold capitalize"><span className="num text-xl">{formatNaira(o.total)}</span> <span className="text-sm font-semibold text-text-2">held · {o.service}</span></p>
                <p className="text-sm text-text-2">{c?.name || "Customer"} vs {p?.display_name ?? "Car wash partner"} · reported {formatWhen(o.created_at)}</p>
              </div>
              <span className="flex items-center gap-3 text-sm font-semibold">
                <Link href={`/admin/orders/${o.id}`} className="flex min-h-11 items-center text-primary">View order</Link>
                {t && <Link href={`/admin/support/${t.id}`} className="flex min-h-11 items-center text-primary">Open ticket</Link>}
              </span>
            </div>
            {t ? (
              <blockquote className="rounded-input bg-bg px-3 py-2 text-sm">
                <p className="font-bold">{t.subject}</p>
                {note && <p className="mt-1 whitespace-pre-line text-text-2">{note.replace(/^Reason: .*\n\n/, "").slice(0, 400)}</p>}
              </blockquote>
            ) : <p className="rounded-input bg-bg px-3 py-2 text-sm text-muted">No reason was sent with this dispute. Ask the customer for details.</p>}
            <DisputeButtons orderId={o.id} total={o.total} commission={o.commission_amount ?? 0} />
          </li>
        );
      })}
    </ul>
  );
}

async function Platform() {
  const supabase = await createClient();
  const { data: w } = await supabase.from("wallets").select("id").eq("kind", "platform").maybeSingle();
  const [{ data: b }, { data: pend }, { data: held }] = await Promise.all([
    w ? supabase.from("wallet_balances").select("available").eq("wallet_id", w.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("payouts").select("amount").eq("status", "pending"),
    supabase.from("orders").select("total").eq("status", "disputed").eq("escrow_status", "held"),
  ]);
  const tile = "flex flex-col gap-1 rounded-[14px] border border-border bg-surface p-3.5 sm:p-[18px]";
  const owed = (pend ?? []).reduce((a, p) => a + p.amount, 0);
  const frozen = (held ?? []).reduce((a, o) => a + o.total, 0);
  return (
    <section aria-label="Money summary" className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5">
      <div className={tile}><span className="text-[13px] text-muted">To send to providers</span><span className="num text-2xl font-extrabold">{formatNaira(owed)}</span><span className="text-xs text-muted">{(pend ?? []).length} withdrawal{(pend ?? []).length === 1 ? "" : "s"} waiting</span></div>
      <div className={tile}><span className="text-[13px] text-muted">Frozen in disputes</span><span className="num text-2xl font-extrabold">{formatNaira(frozen)}</span><span className="text-xs text-muted">{(held ?? []).length} order{(held ?? []).length === 1 ? "" : "s"} to decide</span></div>
      <div className="col-span-2 flex flex-col gap-1 rounded-[14px] bg-primary p-3.5 text-white sm:col-span-1 sm:p-[18px]"><span className="text-[13px] text-[#cdebe1]">Platform balance</span><span className="num text-2xl font-extrabold">{formatNaira(b?.available ?? 0)}</span><span className="text-xs text-[#cdebe1]">Commission and VIP fees</span></div>
    </section>
  );
}

const card = "flex min-w-0 flex-col gap-3 sm:rounded-2xl sm:border sm:border-border sm:bg-surface sm:p-[22px]";

export default function PayoutsPage() {
  return (
    <div className="flex flex-col gap-5">
      <Suspense fallback={null}><Platform /></Suspense>
      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <section className={card} aria-labelledby="wd-h">
          <h2 id="wd-h" className="text-lg font-bold">Withdrawals to settle</h2>
          <Suspense fallback={<CleanLoader compact />}><Payouts /></Suspense>
        </section>
        <section className={card} aria-labelledby="dp-h">
          <h2 id="dp-h" className="text-lg font-bold">Disputed orders</h2>
          <Suspense fallback={<CleanLoader compact />}><Disputes /></Suspense>
        </section>
      </div>
      <section className={card} aria-labelledby="jobs-h">
        <h2 id="jobs-h" className="text-lg font-bold">Scheduled jobs</h2>
        <p className="text-sm text-text-2">Expires unanswered requests (refunding them), auto-confirms silent customers and renews VIP plans. Until a scheduler is connected, run them here.</p>
        <RunJobsButton />
      </section>
    </div>
  );
}

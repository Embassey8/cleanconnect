import { Suspense } from "react";
import Link from "next/link";
import { formatNaira } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/time";
import { DisputeButtons, PayoutButtons, RunJobsButton } from "@/components/admin/MoneyButtons";

async function Payouts() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payouts")
    .select("id, amount, bank_name, account_name, account_last4, eta_hours, created_at, users(name)")
    .eq("status", "pending").order("created_at");
  const rows = data ?? [];
  if (rows.length === 0) return <p className="rounded-card bg-surface p-6 text-muted">No withdrawals waiting.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((p) => {
        const u = (Array.isArray(p.users) ? p.users[0] : p.users) as { name: string } | null;
        return (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4">
            <div>
              <p className="font-extrabold">{formatNaira(p.amount)} <span className="font-normal text-muted">for {u?.name || "user"}</span></p>
              <p className="text-sm text-text-2">{p.account_name} · {p.bank_name} ····{p.account_last4}</p>
              <p className="text-xs text-muted">Requested {formatWhen(p.created_at)} · due within {p.eta_hours}h</p>
            </div>
            <PayoutButtons payoutId={p.id} />
          </li>
        );
      })}
    </ul>
  );
}

async function Disputes() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, service, total, commission_amount, scheduled_at, created_at, providers(display_name), users!orders_customer_id_fkey(name)")
    .eq("status", "disputed").eq("escrow_status", "held").order("created_at");
  const rows = data ?? [];
  if (rows.length === 0) return <p className="rounded-card bg-surface p-6 text-muted">No open disputes.</p>;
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
    <ul className="space-y-3">
      {rows.map((o) => {
        const p = (Array.isArray(o.providers) ? o.providers[0] : o.providers) as { display_name: string } | null;
        const c = (Array.isArray(o.users) ? o.users[0] : o.users) as { name: string } | null;
        const t = ticketOf.get(o.id);
        const note = t ? firstMsg.get(t.id) : undefined;
        return (
          <li key={o.id} className="flex flex-col gap-3 rounded-card border border-warning/40 bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-extrabold capitalize">{o.service} · {formatNaira(o.total)}</p>
                <p className="text-sm text-text-2">{c?.name || "Customer"} vs {p?.display_name ?? "Car wash partner"} · reported {formatWhen(o.created_at)}</p>
              </div>
              <span className="flex items-center gap-3 text-sm font-semibold">
                <Link href={`/account/orders/${o.id}`} className="tap text-primary">View order</Link>
                {t && <Link href={`/admin/support/${t.id}`} className="tap text-primary">Open ticket</Link>}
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
  const { data: b } = w ? await supabase.from("wallet_balances").select("available").eq("wallet_id", w.id).maybeSingle() : { data: null };
  return <p className="text-sm text-text-2">Platform balance (commission and VIP fees): <strong>{formatNaira(b?.available ?? 0)}</strong></p>;
}

export default function PayoutsPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <Suspense fallback={null}><Platform /></Suspense>
      <section>
        <h2 className="mb-2 font-extrabold">Withdrawals to settle</h2>
        <Suspense fallback={<p className="text-muted">Loading…</p>}><Payouts /></Suspense>
      </section>
      <section>
        <h2 className="mb-2 font-extrabold">Disputed orders</h2>
        <Suspense fallback={<p className="text-muted">Loading…</p>}><Disputes /></Suspense>
      </section>
      <section>
        <h2 className="mb-2 font-extrabold">Scheduled jobs</h2>
        <p className="mb-2 text-sm text-text-2">Expires unanswered requests (refunding them), auto-confirms silent customers and renews VIP plans. Until a scheduler is connected, run them here.</p>
        <RunJobsButton />
      </section>
    </div>
  );
}

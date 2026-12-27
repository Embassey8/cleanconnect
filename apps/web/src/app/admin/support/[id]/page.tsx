import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira, orderRef, type OrderService, type OrderStatus } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import { formatWhen, timeAgo } from "@/lib/time";
import { ReplyForm } from "@/components/ops/Forms";
import { TicketControls } from "@/components/ops/Buttons";
import { PRIO_PILL, ROLE_LABEL, STATUS_PILL } from "@/components/admin/TicketList";
import { ESCROW_PILL, statusPill } from "@/components/admin/orderUi";
import { CleanLoader } from "@/components/shell/CleanLoader";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const card = "rounded-2xl border border-border bg-surface p-5";

async function Inner({ params }: { params: PageProps<"/admin/support/[id]">["params"] }) {
  const { id } = await params;
  const me = (await getSessionUser())!;
  const supabase = await createClient();
  const { data: t } = await supabase.from("support_tickets")
    .select("id, subject, status, priority, category, created_at, updated_at, created_by, order_id, assignee:users!support_tickets_assignee_id_fkey(name), creator:users!support_tickets_created_by_fkey(name, email, phone, role)")
    .eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: msgs }, { data: order }] = await Promise.all([
    supabase.from("ticket_messages").select("id, sender_id, body, internal, created_at").eq("ticket_id", id).order("id"),
    t.order_id ? supabase.from("orders").select("id, service, status, total, escrow_status").eq("id", t.order_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const { data: others } = await supabase.from("support_tickets").select("id, subject, status, created_at")
    .eq("created_by", t.created_by).neq("id", id).order("created_at", { ascending: false }).limit(5);
  const senderIds = [...new Set((msgs ?? []).map((m) => m.sender_id))];
  const { data: senders } = senderIds.length ? await supabase.from("users").select("id, name, role").in("id", senderIds) : { data: [] };
  const who = new Map((senders ?? []).map((u) => [u.id, u]));
  const by = one(t.creator) as { name: string | null; email: string | null; phone: string | null; role: string } | null;
  const asg = one(t.assignee) as { name: string | null } | null;
  const st = STATUS_PILL[t.status] ?? STATUS_PILL.open;
  const os = order ? statusPill(order.status as OrderStatus) : null;
  const es = order ? ESCROW_PILL[order.escrow_status] ?? ESCROW_PILL.unpaid : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link href="/admin/support" className="tap -ml-1 inline-flex min-h-11 w-fit items-center gap-1 rounded-lg px-1 text-sm font-semibold text-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          All tickets
        </Link>
        <h2 className="text-2xl font-extrabold">{t.subject}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${st.cls}`}>{st.text}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${PRIO_PILL[t.priority]}`}>{t.priority} priority</span>
          <span className="text-sm text-muted"><span className="capitalize">{t.category}</span> · opened {timeAgo(t.created_at)}</span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <ul className="flex flex-col gap-3" aria-label="Conversation">
            {(msgs ?? []).map((m) => {
              const theirs = m.sender_id === t.created_by;
              const u = who.get(m.sender_id);
              const name = u?.name || (theirs ? by?.name : null) || (theirs ? "Customer" : "Support");
              return (
                <li key={m.id} className={`flex flex-col gap-1 ${theirs ? "items-start" : "items-end"}`}>
                  <span className="flex flex-wrap items-center gap-x-2 px-1 text-xs text-muted">
                    <span className="font-bold text-text-2">{name}</span>{ROLE_LABEL[u?.role ?? ""] ?? ""}<span>· {formatWhen(m.created_at)}</span>
                  </span>
                  <div className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-normal sm:max-w-[80%] ${m.internal ? "border border-warning bg-warning-bg" : theirs ? "rounded-bl-md border border-border bg-surface" : "rounded-br-md bg-primary-tint"}`}>
                    {m.internal && <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-warning">Internal note · only staff can see this</span>}
                    {m.body}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className={card}>
            <h3 className="mb-2 font-extrabold">Reply</h3>
            <ReplyForm ticketId={id} staff />
          </div>
        </div>

        <aside style={{ "--stick-top": "1.5rem" } as React.CSSProperties} className="stick flex min-w-0 flex-col gap-5 max-lg:contents">
          <section className={`${card} max-lg:order-first`} aria-labelledby="ctl-h">
            <h3 id="ctl-h" className="mb-3 font-extrabold">Manage</h3>
            <TicketControls id={id} status={t.status} priority={t.priority} me={me.id} />
            <p className={`mt-3 text-sm ${asg?.name ? "text-text-2" : "font-semibold text-warning"}`}>{asg?.name ? `Assigned to ${asg.name}` : "Nobody is handling this yet."}</p>
          </section>

          <section className={card} aria-labelledby="who-h">
            <h3 id="who-h" className="mb-2 font-extrabold">From</h3>
            <p className="font-semibold">{by?.name || "Unnamed user"}</p>
            <p className="text-sm text-muted">{ROLE_LABEL[by?.role ?? ""] ?? "User"}</p>
            {by?.email && <p className="mt-2 break-all text-sm text-text-2">{by.email}</p>}
            {by?.phone && <p className="text-sm text-text-2">{by.phone}</p>}
          </section>

          {(others ?? []).length > 0 && (
            <section className={card} aria-labelledby="oth-h">
              <h3 id="oth-h" className="mb-2 font-extrabold">Other tickets from {by?.name?.split(" ")[0] || "this person"}</h3>
              <ul className="flex flex-col text-sm">
                {(others ?? []).map((o) => { const os2 = STATUS_PILL[o.status] ?? STATUS_PILL.open; return (
                  <li key={o.id} className="border-b border-bg-admin last:border-0"><Link href={`/admin/support/${o.id}`} className="tap flex flex-col gap-1 py-2.5 hover:text-primary">
                    <span className="font-semibold">{o.subject}</span><span className="flex items-center gap-2 text-xs"><span className={`rounded-full px-2 py-0.5 font-bold ${os2.cls}`}>{os2.text}</span><span className="text-muted">{timeAgo(o.created_at)}</span></span>
                  </Link></li>
                ); })}
              </ul>
            </section>
          )}

          {order && os && es && (
            <section className={card} aria-labelledby="ord-h">
              <h3 id="ord-h" className="mb-2 font-extrabold">Linked order</h3>
              <Link href={`/admin/orders/${order.id}`} className="tap font-bold text-primary">#{orderRef(order.service as OrderService, order.id)}</Link>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${os.cls}`}>{os.text}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${es.cls}`}>{es.text}</span>
                <span className="num ml-auto font-extrabold">{formatNaira(order.total)}</span>
              </div>
              {order.status === "disputed" && order.escrow_status === "held" && <Link href={`/admin/orders/${order.id}`} className="tap mt-3 flex min-h-11 items-center justify-center rounded-input bg-primary text-sm font-bold text-white">Decide the dispute</Link>}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function AdminTicket(props: PageProps<"/admin/support/[id]">) {
  return <Suspense fallback={<CleanLoader />}><Inner params={props.params} /></Suspense>;
}

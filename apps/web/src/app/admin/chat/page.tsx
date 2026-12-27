import { Suspense } from "react";
import Link from "next/link";
import { orderRef, type OrderService } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen, timeAgo } from "@/lib/time";
import { ReplyForm } from "@/components/ops/Forms";
import { ResolveButton } from "@/components/ops/Buttons";
import { ScrollToEnd } from "@/components/admin/ScrollToEnd";
import { PRIO_PILL, ROLE_LABEL, STATUS_PILL } from "@/components/admin/TicketList";
import { CleanLoader } from "@/components/shell/CleanLoader";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

interface T {
  id: string; subject: string; status: string; priority: string; category: string; created_by: string; updated_at: string;
  creator: { name: string | null; role: string } | { name: string | null; role: string }[] | null;
  orders: { id: string; service: OrderService } | { id: string; service: OrderService }[] | null;
}
interface M { id: number; ticket_id: string; sender_id: string; body: string; internal: boolean; created_at: string }

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";

async function Inbox({ searchParams }: { searchParams: PageProps<"/admin/chat">["searchParams"] }) {
  const sp = await searchParams;
  const picked = typeof sp.t === "string" ? sp.t : undefined;
  const onlyReply = sp.f === "reply";
  const resolvedView = sp.s === "resolved";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 60) : "";
  const supabase = await createClient();
  const COLS = "id, subject, status, priority, category, created_by, updated_at, creator:users!support_tickets_created_by_fkey(name, role), orders(id, service)";
  const { data } = await supabase.from("support_tickets")
    .select(COLS)
    [resolvedView ? "eq" : "neq"]("status", "resolved").order("updated_at", { ascending: false }).limit(60);
  const tickets = (data ?? []) as unknown as T[];
  // The open conversation can fall outside the current filter (just resolved or reopened). Keep it on screen.
  const { data: off } = picked && !tickets.some((t) => t.id === picked) ? await supabase.from("support_tickets").select(COLS).eq("id", picked) : { data: [] };
  const all = [...tickets, ...((off ?? []) as unknown as T[])];
  const ids = all.map((t) => t.id);
  const { data: msgs } = ids.length ? await supabase.from("ticket_messages").select("id, ticket_id, sender_id, body, internal, created_at").in("ticket_id", ids).order("created_at").order("id") : { data: [] };
  const byTicket = new Map<string, M[]>();
  for (const m of (msgs ?? []) as M[]) { const a = byTicket.get(m.ticket_id) ?? []; a.push(m); byTicket.set(m.ticket_id, a); }
  const last = (t: T) => (byTicket.get(t.id) ?? []).filter((m) => !m.internal).at(-1);
  // "Needs a reply" = the customer spoke last, so the ball is with staff.
  const needsReply = (t: T) => { const m = last(t); return !!m && m.sender_id === t.created_by; };
  const waiting = tickets.filter(needsReply).length;
  const matches = (t: T) => !q || [t.subject, one(t.creator)?.name ?? "", last(t)?.body ?? ""].some((x) => x.toLowerCase().includes(q));
  const list = tickets.filter((t) => (!onlyReply || needsReply(t)) && matches(t));
  const current = all.find((t) => t.id === picked) ?? (picked ? undefined : list[0]);
  const thread = current ? byTicket.get(current.id) ?? [] : [];
  const href = (id?: string, reply = onlyReply, res = resolvedView) => { const parts = [id && `t=${id}`, reply && "f=reply", res && "s=resolved", q && `q=${encodeURIComponent(q)}`].filter(Boolean); return `/admin/chat${parts.length ? `?${parts.join("&")}` : ""}`; };
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;
  const showConversation = !!picked && !!current;

  if (all.length === 0 && !resolvedView) return <p className="rounded-2xl border border-border bg-surface p-8 text-center text-muted">No open conversations. New support messages from customers and providers appear here.</p>;

  const cur = current ? one(current.creator) : null;
  const curOrder = current ? one(current.orders) : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-surface lg:h-[calc(100dvh-15rem)] lg:min-h-[520px] lg:grid-cols-[360px_minmax(0,1fr)]">
      <section aria-label="Conversations" className={`${showConversation ? "hidden lg:flex" : "flex"} min-h-0 flex-col border-border lg:border-r`}>
        <div className="flex flex-col gap-2 border-b border-border p-3">
          <form action="/admin/chat" role="search" className="flex gap-2">
            {onlyReply && <input type="hidden" name="f" value="reply" />}{resolvedView && <input type="hidden" name="s" value="resolved" />}
            <input name="q" defaultValue={q} type="search" placeholder="Search name, subject or message" aria-label="Search conversations" className="min-h-11 min-w-0 flex-1 rounded-input border border-border bg-surface px-3 text-sm" />
          </form>
          <div className="chip-row">
            <Link href={href(undefined, false, false)} className={chip(!onlyReply && !resolvedView)}>Open</Link>
            <Link href={href(undefined, true, false)} className={chip(onlyReply)}>Needs reply · {waiting}</Link>
            <Link href={href(undefined, false, true)} className={chip(resolvedView)}>Resolved</Link>
          </div>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {list.length === 0 && <li className="p-5 text-sm text-muted">{q ? `Nothing matches “${q}”.` : resolvedView ? "No resolved conversations yet." : "Everyone has been answered."}</li>}
          {list.map((t) => {
            const by = one(t.creator); const name = by?.name || "User"; const m = last(t); const on = current?.id === t.id; const nr = needsReply(t);
            return (
              <li key={t.id}>
                <Link href={href(t.id)} aria-current={on ? "true" : undefined} className={`tap flex gap-3 border-b border-bg-admin px-4 py-3.5 ${on ? "bg-primary-tint" : "hover:bg-bg"}`}>
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-admin text-sm font-extrabold text-text-2">{initials(name)}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline justify-between gap-2"><span className={`truncate ${nr ? "font-extrabold" : "font-semibold"}`}>{name}</span><span className="shrink-0 text-xs text-muted">{timeAgo(m?.created_at ?? t.updated_at)}</span></span>
                    <span className="truncate text-[13px] font-semibold text-text-2">{t.subject}</span>
                    <span className="flex items-center gap-2">
                      <span className={`min-w-0 flex-1 truncate text-[13px] ${nr ? "text-ink" : "text-muted"}`}>{m ? `${m.sender_id === t.created_by ? "" : "You: "}${m.body.replace(/\s+/g, " ")}` : "No messages yet"}</span>
                      {nr && <span className="shrink-0 rounded-full bg-warning px-2 py-0.5 text-[11px] font-bold text-white">Reply</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Conversation" className={`${showConversation ? "flex" : "hidden lg:flex"} min-h-0 min-w-0 scroll-mt-[4.5rem] flex-col max-lg:h-[calc(100dvh-14rem)]`}>
        {!current ? <p className="m-auto p-8 text-sm text-muted">Select a conversation.</p> : (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-3">
              <Link href={href(undefined)} className="tap -ml-2 flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary lg:hidden">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>Inbox
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-extrabold">{cur?.name || "User"} <span className="text-sm font-normal text-muted">· {ROLE_LABEL[cur?.role ?? ""] ?? "User"}</span></span>
                <span className="truncate text-[13px] text-text-2">{current.subject}</span>
              </div>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0 text-xs font-bold">
                <span className={`rounded-full px-2.5 py-1 ${(STATUS_PILL[current.status] ?? STATUS_PILL.open).cls}`}>{(STATUS_PILL[current.status] ?? STATUS_PILL.open).text}</span>
                <span className={`rounded-full px-2.5 py-1 capitalize ${PRIO_PILL[current.priority]}`}>{current.priority}</span>
                {curOrder && <Link href={`/admin/orders/${curOrder.id}`} className="tap rounded-full bg-bg px-2.5 py-1 hover:text-primary">#{orderRef(curOrder.service, curOrder.id)}</Link>}
                <ResolveButton id={current.id} resolved={current.status === "resolved"} />
                <Link href={`/admin/support/${current.id}`} className="tap flex min-h-11 items-center text-primary"><span className="sm:hidden">Manage →</span><span className="max-sm:hidden">Manage ticket →</span></Link>
              </span>
            </div>
            <ScrollToEnd bringIntoView label="Messages" className="flex min-h-[220px] flex-1 flex-col gap-3 overflow-y-auto bg-[#fafbfa] p-4">
              {thread.length === 0 && <p className="m-auto text-sm text-muted">No messages yet.</p>}
              {thread.map((m, i) => {
                const theirs = m.sender_id === current.created_by;
                const showTime = i === 0 || new Date(m.created_at).getTime() - new Date(thread[i - 1].created_at).getTime() > 3_600_000;
                return (
                  <div key={m.id} className="flex flex-col gap-1">
                    {showTime && <span className="self-center text-[11px] text-muted">{formatWhen(m.created_at)}</span>}
                    <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-normal sm:max-w-[75%] ${m.internal ? "self-end rounded-br-md border border-warning bg-warning-bg" : theirs ? "self-start rounded-bl-md border border-border bg-surface" : "self-end rounded-br-md bg-primary-tint"}`}>
                      {m.internal && <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-warning">Internal note</span>}{m.body}
                    </div>
                  </div>
                );
              })}
            </ScrollToEnd>
            <div className="border-t border-border p-3"><ReplyForm ticketId={current.id} staff /></div>
          </>
        )}
      </section>
    </div>
  );
}

export default function AdminChat(props: PageProps<"/admin/chat">) {
  return <Suspense fallback={<CleanLoader />}><Inbox searchParams={props.searchParams} /></Suspense>;
}

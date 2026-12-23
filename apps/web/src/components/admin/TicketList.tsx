import Link from "next/link";
import { TICKET_PRIORITY_ORDER, orderRef, type OrderService } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { timeAgo } from "@/lib/time";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
export const ROLE_LABEL: Record<string, string> = { customer: "Customer", provider: "Provider", partner: "Car wash partner", admin: "Admin" };
export const PRIO_PILL: Record<string, string> = { high: "bg-danger-bg text-danger", normal: "bg-bg-admin text-text-2", low: "bg-bg-admin text-muted" };
export const STATUS_PILL: Record<string, { text: string; cls: string }> = {
  open: { text: "Open", cls: "bg-warning-bg text-warning" },
  pending: { text: "Waiting on customer", cls: "bg-carwash-bg text-carwash" },
  resolved: { text: "Resolved", cls: "bg-primary-tint text-primary" },
};

interface Row {
  id: string; subject: string; status: string; priority: string; category: string; updated_at: string; created_at: string; assignee_id: string | null;
  orders: { id: string; service: OrderService } | { id: string; service: OrderService }[] | null;
  creator: { name: string | null; role: string } | { name: string | null; role: string }[] | null;
  assignee: { name: string | null } | { name: string | null }[] | null;
}

const TABS = [{ id: "open", label: "Open" }, { id: "pending", label: "Waiting on customer" }, { id: "resolved", label: "Resolved" }] as const;

const clock = () => Date.now();

export async function TicketList({ status, mine, me, q: qRaw }: { status: string | undefined; mine: boolean; me: string; q?: string }) {
  await connection(); // ticket ages read the clock
  const q = (qRaw ?? "").trim().toLowerCase().slice(0, 60);
  const tab = TABS.find((t) => t.id === status)?.id ?? "open";
  const supabase = await createClient();
  const { data } = await supabase.from("support_tickets")
    .select("id, subject, status, priority, category, updated_at, created_at, assignee_id, orders(id, service), creator:users!support_tickets_created_by_fkey(name, role), assignee:users!support_tickets_assignee_id_fkey(name)")
    .order("updated_at", { ascending: false }).limit(300);
  const all = (data ?? []) as unknown as Row[];
  const hay = (t: Row) => [t.subject, t.category, one(t.creator)?.name ?? "", one(t.orders) ? orderRef(one(t.orders)!.service, one(t.orders)!.id) : ""].join(" ").toLowerCase();
  const scoped = all.filter((t) => (!mine || t.assignee_id === me) && (!q || hay(t).includes(q)));
  const count = (s: string) => scoped.filter((t) => t.status === s).length;
  const rows = scoped.filter((t) => t.status === tab)
    .sort((a, b) => tab === "resolved" ? 0 : (TICKET_PRIORITY_ORDER[a.priority as keyof typeof TICKET_PRIORITY_ORDER] ?? 9) - (TICKET_PRIORITY_ORDER[b.priority as keyof typeof TICKET_PRIORITY_ORDER] ?? 9));
  const href = (t: string, m: boolean) => { const parts = [t !== "open" && `st=${t}`, m && "mine=1", q && `q=${encodeURIComponent(q)}`].filter(Boolean); return `/admin/support${parts.length ? `?${parts.join("&")}` : ""}`; };
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;
  const urgent = scoped.filter((t) => t.status === "open" && t.priority === "high").length;
  const openOnes = scoped.filter((t) => t.status === "open");
  const unassigned = openOnes.filter((t) => !t.assignee_id).length;
  const oldest = openOnes.reduce<Row | null>((a, t) => (!a || t.created_at < a.created_at ? t : a), null);
  const oldestDays = oldest ? Math.floor((clock() - new Date(oldest.created_at).getTime()) / 86_400_000) : 0;
  const tile = "flex flex-col rounded-xl bg-bg px-3.5 py-2.5";

  return (
    <section id="support" aria-labelledby="sup-h" className="flex min-w-0 flex-[3_1_460px] flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="sup-h" className="text-lg font-bold">Support &amp; help tickets</h2>
        {urgent > 0 && <span className="rounded-full bg-danger-bg px-3 py-1 text-xs font-bold text-danger">{urgent} high priority</span>}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <div className={tile}><span className="num text-xl font-extrabold">{openOnes.length}</span><span className="text-xs text-muted">Open now</span></div>
        <div className={tile}><span className={`num text-xl font-extrabold ${unassigned ? "text-warning" : ""}`}>{unassigned}</span><span className="text-xs text-muted">Unassigned</span></div>
        <div className={tile}><span className={`num text-xl font-extrabold ${oldestDays >= 3 ? "text-danger" : ""}`}>{oldest ? (oldestDays === 0 ? "Today" : `${oldestDays}d`) : "—"}</span><span className="text-xs text-muted">Oldest open</span></div>
      </div>
      <form action="/admin/support" role="search" className="flex gap-2">
        {tab !== "open" && <input type="hidden" name="st" value={tab} />}{mine && <input type="hidden" name="mine" value="1" />}
        <input name="q" defaultValue={q} type="search" placeholder="Search subject, name, category or order" aria-label="Search tickets" className="min-h-11 min-w-0 flex-1 rounded-input border border-border bg-surface px-3 text-sm" />
        <button className="min-h-11 rounded-input bg-primary px-4 text-sm font-bold text-white">Search</button>
      </form>
      <div className="flex flex-col gap-2">
        <div role="tablist" aria-label="Ticket status" className="chip-row">
          {TABS.map((t) => <Link key={t.id} role="tab" aria-selected={tab === t.id} href={href(t.id, mine)} className={chip(tab === t.id)}>{t.label} · {count(t.id)}</Link>)}
        </div>
        <div className="chip-row">
          <Link href={href(tab, false)} className={chip(!mine)}>All tickets</Link>
          <Link href={href(tab, true)} className={chip(mine)}>Assigned to me</Link>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-bg p-5 text-sm text-muted">{tab === "open" ? (mine ? "Nothing assigned to you." : "No open tickets. Nice work.") : tab === "pending" ? "No tickets are waiting on a customer." : "No resolved tickets yet."}</p>
      ) : (
        <ul className="flex flex-col">
          {rows.map((t) => {
            const by = one(t.creator); const asg = one(t.assignee); const ord = one(t.orders);
            const st = STATUS_PILL[t.status] ?? STATUS_PILL.open;
            return (
              <li key={t.id} className="border-b border-bg-admin last:border-0">
                <Link href={`/admin/support/${t.id}`} className="tap -mx-2 flex flex-col gap-1.5 rounded-xl px-2 py-3 hover:bg-bg">
                  <span className="flex flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0 font-bold">{t.subject}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${PRIO_PILL[t.priority]}`}>{t.priority}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st.cls}`}>{st.text}</span>
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-text-2">
                    <span>{ROLE_LABEL[by?.role ?? ""] ?? "User"}{by?.name ? ` · ${by.name}` : ""}</span>
                    <span className="capitalize text-muted">{t.category}</span>
                    {ord && <span className="rounded-md bg-bg px-1.5 py-0.5 text-xs font-semibold">#{orderRef(ord.service, ord.id)}</span>}
                    <span className="text-muted">Updated {timeAgo(t.updated_at)}</span>
                    <span className={asg?.name ? "text-muted" : "font-semibold text-warning"}>{asg?.name ? `Assigned to ${asg.name}` : "Unassigned"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

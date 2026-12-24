import { Suspense } from "react";
import Link from "next/link";
import { formatNaira, orderRef, type OrderService, type OrderStatus } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { statusPill } from "@/components/admin/orderUi";
import { PRIO_PILL, ROLE_LABEL, STATUS_PILL } from "@/components/admin/TicketList";

const card = "flex min-w-0 scroll-mt-20 flex-col gap-1 rounded-2xl border border-border bg-surface p-3 sm:p-[22px]";
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const SVC: Record<string, string> = { cleaning: "House cleaning", laundry: "Laundry", carwash: "Car wash" };
const PSTATUS: Record<string, string> = { approved: "bg-primary-tint text-primary", pending: "bg-warning-bg text-warning", rejected: "bg-danger-bg text-danger" };
const initials = (n: string) => n.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";

/** Wraps the matching part of a string so people can see why it matched. */
function Hit({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0 || !q) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="rounded bg-warning-bg px-0.5 text-inherit">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

function Group({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <section id={id} className={card}>
      <h2 className="text-lg font-bold">{title} <span className="text-sm font-medium text-muted">· {count}</span></h2>
      <ul className="stagger flex flex-col">{children}</ul>
    </section>
  );
}
const row = "tap flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-bg-admin py-3 last:border-0 hover:bg-bg -mx-2 px-2 rounded-lg";

async function Results({ searchParams }: { searchParams: PageProps<"/admin/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (typeof raw === "string" ? raw : "").trim().replace(/[%,()*]/g, "").slice(0, 60);
  if (q.length < 2) return (
    <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-text-2">
      <p className="font-semibold text-ink">Search everything in one place</p>
      <p className="mt-1">Type at least two characters in the box above. You can search by:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5"><li>name, email or phone of a user</li><li>business name of a provider</li><li>order reference such as <span className="font-semibold">LN-1A2B3C</span></li><li>words in a support ticket subject</li></ul>
    </div>
  );
  const supabase = await createClient();
  const like = `%${q}%`;
  const ql = q.toLowerCase();
  const [{ data: users }, { data: providers }, { data: orders }, { data: tickets }] = await Promise.all([
    supabase.from("users").select("id, name, email, phone, role, created_at").or(`name.ilike.${like},email.ilike.${like},phone.ilike.${like}`).limit(10),
    supabase.from("providers").select("id, display_name, slug, service, status, areas").ilike("display_name", like).limit(10),
    supabase.from("orders").select("id, service, status, total, created_at, providers(display_name), users!orders_customer_id_fkey(name)").order("created_at", { ascending: false }).limit(500),
    supabase.from("support_tickets").select("id, subject, status, priority, updated_at, creator:users!support_tickets_created_by_fkey(name, role)").ilike("subject", like).order("updated_at", { ascending: false }).limit(10),
  ]);
  const hits = (orders ?? []).filter((o) => {
    const ref = orderRef(o.service as OrderService, o.id).toLowerCase();
    const c = one(o.users as { name: string } | { name: string }[] | null)?.name?.toLowerCase() ?? "";
    const p = one(o.providers as { display_name: string } | { display_name: string }[] | null)?.display_name?.toLowerCase() ?? "";
    return o.id.replace(/-/g, "").startsWith(ql.replace(/^[a-z]{2}-/, "")) || ref.includes(ql) || c.includes(ql) || p.includes(ql);
  }).slice(0, 10);
  const total = (users?.length ?? 0) + (providers?.length ?? 0) + hits.length + (tickets?.length ?? 0);
  if (total === 0) return (
    <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-text-2">
      <p className="font-semibold text-ink">No results for “{q}”</p>
      <p className="mt-1">Check the spelling, or try a shorter part of the name, email, phone number or order reference.</p>
    </div>
  );
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-2">{total} result{total === 1 ? "" : "s"} for “<strong>{q}</strong>”. Each group shows up to 10.</p>
      <nav aria-label="Jump to results" className="chip-row lg:hidden">
        {[["orders", "Orders", hits.length], ["users", "Users", users?.length ?? 0], ["providers", "Providers", providers?.length ?? 0], ["tickets", "Tickets", tickets?.length ?? 0]].filter(([, , n]) => Number(n) > 0).map(([id, label, n]) => (
          <a key={id as string} href={`#${id}`} className="flex min-h-11 items-center whitespace-nowrap rounded-full border border-border bg-surface px-3.5 text-[13px] font-semibold">{label} · {n}</a>
        ))}
      </nav>
      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <Group id="orders" title="Orders" count={hits.length}>
          {hits.map((o) => {
            const st = statusPill(o.status as OrderStatus);
            const c = one(o.users as { name: string } | { name: string }[] | null); const p = one(o.providers as { display_name: string } | { display_name: string }[] | null);
            return (
              <li key={o.id}><Link href={`/admin/orders/${o.id}`} className={row}>
                <span className="flex min-w-0 flex-1 basis-48 flex-col"><span className="font-bold"><Hit text={`#${orderRef(o.service as OrderService, o.id)}`} q={q} /> <span className="font-normal text-text-2">· {SVC[o.service] ?? o.service}</span></span>
                  <span className="truncate text-[13px] text-text-2"><Hit text={c?.name || "Customer"} q={q} /> → <Hit text={p?.display_name ?? "Not assigned"} q={q} /></span></span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span className={`rounded-full px-2.5 py-1 font-bold ${st.cls}`}>{st.text}</span><strong className="num text-sm">{formatNaira(o.total)}</strong><span className="w-16 text-right text-muted">{timeAgo(o.created_at)}</span></span>
              </Link></li>
            );
          })}
        </Group>
        <Group id="users" title="Users" count={users?.length ?? 0}>
          {(users ?? []).map((u) => (
            <li key={u.id}><Link href={`/admin/registrations?q=${encodeURIComponent(u.email ?? u.name)}`} className={row}>
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-admin text-sm font-extrabold text-text-2">{initials(u.name || u.email || "?")}</span>
              <span className="flex min-w-0 flex-1 basis-40 flex-col"><span className="truncate font-bold"><Hit text={u.name || "Unnamed"} q={q} /></span><span className="truncate text-[13px] text-text-2"><Hit text={u.email ?? "No email"} q={q} />{u.phone && <> · <Hit text={u.phone} q={q} /></>}</span></span>
              <span className="flex items-center gap-2 text-xs max-sm:pl-[52px]"><span className="rounded-full bg-bg-admin px-2.5 py-1 font-bold text-text-2">{ROLE_LABEL[u.role] ?? u.role}</span><span className="w-16 text-right text-muted">{timeAgo(u.created_at)}</span></span>
            </Link></li>
          ))}
        </Group>
        <Group id="providers" title="Providers" count={providers?.length ?? 0}>
          {(providers ?? []).map((p) => (
            <li key={p.id}><Link href={p.status === "pending" ? "/admin/approvals" : `/p/${p.slug}`} className={row}>
              <span className="flex min-w-0 flex-1 basis-40 flex-col"><span className="truncate font-bold"><Hit text={p.display_name} q={q} /></span><span className="truncate text-[13px] text-text-2">{SVC[p.service] ?? p.service}{(p.areas as string[] | null)?.length ? ` · ${(p.areas as string[]).join(", ")}` : ""}</span></span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${PSTATUS[p.status] ?? "bg-bg-admin text-text-2"}`}>{p.status === "pending" ? "Awaiting approval" : p.status}</span>
            </Link></li>
          ))}
        </Group>
        <Group id="tickets" title="Support tickets" count={tickets?.length ?? 0}>
          {(tickets ?? []).map((t) => {
            const by = one(t.creator as { name: string | null; role: string } | { name: string | null; role: string }[] | null);
            const s = STATUS_PILL[t.status] ?? STATUS_PILL.open;
            return (
              <li key={t.id}><Link href={`/admin/support/${t.id}`} className={row}>
                <span className="flex min-w-0 flex-1 basis-48 flex-col"><span className="truncate font-bold"><Hit text={t.subject} q={q} /></span><span className="truncate text-[13px] text-text-2">{by?.name || "User"} · {ROLE_LABEL[by?.role ?? ""] ?? "User"}</span></span>
                <span className="flex items-center gap-2 text-xs"><span className={`rounded-full px-2.5 py-1 font-bold ${s.cls}`}>{s.text}</span><span className={`rounded-full px-2.5 py-1 font-bold capitalize ${PRIO_PILL[t.priority]}`}>{t.priority}</span></span>
              </Link></li>
            );
          })}
        </Group>
      </div>
    </div>
  );
}

export default function AdminSearch(props: PageProps<"/admin/search">) {
  return <Suspense fallback={<p className="text-muted">Searching…</p>}><Results searchParams={props.searchParams} /></Suspense>;
}

import { Suspense } from "react";
import Link from "next/link";
import { formatNaira, orderRef, type OrderService, type OrderStatus } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/time";
import { ESCROW_PILL, ORDER_GROUPS, orderGroup, statusPill, type OrderGroup } from "@/components/admin/orderUi";
import { CleanLoader } from "@/components/shell/CleanLoader";

const SERVICES: { id: OrderService; label: string }[] = [{ id: "cleaning", label: "Cleaning" }, { id: "laundry", label: "Laundry" }, { id: "carwash", label: "Car wash" }];
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

interface Row {
  id: string; service: OrderService; status: OrderStatus; total: number; escrow_status: string; created_at: string;
  providers: { display_name: string } | { display_name: string }[] | null; users: { name: string | null; email: string | null } | { name: string | null; email: string | null }[] | null;
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const sp = await searchParams;
  const group = ORDER_GROUPS.find((g) => g.id === sp.g)?.id as OrderGroup | undefined;
  const svc = SERVICES.find((s) => s.id === sp.s)?.id;
  const supabase = await createClient();
  const { data } = await supabase.from("orders")
    .select("id, service, status, total, escrow_status, created_at, providers(display_name), users!orders_customer_id_fkey(name, email)")
    .order("created_at", { ascending: false }).limit(300);
  const all = (data ?? []) as unknown as Row[];
  const inSvc = svc ? all.filter((o) => o.service === svc) : all;
  const counts = { attention: 0, active: 0, completed: 0, closed: 0 } as Record<OrderGroup, number>;
  for (const o of inSvc) counts[orderGroup(o)]++;
  const rows = (group ? inSvc.filter((o) => orderGroup(o) === group) : inSvc).slice(0, 100);
  const href = (g?: string, s?: string) => `/admin/orders${g || s ? `?${[g && `g=${g}`, s && `s=${s}`].filter(Boolean).join("&")}` : ""}`;
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div role="tablist" aria-label="Order group" className="chip-row">
          <Link role="tab" aria-selected={!group} href={href(undefined, svc)} className={chip(!group)}>All · {inSvc.length}</Link>
          {ORDER_GROUPS.map((g) => (
            <Link key={g.id} role="tab" aria-selected={group === g.id} href={href(g.id, svc)} className={chip(group === g.id)}>
              {g.label} · {counts[g.id]}
              {g.id === "attention" && counts.attention > 0 && <span aria-hidden="true" className={`ml-2 size-2 rounded-full ${group === g.id ? "bg-accent" : "bg-danger"}`} />}
            </Link>
          ))}
        </div>
        <div role="tablist" aria-label="Service" className="chip-row">
          <Link role="tab" aria-selected={!svc} href={href(group)} className={chip(!svc)}>All services</Link>
          {SERVICES.map((s) => <Link key={s.id} role="tab" aria-selected={svc === s.id} href={href(group, s.id)} className={chip(svc === s.id)}>{s.label}</Link>)}
        </div>
      </div>

      {rows.length === 0 ? <p className="rounded-card bg-surface p-6 text-muted">No orders match.</p> : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead><tr className="text-left text-muted">
                {["Order", "Customer", "Provider", "Status", "Payment", "Total", "Placed"].map((h, i) => <th key={h} className={`border-b border-border px-4 py-3 font-semibold ${i === 5 ? "text-right" : ""}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((o) => {
                  const st = statusPill(o.status); const es = ESCROW_PILL[o.escrow_status] ?? ESCROW_PILL.unpaid;
                  const p = one(o.providers); const c = one(o.users);
                  return (
                    <tr key={o.id} className="border-b border-bg-admin last:border-0 hover:bg-bg">
                      <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-bold text-primary">#{orderRef(o.service, o.id)}</Link><span className="block text-xs capitalize text-muted">{o.service === "carwash" ? "car wash" : o.service}</span></td>
                      <td className="px-4 py-3">{c?.name || c?.email || "—"}</td>
                      <td className="px-4 py-3">{p?.display_name ?? <span className="text-muted">{o.service === "carwash" ? "Not assigned" : "—"}</span>}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`}>{st.text}</span></td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${es.cls}`}>{es.text}</span></td>
                      <td className="num px-4 py-3 text-right font-semibold">{formatNaira(o.total)}</td>
                      <td className="px-4 py-3 text-muted">{formatWhen(o.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((o) => {
              const st = statusPill(o.status); const es = ESCROW_PILL[o.escrow_status] ?? ESCROW_PILL.unpaid;
              const p = one(o.providers); const c = one(o.users);
              return (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className={`reveal flex flex-col gap-2 rounded-2xl border bg-surface p-4 ${o.status === "disputed" ? "border-danger" : "border-border"}`}>
                    <span className="flex items-start justify-between gap-2"><span className="font-bold">#{orderRef(o.service, o.id)}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`}>{st.text}</span></span>
                    <span className="text-sm text-text-2">{c?.name || c?.email || "Customer"} → {p?.display_name ?? (o.service === "carwash" ? "Not assigned" : "—")}</span>
                    <span className="flex items-center justify-between gap-2 text-sm"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${es.cls}`}>{es.text}</span><span className="num font-extrabold">{formatNaira(o.total)}</span></span>
                    <span className="text-xs text-muted">{formatWhen(o.created_at)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {inSvc.length > rows.length && !group && <p className="text-xs text-muted">Showing the latest {rows.length}. Use the filters or search by order number to find older orders.</p>}
        </>
      )}
    </div>
  );
}

export default function AdminOrdersPage(props: PageProps<"/admin/orders">) {
  return <Suspense fallback={<CleanLoader />}><Orders searchParams={props.searchParams} /></Suspense>;
}

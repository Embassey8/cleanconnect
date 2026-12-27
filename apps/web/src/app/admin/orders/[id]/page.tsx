import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROGRESS, formatNaira, orderCommission, orderRef, progressFraction, type OrderService, type OrderStatus } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/time";
import { DisputeButtons } from "@/components/admin/MoneyButtons";
import { ESCROW_PILL, adminLabel, statusPill } from "@/components/admin/orderUi";
import { CleanLoader } from "@/components/shell/CleanLoader";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const card = "rounded-2xl border border-border bg-surface p-5";

async function Detail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase.from("orders")
    .select("id, service, status, total, subtotal, surcharge, discount, delivery_fee, extras_total, commission_rate, commission_amount, escrow_status, scheduled_at, created_at, settled_at, is_express, notes, carwash_package, vehicle, is_mobile, cleaning_type, proposed_total, customer_id, providers(display_name, slug, service), users!orders_customer_id_fkey(name, email, phone)")
    .eq("id", id).maybeSingle();
  if (!o) notFound();
  const [{ data: lines }, { data: events }, { data: addr }, { data: tickets }, { data: job }] = await Promise.all([
    supabase.from("order_lines").select("id, label, qty, counted_qty, unit_price, kind, tag").eq("order_id", id).order("id"),
    supabase.from("order_events").select("id, status, created_at").eq("order_id", id).order("id"),
    supabase.from("order_addresses").select("address, area").eq("order_id", id).maybeSingle(),
    supabase.from("support_tickets").select("id, subject, category, status, created_at").eq("order_id", id).order("created_at", { ascending: false }),
    o.service === "carwash" ? supabase.from("carwash_jobs").select("partner_payout").eq("order_id", id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const service = o.service as OrderService;
  const status = o.status as OrderStatus;
  const st = statusPill(status);
  const es = ESCROW_PILL[o.escrow_status] ?? ESCROW_PILL.unpaid;
  const p = one(o.providers) as { display_name: string; slug: string; service: string } | null;
  const c = one(o.users) as { name: string | null; email: string | null; phone: string | null } | null;
  const steps = PROGRESS[service];
  const pos: OrderStatus = status === "awaiting_price_approval" ? "received" : status;
  const reached = steps.indexOf(pos);

  // Where the money goes: car wash partners get a fixed payout; others pay commission.
  const commission = service === "carwash" ? o.total - (job?.partner_payout ?? 0)
    : o.commission_amount ?? orderCommission({ service, subtotal: o.subtotal, surcharge: o.surcharge, total: o.total, commissionRate: Number(o.commission_rate) });
  const providerGets = service === "carwash" ? job?.partner_payout ?? 0 : o.total - commission;
  const openDispute = status === "disputed" && o.escrow_status === "held";
  const row = (k: string, v: React.ReactNode) => <div className="flex justify-between gap-3 py-1.5"><dt className="text-muted">{k}</dt><dd className="min-w-0 text-right font-semibold">{v}</dd></div>;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link href="/admin/orders" className="tap -ml-1 inline-flex min-h-11 w-fit items-center gap-1 rounded-lg px-1 text-sm font-semibold text-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          All orders
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-2xl font-extrabold">#{orderRef(service, o.id)}</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${st.cls}`}>{st.text}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${es.cls}`}>{es.text}</span>
          <span className="text-sm capitalize text-muted">{service === "carwash" ? "car wash" : service} · placed {formatWhen(o.created_at)}</span>
        </div>
      </div>

      {steps.includes(pos) && (
        <div aria-label={`Progress: ${adminLabel(status)}`} className={card}>
          <div className="h-2 overflow-hidden rounded-full bg-bg-admin"><div className="bar-fill h-full bg-primary" style={{ width: `${Math.round(progressFraction(service, pos) * 100)}%` }} /></div>
          <p className="mt-2 text-xs font-semibold text-text-2">Step {reached + 1} of {steps.length} · {adminLabel(status)}</p>
        </div>
      )}

      {openDispute && (
        <section className="flex flex-col gap-3 rounded-2xl border border-warning bg-warning-bg p-5">
          <div><h3 className="font-extrabold">This order is in dispute</h3><p className="text-sm text-text-2">The payment is held in escrow until you decide. {tickets?.some((t) => t.category === "dispute") ? "The customer's report is in the dispute ticket below." : "No reason was sent. Ask the customer for details."}</p></div>
          <DisputeButtons orderId={o.id} total={o.total} commission={o.commission_amount ?? 0} />
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={card} aria-labelledby="parties-h">
            <h3 id="parties-h" className="mb-1 font-extrabold">People</h3>
            <dl className="divide-y divide-bg-admin text-sm">
              {row("Customer", <>{c?.name || "—"}{c?.email && <span className="block text-xs font-normal text-muted">{[c.email, c.phone].filter(Boolean).join(" · ")}</span>}</>)}
              {row(service === "carwash" ? "Partner" : "Provider", p ? <Link href={`/p/${p.slug}`} className="text-primary">{p.display_name}</Link> : <span className="text-muted">Not assigned yet</span>)}
              {row("When", formatWhen(o.scheduled_at))}
              {addr && row("Where", `${addr.address}${addr.area ? `, ${addr.area}` : ""}`)}
              {service === "carwash" && row("Job", `${o.carwash_package ?? "—"} · ${o.vehicle ?? "—"} · ${o.is_mobile ? "mobile" : "drop-off"}`)}
              {service === "cleaning" && o.cleaning_type && row("Cleaning type", String(o.cleaning_type).replace(/_/g, " "))}
              {o.is_express && row("Speed", "Express")}
            </dl>
            {o.notes && <p className="mt-3 rounded-lg bg-bg p-3 text-sm text-text-2">“{o.notes}”</p>}
          </section>

          {(lines ?? []).length > 0 && (
            <section className={card} aria-labelledby="lines-h">
              <h3 id="lines-h" className="mb-2 font-extrabold">Items</h3>
              <ul className="num divide-y divide-bg-admin text-sm">
                {(lines ?? []).map((l) => (
                  <li key={l.id} className="flex justify-between gap-3 py-2">
                    <span>{l.counted_qty ?? l.qty} × {l.label}{l.counted_qty != null && l.counted_qty !== l.qty && <span className="ml-1 text-xs text-warning">(booked {l.qty})</span>}{l.tag && <span className="ml-1 text-xs text-muted">· tag {l.tag}</span>}</span>
                    <span className="shrink-0 font-semibold">{formatNaira((l.counted_qty ?? l.qty) * l.unit_price)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={card} aria-labelledby="tickets-h">
            <h3 id="tickets-h" className="mb-2 font-extrabold">Support tickets</h3>
            {(tickets ?? []).length === 0 ? <p className="text-sm text-muted">No tickets are linked to this order.</p> : (
              <ul className="divide-y divide-bg-admin text-sm">
                {tickets!.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="min-w-0"><span className="block truncate font-semibold">{t.subject}</span><span className="text-xs text-muted capitalize">{t.category} · {t.status} · {formatWhen(t.created_at)}</span></span>
                    <Link href={`/admin/support/${t.id}`} className="tap flex min-h-11 items-center font-semibold text-primary">Open</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside style={{ "--stick-top": "1.5rem" } as React.CSSProperties} className="stick flex min-w-0 flex-col gap-5">
          <section className={card} aria-labelledby="money-h">
            <h3 id="money-h" className="mb-2 font-extrabold">Money</h3>
            <dl className="num text-sm">
              {o.surcharge > 0 && row(o.is_express ? "Express" : "Cleaning type", `+${formatNaira(o.surcharge)}`)}
              {o.delivery_fee > 0 && row(service === "carwash" ? "Service fee" : "Pickup & delivery", formatNaira(o.delivery_fee))}
              {o.discount > 0 && row("Discount", `−${formatNaira(o.discount)}`)}
              <div className="mt-1 flex justify-between border-t border-border pt-2.5 text-base font-extrabold"><dt>Customer total</dt><dd>{formatNaira(o.total)}</dd></div>
              <div className="flex justify-between py-1.5 text-muted"><dt>{service === "carwash" ? "Platform keeps" : `Commission (${Math.round(Number(o.commission_rate) * 100)}%)`}</dt><dd className="font-semibold">{formatNaira(commission)}</dd></div>
              <div className="flex justify-between rounded-lg bg-primary-tint px-2.5 py-2 font-extrabold text-primary"><dt>{service === "carwash" ? "Partner payout" : "Provider receives"}</dt><dd>{formatNaira(providerGets)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-muted">
              {o.escrow_status === "held" ? "The customer's payment is held in escrow." : o.escrow_status === "released" ? `Released to the provider${o.settled_at ? ` on ${formatWhen(o.settled_at)}` : ""}.` : o.escrow_status === "refunded" ? "Refunded to the customer's wallet." : "The customer hasn't paid yet."}
            </p>
          </section>

          {(events ?? []).length > 0 && (
            <section className={card} aria-labelledby="hist-h">
              <h3 id="hist-h" className="mb-3 font-extrabold">History</h3>
              <ol className="flex flex-col text-sm">
                {events!.map((e, i, all) => (
                  <li key={e.id} className="relative flex gap-3 pb-3.5 last:pb-0">
                    {i < all.length - 1 && <span className="absolute left-[4.5px] top-3 h-full w-px bg-border" aria-hidden="true" />}
                    <span className={`relative mt-1.5 size-2.5 shrink-0 rounded-full ${i === all.length - 1 ? "bg-primary ring-4 ring-primary/20" : "bg-border"}`} />
                    <span className="flex flex-col"><span className={i === all.length - 1 ? "font-bold" : "text-text-2"}>{adminLabel(e.status as OrderStatus)}</span><span className="text-xs text-muted">{formatWhen(e.created_at)}</span></span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function AdminOrderPage(props: PageProps<"/admin/orders/[id]">) {
  return <Suspense fallback={<CleanLoader />}><Detail params={props.params} /></Suspense>;
}

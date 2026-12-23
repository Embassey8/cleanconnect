import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PROGRESS, STATUS_LABEL, availableActions, canProviderAccept, formatNaira, orderCommission, progressFraction, providerNextStep, providerStatusLabel,
  type EscrowStatus, type OrderService, type OrderStatus,
} from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/time";
import { ActionButtons } from "./ActionButtons";
import { OfferButtons } from "@/components/ops/Buttons";
import { PACKAGE, VEHICLE } from "@/lib/partner-ui";
import { PayCard } from "./PayCard";
import { PriceApproval } from "./PriceApproval";
import { OrderEndBanner, END_STATES } from "./OrderEndBanner";
import { OrderMedia } from "@/components/media/OrderMedia";
import { OrderReview } from "@/components/reviews/OrderReview";

/** Short step names that fit under the progress dots. */
const SHORT: Partial<Record<OrderStatus, string>> = {
  requested: "Placed", accepted: "Accepted", pickup_scheduled: "Pickup", received: "Received", cleaning: "Cleaning", ironing: "Ironing",
  ready: "Ready", out_for_delivery: "On the way", delivered: "Delivered", completed: "Done", in_progress: "In progress",
  awaiting_confirmation: "Confirm", assigning: "Matching", assigned: "Assigned", en_route: "En route", arrived: "Arrived",
  condition_checked: "Checked", washing: "Washing", awaiting_signoff: "Sign-off",
};

const BACK = { customer: { href: "/account", label: "My orders" }, provider: { href: "/provider", label: "Orders" } } as const;

export async function OrderView({ id, viewer, back }: { id: string; viewer: "customer" | "provider"; back?: { href: string; label: string } }) {
  const backTo = back ?? BACK[viewer];
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select("id, service, status, total, subtotal, surcharge, extras_total, discount, delivery_fee, scheduled_at, is_express, notes, created_at, accept_by, escrow_status, commission_amount, commission_rate, proposed_total, carwash_package, vehicle, is_mobile, providers(display_name, slug)")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();
  const [{ data: lines }, { data: events }, { data: addr }] = await Promise.all([
    supabase.from("order_lines").select("id, label, qty, counted_qty, unit_price, kind, tag").eq("order_id", id).order("id"),
    supabase.from("order_events").select("id, status, created_at").eq("order_id", id).order("id"),
    supabase.from("order_addresses").select("address, area").eq("order_id", id).maybeSingle(),
  ]);

  const service = o.service as OrderService;
  const status = o.status as OrderStatus;
  const steps = PROGRESS[service];
  // "Awaiting price approval" sits between received and cleaning on the laundry path.
  const pos: OrderStatus = status === "awaiting_price_approval" ? "received" : status;
  const provider = (Array.isArray(o.providers) ? o.providers[0] : o.providers) as { display_name: string; slug: string } | null;
  const escrow = o.escrow_status as EscrowStatus;
  const unpaid = escrow === "unpaid";
  // Providers can only accept once the customer's money is in escrow.
  const actions = availableActions(service, status, viewer).filter(
    (a) => !(viewer === "provider" && a === "accepted" && !canProviderAccept(service, escrow)),
  );
  // Car wash is only charged once a partner is assigned.
  const needsApproval = viewer === "customer" && status === "awaiting_price_approval" && o.proposed_total != null;
  const canPay = viewer === "customer" && unpaid && (service === "carwash" ? status === "assigning" : ["requested", "accepted"].includes(status));
  // The customer's own dispute ticket (RLS hides other people's tickets, so providers get none).
  const { data: ticket } = status === "disputed"
    ? await supabase.from("support_tickets").select("id, subject, status").eq("order_id", id).eq("category", "dispute").order("created_at", { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  // Car wash partners are paid a fixed rate per job, not a share of the customer's price.
  const partnerView = viewer === "provider" && service === "carwash";
  const { data: job } = partnerView ? await supabase.from("carwash_jobs").select("partner_payout").eq("order_id", id).maybeSingle() : { data: null };
  const providerNext = viewer === "provider" ? providerNextStep(service, status, escrow, o.proposed_total) : null;
  const commission = o.commission_amount ?? orderCommission({ service: service === "carwash" ? "cleaning" : service, subtotal: o.subtotal, surcharge: o.surcharge, total: o.total, commissionRate: Number(o.commission_rate) });
  let available = 0;
  if (canPay || needsApproval) {
    const { data: bal } = await supabase.from("wallet_balances").select("available");
    available = (bal ?? []).reduce((sum, r) => sum + (r.available as number), 0);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="min-w-0 space-y-6">
      <div>
        <Link href={backTo.href} className="tap -ml-1 mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-semibold text-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          {backTo.label}
        </Link>
        <p className="text-sm text-muted capitalize">{service} order · {provider?.display_name ?? "CleanConnect car wash"}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-extrabold md:text-[28px]">{viewer === "provider" ? providerStatusLabel(status, STATUS_LABEL[status]) : STATUS_LABEL[status]}</h1>
          {unpaid && !["cancelled", "declined", "expired", "completed"].includes(status) && (
            <span className="rounded-full bg-warning-bg px-3 py-1 text-xs font-bold text-warning">{viewer === "customer" ? "Payment needed" : "Awaiting payment"}</span>
          )}
        </div>
      </div>

      {steps.includes(pos) && (
        <div aria-label={`Progress: ${STATUS_LABEL[status]}`}>
          <div className="h-2 overflow-hidden rounded-full bg-bg-admin">
            <div className="bar-fill h-full bg-primary" style={{ width: `${Math.round(progressFraction(service, pos) * 100)}%` }} />
          </div>
          <ol className="mt-2.5 grid auto-cols-fr grid-flow-col text-center text-[11px] leading-tight text-muted">
            {steps.map((s, i) => {
              const at = steps.indexOf(pos);
              return (
                <li key={s} aria-current={s === pos ? "step" : undefined} className={`flex min-w-0 flex-col items-center gap-1.5 px-0.5 ${s === pos ? "font-bold text-primary" : i < at ? "font-semibold text-text-2" : ""}`}>
                  <span className={`size-2.5 rounded-full ${i < at ? "bg-primary" : s === pos ? "bg-primary ring-4 ring-primary/20" : "bg-border"}`} />
                  <span className="break-words max-md:hidden">{SHORT[s] ?? STATUS_LABEL[s]}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-xs font-semibold text-text-2 md:hidden">Step {steps.indexOf(pos) + 1} of {steps.length} · {STATUS_LABEL[status]}</p>
        </div>
      )}

      {viewer === "provider" && providerNext && (
        <div role="status" className={`flex items-start gap-3 rounded-card border p-4 ${providerNext.who === "you" ? "border-warning bg-warning-bg" : "border-border bg-surface"}`}>
          <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full ${providerNext.who === "you" ? "animate-pulse bg-warning" : "bg-muted"}`} />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-bold">{providerNext.who === "you" ? "Your turn" : "Waiting on the customer"}</p>
            <p className="mt-0.5 text-text-2">{providerNext.text}</p>
            {service === "laundry" && status === "received" && <Link href={`/provider?intake=${o.id}#intake`} className="tap mt-2 inline-flex min-h-11 items-center rounded-input bg-primary px-4 text-sm font-bold text-white">Count items</Link>}
          </div>
        </div>
      )}
      {partnerView && status === "assigning" && <OfferButtons orderId={o.id} />}
      {END_STATES.includes(status) && <OrderEndBanner status={status} viewer={viewer} escrow={escrow} total={o.total} provider={provider} ticket={ticket} />}
      {needsApproval && <PriceApproval orderId={o.id} current={o.total} proposed={o.proposed_total!} available={available} />}
      {canPay && <PayCard orderId={o.id} total={o.total} available={available} />}
      <ActionButtons orderId={o.id} actions={actions} />
      {viewer === "customer" && service === "carwash" && status === "requested" && (
        <p className="text-sm text-muted">We&apos;re finding a partner for you. You&apos;ll only be charged once one confirms.</p>
      )}
      {viewer === "customer" && service === "carwash" && status === "assigning" && unpaid && (
        <p className="text-sm text-muted">A partner has been offered your job. Pay now to confirm faster, or we&apos;ll charge your wallet when they accept.</p>
      )}
      {viewer === "customer" && status === "requested" && service !== "carwash" && !unpaid && (
        <p className="text-sm text-muted">Paid. The provider has a few minutes to respond; you&apos;re refunded in full if they can&apos;t take it.</p>
      )}
      {viewer === "provider" && status === "requested" && unpaid && (
        <div role="status" className="flex items-start gap-3 rounded-card border border-border bg-surface p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          </span>
          <div className="text-sm"><p className="font-bold">Waiting for the customer to pay</p><p className="mt-0.5 text-text-2">You can accept once their money is held in escrow.</p></div>
        </div>
      )}
      {escrow === "held" && !END_STATES.includes(status) && status !== "completed" && (partnerView
        ? <p className="text-sm text-muted">The customer has paid. Your payout is released when they sign off.</p>
        : <p className="text-sm text-muted">{formatNaira(o.total)} is held in escrow until the job is confirmed.</p>)}
      {escrow === "refunded" && !END_STATES.includes(status) && <p className="text-sm text-muted">{formatNaira(o.total)} was refunded to the customer&apos;s wallet.</p>}

      <Suspense fallback={null}><OrderMedia orderId={o.id} service={service} status={status} viewer={viewer} /></Suspense>
      <Suspense fallback={null}><OrderReview orderId={o.id} status={status} viewer={viewer} /></Suspense>
      {viewer === "customer" && provider && !END_STATES.includes(status) && (
        <Link href={`/p/${provider.slug}`} className="tap inline-block text-sm font-semibold text-primary">View {provider.display_name}</Link>
      )}
      </div>

      <aside style={{ "--stick-top": "1.5rem" } as React.CSSProperties} className="stick flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
      <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-2 font-extrabold">Details</h2>
        {service === "carwash" && (
          <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-b border-bg-admin pb-3 text-sm">
            <dt className="text-muted">Package</dt><dd className="font-semibold">{PACKAGE[o.carwash_package ?? ""] ?? "Car wash"}</dd>
            <dt className="text-muted">Vehicle</dt><dd className="font-semibold">{VEHICLE[o.vehicle ?? ""] ?? "—"}</dd>
            <dt className="text-muted">Type</dt><dd className="font-semibold">{o.is_mobile ? "Mobile (at the customer)" : "Drop-off at your site"}</dd>
          </dl>
        )}
        <ul className="num divide-y divide-bg-admin text-sm">
          {(lines ?? []).map((l) => (
            <li key={l.id} className="flex justify-between py-2">
              <span>{l.counted_qty ?? l.qty} × {l.label}{l.counted_qty != null && l.counted_qty !== l.qty ? <span className="ml-1 text-xs text-warning">(booked {l.qty})</span> : null}{l.tag ? <span className="ml-1 text-xs text-muted">· tag {l.tag}</span> : null}</span><span>{formatNaira((l.counted_qty ?? l.qty) * l.unit_price)}</span>
            </li>
          ))}
        </ul>
        <dl className="num mt-3 space-y-1 border-t border-border pt-3 text-sm">
          {o.surcharge > 0 && <div className="flex justify-between"><dt>{o.is_express ? "Express" : "Cleaning type"}</dt><dd>+{formatNaira(o.surcharge)}</dd></div>}
          {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatNaira(o.discount)}</dd></div>}
          {o.delivery_fee > 0 && <div className="flex justify-between"><dt>{service === "carwash" ? "Service fee" : "Pickup & delivery"}</dt><dd>{formatNaira(o.delivery_fee)}</dd></div>}
          {partnerView
            ? <div className="flex justify-between rounded-lg bg-primary-tint px-2.5 py-2 text-base font-extrabold text-primary"><dt>{o.escrow_status === "released" ? "You were paid" : "Your fixed payout"}</dt><dd>{formatNaira(job?.partner_payout ?? 0)}</dd></div>
            : <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatNaira(o.total)}</dd></div>}
          {viewer === "provider" && service !== "carwash" && !["cancelled", "declined", "expired"].includes(status) && (
            <>
              {commission > 0 && <div className="flex justify-between text-muted"><dt>CleanConnect commission ({Math.round(Number(o.commission_rate) * 100)}%)</dt><dd>−{formatNaira(commission)}</dd></div>}
              <div className="flex justify-between rounded-lg bg-primary-tint px-2.5 py-2 font-extrabold text-primary"><dt>{o.escrow_status === "released" ? "You earned" : "You earn"}</dt><dd>{formatNaira(o.total - commission)}</dd></div>
            </>
          )}
        </dl>
        {viewer === "provider" && o.notes && <p className="mt-3 rounded-lg bg-bg p-3 text-sm text-text-2">“{o.notes}”</p>}
        <p className="mt-3 text-sm text-text-2">When: {formatWhen(o.scheduled_at)}</p>
        {addr
          ? <p className="text-sm text-text-2">Where: {addr.address}{addr.area ? `, ${addr.area}` : ""}</p>
          : viewer === "provider" && <p className="text-sm text-muted">The customer&apos;s address is shown after you accept.</p>}
        {viewer === "provider" && !END_STATES.includes(status) && status !== "completed" && <Link href="/messages" className="tap mt-3 flex min-h-11 items-center justify-center rounded-input border border-border text-sm font-semibold">Message customer</Link>}
      </section>

      {(events ?? []).length > 0 && <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-3 font-extrabold">History</h2>
        <ol className="flex flex-col text-sm">
          {(events ?? []).map((e, i, all) => (
            <li key={e.id} className="relative flex gap-3 pb-3.5 last:pb-0">
              {i < all.length - 1 && <span className="absolute left-[4.5px] top-3 h-full w-px bg-border" aria-hidden="true" />}
              <span className={`relative mt-1.5 size-2.5 shrink-0 rounded-full ${i === all.length - 1 ? "bg-primary ring-4 ring-primary/20" : "bg-border"}`} />
              <span className="flex flex-col"><span className={i === all.length - 1 ? "font-bold" : "text-text-2"}>{viewer === "provider" ? providerStatusLabel(e.status as OrderStatus, STATUS_LABEL[e.status as OrderStatus]) : STATUS_LABEL[e.status as OrderStatus]}</span><span className="text-xs text-muted">{formatWhen(e.created_at)}</span></span>
            </li>
          ))}
        </ol>
      </section>}
      </aside>
    </div>
  );
}

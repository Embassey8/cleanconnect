"use client";

import { useActionState, useRef, useState } from "react";
import { addFinanceEntry, createTicket, replyTicket, submitApplication, type OpsState } from "@/app/ops/actions";

const input = "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-base";
const btn = "min-h-11 rounded-input bg-primary px-5 font-bold text-white hover:bg-primary-hover disabled:opacity-60";

function Feedback({ s }: { s: OpsState }) {
  if (s.error) return <p role="alert" className="text-sm text-danger">{s.error}</p>;
  if (s.ok) return <p role="status" className="text-sm font-semibold text-primary">{s.ok}</p>;
  return null;
}

export function ApplyForm({ kind }: { kind: "partner" | "staff" }) {
  const [state, action, pending] = useActionState<OpsState, FormData>(submitApplication, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      {kind === "partner"
        ? <><label className="block text-sm font-semibold" htmlFor="ap-name">Business name as registered with CAC</label>
            <input id="ap-name" name="name" autoComplete="organization" placeholder="Exactly as on your certificate" className={input} required />
            <label className="block text-sm font-semibold" htmlFor="ap-cac">CAC registration number (RC/BN)</label>
            <input id="ap-cac" name="cac" placeholder="RC1234567" className={input} required />
            <label className="block text-sm font-semibold" htmlFor="ap-cert">CAC certificate (photo or scan)</label>
            <p className="-mt-1 text-xs text-muted">JPG, PNG or WebP, up to 5 MB. Make sure the name and number are readable.</p>
            <input id="ap-cert" name="cacCertificate" type="file" required accept="image/jpeg,image/png,image/webp"
              className="min-h-11 w-full rounded-input border border-border bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary-tint file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary" /></>
        : <><label className="block text-sm font-semibold" htmlFor="ap-pos">Position</label>
            <input id="ap-pos" name="position" className={input} required /></>}
      <label className="block text-sm font-semibold" htmlFor="ap-phone">Phone</label>
      <input id="ap-phone" name="phone" inputMode="tel" className={input} required />
      <label className="block text-sm font-semibold" htmlFor="ap-area">Area / city</label>
      <input id="ap-area" name="area" className={input} />
      <label className="block text-sm font-semibold" htmlFor="ap-note">Anything else we should know?</label>
      <textarea id="ap-note" name="note" rows={3} className={`${input} py-2`} />
      {kind === "partner" && <p className="text-xs text-muted">We&apos;ll check your CAC certificate and arrange a site inspection before approving you. Your certificate is stored privately and only our team can see it.</p>}
      <Feedback s={state} />
      <button disabled={pending} className={btn}>{pending ? "Sending…" : "Apply"}</button>
    </form>
  );
}

export function TicketForm({ orders }: { orders: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<OpsState, FormData>(createTicket, {});
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm font-semibold" htmlFor="t-cat">Topic</label>
      <select id="t-cat" name="category" className={input}>
        <option value="order">An order</option><option value="payment">Payments &amp; wallet</option>
        <option value="account">My account</option><option value="general">Something else</option>
      </select>
      {orders.length > 0 && (
        <>
          <label className="block text-sm font-semibold" htmlFor="t-order">Related order (optional)</label>
          <select id="t-order" name="order" className={input}>
            <option value="">None</option>
            {orders.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </>
      )}
      <label className="block text-sm font-semibold" htmlFor="t-subject">Subject</label>
      <input id="t-subject" name="subject" className={input} required />
      <label className="block text-sm font-semibold" htmlFor="t-body">How can we help?</label>
      <textarea id="t-body" name="body" rows={4} className={`${input} py-2`} required />
      <Feedback s={state} />
      <button disabled={pending} className={btn}>{pending ? "Sending…" : "Contact support"}</button>
    </form>
  );
}

const QUICK: { label: string; text: string }[] = [
  { label: "Looking into it", text: "Thanks for getting in touch. We're looking into this now and will update you here shortly." },
  { label: "Need details", text: "Thanks for reaching out. Could you share a few more details (the order reference, what happened and when) so we can help quickly?" },
  { label: "Sorted", text: "This is now sorted on our side. Please check and let us know if anything still looks wrong." },
  { label: "Wallet delay", text: "Bank transfers can take a few minutes to show. If your wallet hasn't updated within 30 minutes, reply with the transfer receipt and we'll credit it manually." },
];

export function ReplyForm({ ticketId, staff }: { ticketId: string; staff: boolean }) {
  const [state, action, pending] = useActionState<OpsState, FormData>(replyTicket.bind(null, ticketId), {});
  const box = useRef<HTMLTextAreaElement>(null);
  const fill = (t: string) => { if (box.current) { box.current.value = t; box.current.focus(); } };
  return (
    <form action={action} className="space-y-2">
      {staff && (
        <div className="chip-row" aria-label="Quick replies">
          {QUICK.map((q) => <button key={q.label} type="button" onClick={() => fill(q.text)} className="min-h-11 whitespace-nowrap rounded-full border border-border bg-surface px-3.5 text-[13px] hover:bg-bg">{q.label}</button>)}
        </div>
      )}
      <label className="sr-only" htmlFor="reply-body">Reply</label>
      <textarea id="reply-body" ref={box} name="body" rows={2} className={`${input} py-2`} required
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      <Feedback s={state} />
      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <button disabled={pending} className={btn}>{pending ? "Sending…" : "Send"}</button>
        {staff && (
          <label className="flex min-h-11 items-center gap-2 text-sm sm:order-first sm:mr-2">
            <input type="checkbox" name="internal" /> <span><span className="sm:hidden">Internal note</span><span className="max-sm:hidden">Internal note (hidden from the customer)</span></span>
          </label>
        )}
        <span className="hidden text-xs text-muted sm:inline">Ctrl/⌘ + Enter to send</span>
      </div>
    </form>
  );
}

export function FinanceForm() {
  const [state, action, pending] = useActionState<OpsState, FormData>(addFinanceEntry, {});
  const [kind, setKind] = useState<"expense" | "income">("expense");
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <select name="kind" className={input} aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value as "expense" | "income")}>
        <option value="expense">Expense</option><option value="income">Income</option>
      </select>
      <select key={kind} name="category" className={input} aria-label="Category" defaultValue={kind === "income" ? "advertising" : "salaries"}>
        {kind === "income"
          ? <option value="advertising">Advertising income</option>
          : <><option value="salaries">Salaries</option><option value="marketing">Marketing</option><option value="payments">Payment fees</option><option value="operations">Operations</option></>}
      </select>
      <input name="amount" inputMode="numeric" placeholder="Amount (₦)" aria-label="Amount" className={input} required />
      <input name="on" type="date" aria-label="Date" className={input} />
      <input name="note" placeholder="Note" aria-label="Note" className={`${input} sm:col-span-2`} />
      <div className="sm:col-span-2"><Feedback s={state} /></div>
      <button disabled={pending} className={btn}>{pending ? "Adding…" : "Add entry"}</button>
    </form>
  );
}

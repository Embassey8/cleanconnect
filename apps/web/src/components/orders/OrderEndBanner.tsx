import Link from "next/link";
import { formatNaira, type EscrowStatus, type OrderStatus } from "@cleanconnect/shared";

export const END_STATES: OrderStatus[] = ["cancelled", "declined", "expired", "disputed"];

const ICON = {
  x: <><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  alert: <><path d="M12 3l10 18H2z" /><path d="M12 10v4M12 17.5h.01" /></>,
} as const;

interface Copy { icon: keyof typeof ICON; tone: "neutral" | "warn"; title: string; body: string; }

function copyFor(status: OrderStatus, viewer: "customer" | "provider", escrow: EscrowStatus, total: number, provider: string | null): Copy {
  const customer = viewer === "customer";
  const refunded = escrow === "refunded";
  const unpaid = escrow === "unpaid";
  const money = refunded
    ? (customer ? `${formatNaira(total)} has been refunded to your wallet.` : `${formatNaira(total)} was refunded to the customer's wallet.`)
    : unpaid ? (customer ? "You weren't charged." : "The customer hadn't paid, so no money moved.") : "";
  switch (status) {
    case "cancelled":
      return { icon: "x", tone: "neutral", title: "This order was cancelled", body: `${customer ? "You cancelled this order." : "The customer cancelled this order."} ${money}`.trim() };
    case "declined":
      return { icon: "x", tone: "neutral",
        title: customer ? `${provider ?? "The provider"} couldn't take this order` : "You declined this order",
        body: `${customer ? "You can choose another provider. " : ""}${money}`.trim() };
    case "expired":
      return { icon: "clock", tone: "neutral",
        title: customer ? "No one responded in time" : "This request expired",
        body: `${customer ? "The provider didn't answer before the deadline." : "It wasn't answered before the deadline."} ${money}`.trim() };
    default:
      return { icon: "alert", tone: "warn", title: "This order is under review",
        body: customer
          ? `You reported a problem. CleanConnect support will review it, and ${formatNaira(total)} stays held in escrow until it is decided.`
          : `The customer reported a problem. CleanConnect support will review it, and ${formatNaira(total)} stays held in escrow until it is decided.` };
  }
}

/** Explains how a cancelled, declined, expired or disputed order ended, what happened to the money, and what to do next. */
export function OrderEndBanner({ status, viewer, escrow, total, provider, ticket }: {
  status: OrderStatus; viewer: "customer" | "provider"; escrow: EscrowStatus; total: number; provider: { display_name: string; slug: string } | null;
  ticket?: { id: string; subject: string; status: string } | null;
}) {
  const c = copyFor(status, viewer, escrow, total, provider?.display_name ?? null);
  const warn = c.tone === "warn";
  const link = "tap flex min-h-11 items-center rounded-input px-4 text-sm font-bold";
  return (
    <section role="status" className={`flex flex-col gap-4 rounded-card border p-4 sm:p-5 ${warn ? "border-warning bg-warning-bg" : "border-border bg-surface"}`}>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full ${warn ? "bg-surface text-warning" : "bg-bg-admin text-text-2"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICON[c.icon]}</svg>
        </span>
        <div className="min-w-0">
          <h2 className={`font-extrabold ${warn ? "text-warning" : ""}`}>{c.title}</h2>
          <p className="mt-1 text-sm text-text-2">{c.body}</p>
        </div>
      </div>
      {status === "disputed" && <DisputeSteps viewer={viewer} />}
      {viewer === "customer" && status === "disputed" && ticket && (
        <p className="text-sm text-text-2">Your report: <strong>{ticket.subject}</strong> · <Link href={`/support/${ticket.id}`} className="tap font-bold text-primary underline">View conversation with support</Link></p>
      )}
      {viewer === "customer" && (
        <div className="flex flex-wrap gap-2">
          {status === "disputed"
            ? (!ticket && <Link href="/support" className={`${link} bg-primary text-white hover:bg-primary-hover`}>Contact support</Link>)
            : <>
                {provider && status !== "declined" && <Link href={`/p/${provider.slug}`} className={`${link} bg-primary text-white hover:bg-primary-hover`}>Book {provider.display_name} again</Link>}
                <Link href="/marketplace" className={`${link} ${provider && status !== "declined" ? "border border-border bg-surface" : "bg-primary text-white hover:bg-primary-hover"}`}>Find another provider</Link>
              </>}
        </div>
      )}
      {viewer === "provider" && status === "disputed" && <Link href="/support" className={`${link} self-start border border-border bg-surface`}>Contact support</Link>}
    </section>
  );
}

function DisputeSteps({ viewer }: { viewer: "customer" | "provider" }) {
  const steps = [
    { t: "Problem reported", d: viewer === "customer" ? "Your report is with support." : "The customer's report is with support.", done: true },
    { t: "Support reviews", d: "They look at the order, photos and messages.", done: false, current: true },
    { t: "Decision", d: "The money is either paid to the provider or refunded to the customer.", done: false },
  ];
  return (
    <ol aria-label="What happens next" className="flex flex-col rounded-input bg-surface/70 p-3 text-sm">
      {steps.map((s, i) => (
        <li key={s.t} className="relative flex gap-3 pb-3 last:pb-0">
          {i < steps.length - 1 && <span aria-hidden="true" className="absolute left-[9px] top-5 h-[calc(100%-8px)] w-px bg-border" />}
          <span aria-hidden="true" className={`relative mt-0.5 flex size-[19px] shrink-0 items-center justify-center rounded-full border-2 ${s.done ? "border-primary bg-primary text-white" : s.current ? "border-warning bg-surface" : "border-border bg-surface"}`}>
            {s.done && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
            {s.current && <i className="size-1.5 animate-pulse rounded-full bg-warning" />}
          </span>
          <span className="flex flex-col"><span className={s.current ? "font-bold" : s.done ? "font-semibold" : "text-text-2"}>{s.t}</span><span className="text-xs text-muted">{s.d}</span></span>
        </li>
      ))}
    </ol>
  );
}

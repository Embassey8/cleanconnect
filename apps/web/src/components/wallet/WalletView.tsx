import { LEDGER_KIND_LABEL, formatNaira, type LedgerKind } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import { formatWhen } from "@/lib/time";
import { listBanks, paystackConfigured } from "@/lib/paystack";
import { FundForm, PaymentNotice, VerifyIdentityForm, WithdrawForm, type BankOption } from "./WalletForms";

const PAYOUT_STYLE: Record<string, string> = {
  pending: "bg-warning-bg text-warning", paid: "bg-primary-tint text-primary", failed: "bg-danger-bg text-danger",
};

export async function WalletView({ heldLabel = "On hold for orders" }: { heldLabel?: string } = {}) {
  const user = await getSessionUser();
  const supabase = await createClient();
  const { data: wallet } = await supabase.from("wallets").select("id").eq("user_id", user!.id).maybeSingle();
  if (!wallet) return <p className="text-muted">No wallet found.</p>;
  const [{ data: bal }, { data: entries }, { data: payouts }] = await Promise.all([
    supabase.from("wallet_balances").select("available, held").eq("wallet_id", wallet.id).maybeSingle(),
    supabase.from("ledger_entries").select("id, amount, kind, created_at").eq("wallet_id", wallet.id).eq("bucket", "available")
      .order("id", { ascending: false }).limit(40),
    supabase.from("payouts").select("id, amount, bank_name, account_last4, status, eta_hours, created_at")
      .eq("user_id", user!.id).order("created_at", { ascending: false }).limit(10),
  ]);
  const { data: settings } = await supabase.from("money_settings").select("payments_mode").single();
  const live = settings?.payments_mode === "live" && paystackConfigured();
  let banks: BankOption[] = [];
  if (live) banks = await listBanks().catch(() => []);
  const available = bal?.available ?? 0;
  const held = bal?.held ?? 0;
  // Providers and partners earn and withdraw; they never deposit.
  const canFund = user!.role !== "provider" && user!.role !== "partner";
  // Customers must verify their identity before they can add or withdraw money (enforced in the database too).
  const needsIdentity = user!.role === "customer";
  const { data: idCheck } = needsIdentity
    ? await supabase.from("user_verifications").select("status").eq("user_id", user!.id).maybeSingle()
    : { data: null };
  const identityOk = !needsIdentity || idCheck?.status === "verified";

  return (
    <div className="space-y-6">
      <PaymentNotice />
      <section aria-label="Balances" className="num grid gap-3 sm:grid-cols-[1.3fr_1fr]">
        <div className="hero-bg on-dark relative overflow-hidden rounded-card p-5 text-white">
          <div className="hero-glow -right-10 -top-10 size-[160px] bg-accent/12" aria-hidden="true" />
          <p className="relative text-sm text-primary-tint">Available to {canFund ? "spend or withdraw" : "withdraw"}</p>
          <p className="relative mt-1 text-[34px] font-extrabold leading-tight">{formatNaira(available)}</p>
          {identityOk && <div className="relative mt-4 flex flex-wrap gap-2">
            {canFund && <a href="#fund" className="tap flex min-h-11 items-center rounded-input bg-accent px-4 text-sm font-bold text-ink">Add money</a>}
            <a href="#withdraw" className="tap flex min-h-11 items-center rounded-input border border-white/30 px-4 text-sm font-bold text-white hover:bg-white/10">Withdraw</a>
          </div>}
        </div>
        <div className="flex flex-col justify-center rounded-card border border-border bg-surface p-5">
          <p className="text-sm text-muted">{heldLabel}</p>
          <p className="mt-1 text-2xl font-extrabold">{formatNaira(held)}</p>
          <p className="mt-1 text-xs text-muted">Not available yet. It moves to your balance when the order is confirmed.</p>
        </div>
      </section>

      {!identityOk && (
        <section id="verify" className="scroll-mt-4 rounded-card border border-border bg-surface p-4">
          <h2 className="font-extrabold">Verify your identity</h2>
          <p className="mb-3 mt-1 text-sm text-text-2">
            To keep everyone&apos;s money safe, we need to confirm who you are before you can add money or withdraw. It takes a minute.
          </p>
          <VerifyIdentityForm previous={idCheck?.status as "mismatch" | "failed" | "pending" | undefined} />
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)] xl:items-start">
      <div className="flex min-w-0 flex-col gap-6">
      {identityOk && <div className="grid gap-6">
        {canFund && (
          <section id="fund" className="scroll-mt-4 rounded-card border border-border bg-surface p-4">
            <h2 className="mb-3 font-extrabold">Add money</h2>
            <FundForm live={live} />
          </section>
        )}
        <section id="withdraw" className="scroll-mt-4 rounded-card border border-border bg-surface p-4">
          <h2 className="mb-3 font-extrabold">Withdraw to bank</h2>
          <WithdrawForm banks={banks} />
        </section>
      </div>}

      {(payouts ?? []).length > 0 && (
        <section>
          <h2 className="mb-2 font-extrabold">Withdrawals</h2>
          <ul className="num space-y-2">
            {(payouts ?? []).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-surface p-3 text-sm">
                <span>{formatNaira(p.amount)} to {p.bank_name} ····{p.account_last4}</span>
                <span className="flex items-center gap-2">
                  <span className="text-muted">{formatWhen(p.created_at)}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${PAYOUT_STYLE[p.status]}`}>
                    {p.status}{p.status === "pending" ? ` · within ${p.eta_hours}h` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>

      <section className="min-w-0">
        <h2 className="mb-2 font-extrabold">History</h2>
        {(entries ?? []).length === 0
          ? <p className="rounded-card bg-surface p-6 text-muted">No transactions yet.</p>
          : (
            <ul className="num divide-y divide-bg-admin rounded-card border border-border bg-surface">
              {(entries ?? []).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full ${e.amount < 0 ? "bg-bg-admin text-text-2" : "bg-primary-tint text-primary"}`}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{e.amount < 0 ? <path d="M7 17L17 7M9 7h8v8" /> : <path d="M17 7L7 17M15 17H7V9" />}</svg>
                    </span>
                    <span className="flex min-w-0 flex-col"><span className="font-semibold">{LEDGER_KIND_LABEL[e.kind as LedgerKind] ?? e.kind}</span><span className="text-xs text-muted">{formatWhen(e.created_at)}</span></span>
                  </span>
                  <span className={`font-bold ${e.amount < 0 ? "text-text-2" : "text-primary"}`}>
                    {e.amount < 0 ? "−" : "+"}{formatNaira(Math.abs(e.amount))}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </section>
      </div>
    </div>
  );
}

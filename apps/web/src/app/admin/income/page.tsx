import { Suspense } from "react";
import { connection } from "next/server";
import { FinanceHeadline, FinanceSection, MoneySection } from "@/components/admin/sections";
import { formatNaira } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { FinanceForm } from "@/components/ops/Forms";
import { SettleButton } from "@/components/ops/Buttons";
import { formatWhen, pickMonth } from "@/lib/time";
import { CleanLoader } from "@/components/shell/CleanLoader";

const card = "flex flex-col gap-3 rounded-2xl border border-border bg-surface p-[22px]";
const wait = <CleanLoader compact />;

async function Entries({ month }: { month: string }) {
  const supabase = await createClient();
  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const { data } = await supabase.from("finance_entries").select("id, kind, category, amount, occurred_on, note")
    .gte("occurred_on", from).lt("occurred_on", to).order("occurred_on", { ascending: false }).limit(50);
  const rows = data ?? [];
  const inc = rows.filter((e) => e.kind === "income").reduce((a, e) => a + e.amount, 0);
  const exp = rows.filter((e) => e.kind === "expense").reduce((a, e) => a + e.amount, 0);
  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Manual entries this month</h2>
        {rows.length > 0 && <span className="text-sm text-text-2">In {formatNaira(inc)} · Out {formatNaira(exp)}</span>}
      </div>
      {rows.length === 0 ? <p className="rounded-xl bg-bg p-4 text-sm text-muted">Nothing added for this month. Orders, car wash margin and VIP income are counted automatically; add salaries, marketing and other costs here.</p> : (
        <ul className="stagger divide-y divide-bg-admin text-sm">
          {rows.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 py-3">
              <span className="min-w-0"><span className="font-semibold capitalize">{e.category}</span>{e.note ? <span className="text-text-2"> · {e.note}</span> : null}<span className="block text-xs text-muted">{formatWhen(e.occurred_on)}</span></span>
              <strong className={`num shrink-0 ${e.kind === "income" ? "text-primary" : "text-danger"}`}>{e.kind === "income" ? "+" : "−"}{formatNaira(e.amount)}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Income({ searchParams }: { searchParams: PageProps<"/admin/income">["searchParams"] }) {
  await connection(); // month picking reads the clock
  const month = pickMonth((await searchParams).month);
  return (
    <>
      <Suspense fallback={wait}><FinanceHeadline month={month} /></Suspense>
      <Suspense fallback={wait}><FinanceSection month={month} /></Suspense>
      <Suspense fallback={wait}><MoneySection month={month} hideProfit /></Suspense>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
          <section className={card}>
            <h2 className="text-lg font-bold">Add income or expense</h2>
            <FinanceForm />
          </section>
          <section className={card}>
            <h2 className="text-lg font-bold">Partner payouts</h2>
            <p className="text-sm text-text-2">Completed car wash payouts are released to partners every Friday. Until a scheduler is connected, pay them here.</p>
            <SettleButton />
          </section>
        </div>
        <div className="min-w-0 flex-[1_1_380px]"><Suspense fallback={wait}><Entries month={month} /></Suspense></div>
      </div>
    </>
  );
}

export default function IncomePage(props: PageProps<"/admin/income">) {
  return <Suspense fallback={wait}><Income searchParams={props.searchParams} /></Suspense>;
}

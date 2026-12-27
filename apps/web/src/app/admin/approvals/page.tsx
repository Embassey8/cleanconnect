import { Suspense } from "react";
import { ApprovalsSection } from "@/components/admin/sections";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { CleanLoader } from "@/components/shell/CleanLoader";

const SVC: Record<string, string> = { cleaning: "House cleaning", laundry: "Laundry", carwash: "Car wash" };

async function Reviewed() {
  const supabase = await createClient();
  const { data } = await supabase.from("providers").select("id, display_name, type, service, status, rejection_reason, approved_at, created_at")
    .in("status", ["approved", "rejected", "suspended"]).order("created_at", { ascending: false }).limit(10);
  if (!data?.length) return null;
  const pill: Record<string, string> = { approved: "bg-primary-tint text-primary", rejected: "bg-danger-bg text-danger", suspended: "bg-warning-bg text-warning" };
  return (
    <section aria-labelledby="rev-h" className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]">
      <h2 id="rev-h" className="text-lg font-bold">Recently reviewed</h2>
      <ul className="divide-y divide-bg-admin text-sm">
        {data.map((p) => (
          <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
            <span className="min-w-0 flex-1 basis-56">
              <span className="font-bold">{p.display_name}</span>
              <span className="block text-[13px] text-text-2">{p.type === "business" ? "Shop" : "Individual"} · {SVC[p.service] ?? p.service}</span>
              {p.status === "rejected" && p.rejection_reason && <span className="mt-1 block rounded-lg bg-bg px-3 py-2 text-[13px] text-text-2">Reason given: {p.rejection_reason}</span>}
            </span>
            <span className="flex items-center gap-2 text-xs"><span className={`rounded-full px-2.5 py-1 font-bold capitalize ${pill[p.status]}`}>{p.status}</span>{p.approved_at && <span className="text-muted">{timeAgo(p.approved_at)}</span>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/admin/approvals">["searchParams"] }) {
  const t = (await searchParams).type;
  return <ApprovalsSection type={typeof t === "string" ? t : "all"} />;
}

export default function ApprovalsPage(props: PageProps<"/admin/approvals">) {
  return (
    <>
      <p className="-mt-2 text-sm text-text-2">Providers are hidden from customers until their identity checks pass and you approve them. Shops are checked by hand against the CAC register for now.</p>
      <Suspense fallback={<CleanLoader />}><Inner searchParams={props.searchParams} /></Suspense>
      <Suspense fallback={null}><Reviewed /></Suspense>
    </>
  );
}

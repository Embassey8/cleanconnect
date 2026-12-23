import { Suspense } from "react";
import { ChatPanel } from "@/components/admin/sections";
import { TicketList } from "@/components/admin/TicketList";
import { getSessionUser } from "@/lib/auth/session";

async function List({ searchParams }: { searchParams: PageProps<"/admin/support">["searchParams"] }) {
  const sp = await searchParams;
  const me = (await getSessionUser())!;
  return <TicketList status={typeof sp.st === "string" ? sp.st : undefined} mine={sp.mine === "1"} me={me.id} q={typeof sp.q === "string" ? sp.q : undefined} />;
}

export default function AdminSupport(props: PageProps<"/admin/support">) {
  return (
    <div className="flex flex-wrap items-start gap-5">
      <Suspense fallback={<p className="text-muted">Loading…</p>}><List searchParams={props.searchParams} /></Suspense>
      <Suspense fallback={<p className="text-muted">Loading…</p>}><ChatPanel /></Suspense>
    </div>
  );
}

import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { APPLICATION_STAGES, nextApplicationStage } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { formatWhen, timeAgo } from "@/lib/time";
import { signedDocumentUrl } from "@/lib/kyc-documents";
import { ApplicationButtons } from "@/components/ops/Buttons";
import { CleanLoader } from "@/components/shell/CleanLoader";

const NEXT_LABEL: Record<string, string> = { inspection: "Book site inspection", interview: "Move to interview", offer: "Make offer", approved: "Approve as partner", hired: "Mark hired" };
const STAGE_LABEL: Record<string, string> = { applied: "Applied", inspection: "Inspection", interview: "Interview", offer: "Offer", approved: "Approved", hired: "Hired", rejected: "Rejected" };
const CLOSED = ["approved", "hired", "rejected"];
const clock = () => Date.now();
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

interface App {
  id: string; kind: "partner" | "staff"; business_name: string | null; position: string | null; phone: string | null; area: string | null; note: string | null;
  stage: string; rejection_reason: string | null; created_at: string; updated_at: string; cac_last4: string | null; cac_document: string | null;
  users: { name: string | null; email: string | null } | { name: string | null; email: string | null }[] | null;
}

function Pipeline({ kind, stage }: { kind: "partner" | "staff"; stage: string }) {
  const steps = APPLICATION_STAGES[kind] as readonly string[];
  const rejected = stage === "rejected";
  const at = steps.indexOf(stage);
  return (
    <ol aria-label="Application progress" className="flex items-start">
      {steps.map((s, i) => {
        const done = !rejected && i < at; const cur = !rejected && i === at;
        return (
          <li key={s} aria-current={cur ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
            {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-[9px] h-0.5 w-full ${!rejected && i <= at ? "bg-primary" : "bg-border"}`} />}
            <span className={`relative size-5 rounded-full ${done ? "bg-primary" : cur ? "bg-primary ring-4 ring-primary/20" : "bg-border"}`} />
            <span className={`text-[11px] leading-tight ${cur ? "font-bold text-primary" : done ? "font-semibold text-text-2" : "text-muted"}`}>{STAGE_LABEL[s]}</span>
          </li>
        );
      })}
    </ol>
  );
}

async function Applications({ searchParams }: { searchParams: PageProps<"/admin/applications">["searchParams"] }) {
  await connection(); // "waiting N days" reads the clock
  const sp = await searchParams;
  const kind = sp.k === "partner" || sp.k === "staff" ? sp.k : undefined;
  const showClosed = sp.s === "closed";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 60) : "";
  const supabase = await createClient();
  const { data } = await supabase.from("job_applications")
    .select("id, kind, business_name, position, phone, area, note, stage, rejection_reason, created_at, updated_at, cac_last4, cac_document, users(name, email)")
    .order("created_at", { ascending: false });
  const all = (data ?? []) as unknown as App[];
  const hay = (a: App) => { const u = one(a.users); return [a.business_name, a.position, a.phone, a.area, u?.name, u?.email].filter(Boolean).join(" ").toLowerCase(); };
  const inKind = all.filter((a) => (!kind || a.kind === kind) && (!q || hay(a).includes(q)));
  // Open applications: the ones waiting longest come first.
  const open = inKind.filter((a) => !CLOSED.includes(a.stage)).sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  const closed = inKind.filter((a) => CLOSED.includes(a.stage));
  const rows = showClosed ? closed : open;
  // Short-lived links to the CAC certificates of open partner applications (service role, admin pages only).
  const docs = new Map<string, string | null>();
  await Promise.all(open.filter((a) => a.cac_document).map(async (a) => { docs.set(a.id, await signedDocumentUrl(a.cac_document!)); }));

  const href = (k?: string, s?: string) => { const parts = [k && `k=${k}`, s && `s=${s}`, q && `q=${encodeURIComponent(q)}`].filter(Boolean); return `/admin/applications${parts.length ? `?${parts.join("&")}` : ""}`; };
  const now = clock();
  const days = (iso: string) => Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;
  const kc = (k: string) => all.filter((a) => a.kind === k && !CLOSED.includes(a.stage)).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <form action="/admin/applications" role="search" className="flex gap-2">
          {kind && <input type="hidden" name="k" value={kind} />}{showClosed && <input type="hidden" name="s" value="closed" />}
          <input name="q" defaultValue={q} type="search" placeholder="Search name, business, phone, email or area" aria-label="Search applications" className="min-h-11 min-w-0 flex-1 rounded-input border border-border bg-surface px-3 text-sm sm:max-w-md" />
          <button className="min-h-11 rounded-input bg-primary px-4 text-sm font-bold text-white">Search</button>
        </form>
        <div role="tablist" aria-label="Application state" className="chip-row">
          <Link role="tab" aria-selected={!showClosed} href={href(kind)} className={chip(!showClosed)}>Open · {open.length}</Link>
          <Link role="tab" aria-selected={showClosed} href={href(kind, "closed")} className={chip(showClosed)}>Closed · {closed.length}</Link>
        </div>
        <div role="tablist" aria-label="Application type" className="chip-row">
          <Link role="tab" aria-selected={!kind} href={href(undefined, showClosed ? "closed" : undefined)} className={chip(!kind)}>All types</Link>
          <Link role="tab" aria-selected={kind === "partner"} href={href("partner", showClosed ? "closed" : undefined)} className={chip(kind === "partner")}>Car wash partners · {kc("partner")}</Link>
          <Link role="tab" aria-selected={kind === "staff"} href={href("staff", showClosed ? "closed" : undefined)} className={chip(kind === "staff")}>Staff · {kc("staff")}</Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-card bg-surface p-6 text-muted">{q ? `Nothing matches “${q}”.` : showClosed ? "No closed applications yet." : "No open applications. New ones appear here as people apply."}</p>
      ) : (
        <ul className="stagger grid gap-4 xl:grid-cols-2">
          {rows.map((a) => {
            const u = one(a.users);
            const isClosed = CLOSED.includes(a.stage);
            const next = isClosed ? null : nextApplicationStage(a.kind, a.stage);
            const noDoc = a.kind === "partner" && !a.cac_document && !isClosed;
            return (
              <li key={a.id} className={`flex flex-col gap-4 rounded-2xl border bg-surface p-4 sm:p-5 ${a.stage === "rejected" ? "border-border opacity-80" : "border-border"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold">{a.kind === "partner" ? a.business_name : a.position}</h3>
                    <p className="text-sm text-text-2">{a.kind === "partner" ? "Car wash partner" : "Staff"} · {u?.name || "Applicant"}</p>
                  </div>
                  <span className="flex flex-col items-end gap-1 text-xs text-muted" title={formatWhen(a.created_at)}>
                    <span>Applied {timeAgo(a.created_at)}</span>
                    {!isClosed && days(a.updated_at) >= 3 && <span className={`rounded-full px-2 py-0.5 font-bold ${days(a.updated_at) >= 7 ? "bg-danger-bg text-danger" : "bg-warning-bg text-warning"}`}>Waiting {days(a.updated_at)} days</span>}
                  </span>
                </div>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-0 text-sm text-text-2">
                  {a.phone && <a href={`tel:${a.phone}`} className="-my-2 flex min-h-11 items-center font-semibold text-primary">{a.phone}</a>}
                  {u?.email && <span className="break-all">{u.email}</span>}
                  {a.area && <span>{a.area}</span>}
                </p>
                {a.stage === "rejected"
                  ? <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">Rejected{a.rejection_reason ? `: ${a.rejection_reason}` : ""}</p>
                  : <Pipeline kind={a.kind} stage={a.stage} />}
                {a.note && <p className="rounded-lg bg-bg p-3 text-sm text-text-2">“{a.note}”</p>}
                {a.kind === "partner" && (
                  <div className="space-y-1 rounded-input bg-bg p-3 text-[13px] text-text-2">
                    <p><span className="text-muted">Registered name:</span> <strong>{a.business_name}</strong> · <span className="text-muted">number ends</span> <strong>{a.cac_last4 ?? "—"}</strong></p>
                    {a.cac_document
                      ? (docs.get(a.id)
                          ? <a href={docs.get(a.id)!} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-primary">View the CAC certificate ↗ <span className="ml-1 text-xs font-normal text-muted">(link works for 10 minutes)</span></a>
                          : !isClosed ? <p className="text-warning">The certificate is on file but its link could not be made. Reload to try again.</p> : <p className="text-muted">Certificate on file.</p>)
                      : <p className={noDoc ? "font-semibold text-danger" : "text-muted"}>{noDoc ? "No CAC certificate on file. This application can't be approved: reject it and ask them to re-apply." : "No certificate on file."}</p>}
                    {!isClosed && <a href="https://search.cac.gov.ng/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-primary">Open the CAC register ↗</a>}
                  </div>
                )}
                {!isClosed && <div className="border-t border-bg-admin pt-4"><ApplicationButtons id={a.id} next={next} nextLabel={next ? NEXT_LABEL[next] ?? "Next stage" : ""} final={next === "approved" || next === "hired"} /></div>}
                {isClosed && a.stage !== "rejected" && <p className="text-sm font-bold text-primary">{STAGE_LABEL[a.stage]}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ApplicationsPage(props: PageProps<"/admin/applications">) {
  return <Suspense fallback={<CleanLoader />}><Applications searchParams={props.searchParams} /></Suspense>;
}

import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import { timeAgo } from "@/lib/time";
import { CleanLoader } from "@/components/shell/CleanLoader";

const SVC: { id: string; label: string; dot: string }[] = [
  { id: "cleaning", label: "House cleaning", dot: "bg-primary" }, { id: "laundry", label: "Laundry", dot: "bg-[#6A3FA0]" }, { id: "carwash", label: "Car wash", dot: "bg-carwash" },
];
const ROLE: Record<string, string> = { super_admin: "Main admin", finance: "Finance", support: "Support", operations: "Operations" };
const initials = (n: string) => n.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";
const card = "flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]";

interface P { id: string; display_name: string; slug: string; type: string; service: string; areas: string[] | null; accepting_jobs: boolean; plan: string; created_at: string }

async function Staff({ searchParams }: { searchParams: PageProps<"/admin/staff">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getSessionUser();
  const [{ data: provs }, { data: admins }] = await Promise.all([
    supabase.from("providers").select("id, display_name, slug, type, service, areas, accepting_jobs, plan, created_at").eq("status", "approved").order("display_name"),
    supabase.from("users").select("id, name, email, admin_role, admin_pages, created_at").eq("role", "admin").order("created_at"),
  ]);
  const providers = (provs ?? []) as P[];
  const areaOf = (p: P) => (p.areas?.length ? p.areas : ["Unspecified"]);

  // Area × service matrix.
  const matrix = new Map<string, Record<string, number>>();
  for (const p of providers) for (const a of areaOf(p)) { const r = matrix.get(a) ?? {}; r[p.service] = (r[p.service] ?? 0) + 1; matrix.set(a, r); }
  const areas = [...matrix.entries()].map(([name, r]) => ({ name, r, n: Object.values(r).reduce((a, b) => a + b, 0) })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const maxN = Math.max(1, ...areas.map((a) => a.n));

  const area = typeof sp.area === "string" && matrix.has(sp.area) ? sp.area : undefined;
  const svc = SVC.find((s) => s.id === sp.svc)?.id;
  const list = providers.filter((p) => (!area || areaOf(p).includes(area)) && (!svc || p.service === svc));
  const href = (a?: string, s?: string) => `/admin/staff${a || s ? `?${[a && `area=${encodeURIComponent(a)}`, s && `svc=${s}`].filter(Boolean).join("&")}` : ""}`;
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;
  const tile = "flex flex-col gap-0.5 rounded-[14px] border border-border bg-surface p-3.5 sm:gap-1 sm:p-4";
  const open = providers.filter((p) => p.accepting_jobs).length;

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Summary" className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={tile}><span className="text-[13px] text-muted">Approved providers</span><span className="num text-[26px] font-extrabold">{providers.length}</span><span className="text-xs text-muted">{open} taking jobs now</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Areas covered</span><span className="num text-[26px] font-extrabold">{areas.filter((a) => a.name !== "Unspecified").length}</span><span className="text-xs text-muted">{areas[0] ? `Most: ${areas[0].name}` : "None yet"}</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Car wash partners</span><span className="num text-[26px] font-extrabold">{providers.filter((p) => p.service === "carwash").length}</span><span className="text-xs text-muted">Assigned by your team</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Employees</span><span className="num text-[26px] font-extrabold">{(admins ?? []).length}</span><span className="text-xs text-muted">Admin accounts</span></div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={card} aria-labelledby="cov-h">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="cov-h" className="text-lg font-bold">Coverage by area</h2>
              <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-2">{SVC.map((s) => <span key={s.id} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${s.dot}`} />{s.label}</span>)}</span>
            </div>
            {areas.length === 0 ? <p className="text-sm text-muted">No approved providers yet.</p> : (
              <ul className="flex flex-col">
                {areas.map((a) => (
                  <li key={a.name} className="border-b border-bg-admin last:border-0">
                    <Link href={href(a.name === area ? undefined : a.name, svc)} aria-current={a.name === area ? "true" : undefined} className={`tap -mx-2 flex flex-col gap-1.5 rounded-xl px-2 py-3 hover:bg-bg ${a.name === area ? "bg-primary-tint" : ""}`}>
                      <span className="flex items-baseline justify-between gap-2"><span className="font-semibold">{a.name}</span><span className="num text-sm text-text-2">{a.n} provider{a.n === 1 ? "" : "s"}</span></span>
                      <span aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-bg-admin" style={{ width: `${Math.max(8, Math.round((a.n / maxN) * 100))}%` }}>
                        {SVC.map((s) => a.r[s.id] ? <span key={s.id} className={`bar-fill block h-full ${s.dot}`} style={{ width: `${(a.r[s.id] / a.n) * 100}%` }} /> : null)}
                      </span>
                      <span className="flex flex-wrap gap-x-3 text-xs text-muted">{SVC.filter((s) => a.r[s.id]).map((s) => <span key={s.id}>{a.r[s.id]} {s.label.toLowerCase()}</span>)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted">A provider who serves several areas is counted in each. The map will come once locations are recorded.</p>
          </section>

          <section className={card} aria-labelledby="dir-h">
            <h2 id="dir-h" className="text-lg font-bold">Service providers{area ? ` in ${area}` : ""} <span className="text-sm font-medium text-muted">· {list.length}</span></h2>
            <div role="tablist" aria-label="Service" className="chip-row">
              <Link role="tab" aria-selected={!svc} href={href(area)} className={chip(!svc)}>All services</Link>
              {SVC.map((s) => <Link key={s.id} role="tab" aria-selected={svc === s.id} href={href(area, s.id)} className={chip(svc === s.id)}>{s.label}</Link>)}
              {area && <Link href={href(undefined, svc)} className={`${chip(false)} text-primary`}>✕ {area}</Link>}
            </div>
            {list.length === 0 ? <p className="rounded-xl bg-bg p-5 text-sm text-muted">No providers match.</p> : (
              <ul className="flex flex-col">
                {list.map((p) => {
                  const s = SVC.find((x) => x.id === p.service);
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-bg-admin py-3 last:border-0">
                      <span className="flex min-w-0 flex-col">
                        <Link href={`/p/${p.slug}`} className="flex min-h-11 flex-wrap items-center gap-2 font-bold hover:text-primary">{p.display_name}{p.plan === "vip" && <span className="rounded-md bg-vip-bg px-1.5 py-0.5 text-[11px] font-extrabold text-vip">VIP</span>}</Link>
                        <span className="text-[13px] text-text-2"><span className="inline-flex items-center gap-1.5"><span className={`size-2 rounded-full ${s?.dot ?? "bg-muted"}`} />{s?.label ?? p.service}</span> · {p.type === "business" ? "Shop" : "Individual"} · {areaOf(p).join(", ")}</span>
                      </span>
                      <span className="flex items-center gap-3 text-xs">
                        <span className={`rounded-full px-2.5 py-1 font-bold ${p.accepting_jobs ? "bg-primary-tint text-primary" : "bg-bg-admin text-muted"}`}>{p.accepting_jobs ? "Taking jobs" : "Paused"}</span>
                        <span className="text-muted">Joined {timeAgo(p.created_at)}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className={`${card} xl:sticky xl:top-6`} aria-labelledby="emp-h">
          <h2 id="emp-h" className="text-lg font-bold">Employees <span className="text-sm font-medium text-muted">· {(admins ?? []).length}</span></h2>
          <ul className="flex flex-col">
            {(admins ?? []).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-bg-admin py-3 last:border-0">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-sm font-extrabold text-primary">{initials(a.name || a.email || "?")}</span>
                <span className="flex min-w-0 flex-[1_1_14rem] flex-col">
                  <span className="flex flex-wrap items-center gap-2 font-bold">{a.name || "Unnamed"}{a.id === me?.id && <span className="rounded-md bg-bg-admin px-1.5 py-0.5 text-[11px] font-bold text-text-2">You</span>}</span>
                  <span className="break-words text-[13px] text-muted">{a.email}</span>
                </span>
                <span className="shrink-0 rounded-full bg-bg px-2.5 py-1 text-xs font-bold text-text-2 max-sm:ml-[52px]">{a.admin_pages ? "Employee" : ROLE[a.admin_role ?? "super_admin"] ?? String(a.admin_role).replace(/_/g, " ")}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Where staff work isn&apos;t recorded yet, so employees aren&apos;t on the area chart.</p>
        </section>
      </div>
    </div>
  );
}

export default function StaffPage(props: PageProps<"/admin/staff">) {
  return <Suspense fallback={<CleanLoader />}><Staff searchParams={props.searchParams} /></Suspense>;
}

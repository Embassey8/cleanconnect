import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatWhen, timeAgo } from "@/lib/time";
import { CleanLoader } from "@/components/shell/CleanLoader";

const ROLES: { id: string; label: string; cls: string }[] = [
  { id: "customer", label: "Customers", cls: "bg-bg-admin text-text-2" }, { id: "provider", label: "Providers", cls: "bg-primary-tint text-primary" },
  { id: "partner", label: "Car wash partners", cls: "bg-carwash-bg text-carwash" }, { id: "admin", label: "Admins", cls: "bg-vip-bg text-vip" },
];
const PAGE = 50;
const clock = () => Date.now();
const initials = (n: string) => n.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";
const card = "flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]";
const lagosDay = (ms: number) => new Date(ms + 3600_000).toISOString().slice(0, 10); // Lagos is UTC+1, no DST

type SignIn = { user_id: string; name: string | null; email: string | null; role: string; last_sign_in_at: string };

function SignIns({ signIns }: { signIns: SignIn[] | null }) {
  const note = <p className="text-sm text-muted">Failed attempts and lockouts need the auth provider&apos;s logs and aren&apos;t wired up yet.</p>;
  if (signIns === null) return <p className="text-sm text-muted">Login history isn&apos;t available yet. It needs the latest database update. Failed attempts and lockouts need the auth provider&apos;s logs.</p>;
  return (
    <>
      <section className={card} aria-labelledby="si-h">
        <h2 id="si-h" className="text-lg font-extrabold">Recent sign-ins <span className="text-sm font-semibold text-muted">· last {signIns.length}</span></h2>
        {signIns.length === 0 ? <p className="text-sm text-muted">Nobody has signed in yet.</p> : (
          <ul>
            {signIns.map((u) => {
              const r = ROLES.find((x) => x.id === u.role);
              return (
                <li key={u.user_id} className="flex items-center gap-3 border-b border-bg-admin py-3 last:border-0">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-admin text-sm font-extrabold text-text-2">{initials(u.name || u.email || "?")}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-bold">{u.name || "Unnamed"}</span>
                    <span className="truncate text-[13px] text-text-2">{r?.label.replace(/s$/, "") ?? u.role}</span>
                  </span>
                  <span className="shrink-0 text-right text-[13px]"><span className="block font-semibold">{timeAgo(u.last_sign_in_at)}</span><span className="block text-xs text-muted">{formatWhen(u.last_sign_in_at)}</span></span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {note}
    </>
  );
}

async function Users({ searchParams }: { searchParams: PageProps<"/admin/registrations">["searchParams"] }) {
  await connection(); // "today" and the last-14-days chart read the clock
  const sp = await searchParams;
  const role = ROLES.find((r) => r.id === sp.role)?.id;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()*]/g, " ").slice(0, 60) : "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const supabase = await createClient();
  const now = clock();
  const since = new Date(now - 14 * 86_400_000).toISOString();

  let list = supabase.from("users").select("id, name, email, phone, role, admin_role, admin_pages, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (role) list = list.eq("role", role);
  if (q) list = list.or(`name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  const [{ data: rows, count }, { data: recent }, { data: roleRows }] = await Promise.all([
    list,
    supabase.from("users").select("created_at").gte("created_at", since),
    supabase.from("users").select("role"),
  ]);
  const { data: signIns, error: signInsError } = await supabase.rpc("admin_recent_sign_ins", { p_limit: 30 });
  const everyone = roleRows ?? [];
  const byRole = (id: string) => everyone.filter((u) => u.role === id).length;
  const days = Array.from({ length: 14 }, (_, i) => lagosDay(now - (13 - i) * 86_400_000));
  const perDay = days.map((d) => (recent ?? []).filter((u) => lagosDay(new Date(u.created_at).getTime()) === d).length);
  const max = Math.max(1, ...perDay);
  const today = perDay[13]; const week = perDay.slice(7).reduce((a, b) => a + b, 0); const fortnight = perDay.reduce((a, b) => a + b, 0);
  const total = count ?? 0; const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (r?: string, p?: number) => { const parts = [r && `role=${r}`, q && `q=${encodeURIComponent(q)}`, p && p > 1 && `page=${p}`].filter(Boolean); return `/admin/registrations${parts.length ? `?${parts.join("&")}` : ""}`; };
  const chip = (on: boolean) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] ${on ? "bg-primary font-bold text-white" : "border border-border bg-surface"}`;
  const tile = "flex flex-col gap-1 rounded-[14px] border border-border bg-surface p-[18px]";

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Sign-up summary" className="stagger grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className={tile}><span className="text-[13px] text-muted">Total users</span><span className="num text-[26px] font-extrabold">{everyone.length}</span><span className="text-xs text-muted">{byRole("customer")} customers · {byRole("provider") + byRole("partner")} providers</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Joined today</span><span className="num text-[26px] font-extrabold">{today}</span><span className="text-xs text-muted">Lagos time</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Last 7 days</span><span className="num text-[26px] font-extrabold">{week}</span><span className="text-xs text-muted">New sign-ups</span></div>
        <div className={tile}><span className="text-[13px] text-muted">Last 14 days</span><span className="num text-[26px] font-extrabold">{fortnight}</span><span className="text-xs text-muted">{fortnight > 0 ? `About ${(fortnight / 14).toFixed(1)} a day` : "Quiet fortnight"}</span></div>
      </section>

      <section className={card} aria-labelledby="chart-h">
        <h2 id="chart-h" className="text-lg font-bold">Sign-ups, last 14 days</h2>
        <div role="img" aria-label={`Sign-ups per day: ${days.map((d, i) => `${d} ${perDay[i]}`).join(", ")}`} className="grid h-28 grid-cols-14 items-end gap-1.5" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
          {perDay.map((n, i) => (
            <div key={days[i]} title={`${days[i]}: ${n} sign-up${n === 1 ? "" : "s"}`} className="relative flex h-full items-end">
              {n > 0 && <span className="num absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] font-bold text-primary">{n}</span>}
              <span className={`bar-grow w-full rounded-t ${i === 13 ? "bg-primary" : "bg-[#a8d5c6]"}`} style={{ height: `${(n / max) * 85}%`, minHeight: n > 0 ? 4 : 2, opacity: n > 0 ? 1 : 0.4 }} />
            </div>
          ))}
        </div>
        <div className="grid text-center text-[11px] text-muted" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>{days.map((d, i) => <span key={d} className={i === 13 ? "font-bold text-ink" : ""}>{i % 2 === 1 || i === 13 ? d.slice(8) : ""}</span>)}</div>
      </section>

      <section className={card} aria-labelledby="users-h">
        <h2 id="users-h" className="text-lg font-bold">All users <span className="text-sm font-medium text-muted">· {total}</span></h2>
        <form action="/admin/registrations" role="search" className="flex gap-2">
          {role && <input type="hidden" name="role" value={role} />}
          <input name="q" defaultValue={q} type="search" placeholder="Name, email or phone" aria-label="Search users" className="min-h-11 min-w-0 flex-1 rounded-input border border-border bg-surface px-3 text-sm" />
          <button className="min-h-11 rounded-input bg-primary px-4 text-sm font-bold text-white">Search</button>
        </form>
        <div role="tablist" aria-label="Role" className="chip-row">
          <Link role="tab" aria-selected={!role} href={href(undefined)} className={chip(!role)}>All · {everyone.length}</Link>
          {ROLES.map((r) => <Link key={r.id} role="tab" aria-selected={role === r.id} href={href(r.id)} className={chip(role === r.id)}>{r.label} · {byRole(r.id)}</Link>)}
        </div>
        {(rows ?? []).length === 0 ? <p className="rounded-xl bg-bg p-5 text-sm text-muted">{q ? `No users match “${q}”.` : "No users in this group yet."}</p> : (
          <ul className="flex flex-col">
            {(rows ?? []).map((u) => {
              const r = ROLES.find((x) => x.id === u.role);
              return (
                <li key={u.id} className="flex flex-wrap items-center gap-3 border-b border-bg-admin py-3 last:border-0">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-admin text-sm font-extrabold text-text-2">{initials(u.name || u.email || "?")}</span>
                  <span className="flex min-w-0 flex-1 basis-0 flex-col sm:basis-48">
                    <span className="truncate font-bold">{u.name || "Unnamed"}</span>
                    <span className="truncate text-[13px] text-text-2">{u.email ?? "No email"}{u.phone ? ` · ${u.phone}` : ""}</span>
                  </span>
                  <span className="flex items-center gap-3 text-xs max-sm:basis-full max-sm:pl-[52px]">
                    <span className={`rounded-full px-2.5 py-1 font-bold first-letter:uppercase ${r?.cls ?? "bg-bg-admin"}`}>{u.role === "admin" ? (u.admin_pages ? "employee" : u.admin_role ?? "super_admin").replace(/_/g, " ") : r?.label.replace(/s$/, "") ?? u.role}</span>
                    <span className="text-muted sm:w-20 sm:text-right" title={formatWhen(u.created_at)}>{timeAgo(u.created_at)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
            {page > 1 ? <Link href={href(role, page - 1)} className="tap flex min-h-11 items-center font-semibold text-primary">← Newer</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link href={href(role, page + 1)} className="tap flex min-h-11 items-center font-semibold text-primary">Older →</Link> : <span />}
          </nav>
        )}
      </section>
      <SignIns signIns={signInsError ? null : (signIns as SignIn[] | null) ?? []} />
    </div>
  );
}

export default function Registrations(props: PageProps<"/admin/registrations">) {
  return <Suspense fallback={<CleanLoader />}><Users searchParams={props.searchParams} /></Suspense>;
}

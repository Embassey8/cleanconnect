import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CleanLoader } from "@/components/shell/CleanLoader";
import { Employee, NewEmployee } from "./Forms";

async function Team() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("users").select("id, name, email, admin_pages").eq("role", "admin").not("admin_pages", "is", null).order("created_at");
  const people = data ?? [];
  return (
    <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
      <NewEmployee />
      <div className="flex min-w-0 flex-col gap-5">
        {error ? <p className="rounded-2xl bg-danger-bg p-4 text-sm text-danger">Couldn&apos;t load employees.</p>
          : people.length === 0 ? <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-text-2">No employees yet. Add one with the form.</p>
          : people.map((p) => <Employee key={p.id} id={p.id} name={p.name} email={p.email ?? ""} pages={(p.admin_pages as string[]) ?? []} />)}
      </div>
    </div>
  );
}

export default function AdminTeam() {
  return <Suspense fallback={<CleanLoader />}><Team /></Suspense>;
}

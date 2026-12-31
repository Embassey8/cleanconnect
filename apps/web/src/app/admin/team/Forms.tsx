"use client";

import { useActionState, useState } from "react";
import { ADMIN_PAGES, MIN_STAFF_PASSWORD } from "@cleanconnect/shared";
import { Field, Result, primaryBtn, quietBtn } from "@/components/admin/Fields";
import { createEmployee, removeEmployee, resetPassword, saveAccess, type FormState } from "./actions";

const card = "flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]";
const generate = () => {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = () => [...crypto.getRandomValues(new Uint32Array(14))].map((n) => chars[n % chars.length]).join("");
  let pw = pick();
  while (!/\d/.test(pw) || !/[a-z]/i.test(pw)) pw = pick();
  return pw;
};

function Pages({ ticked }: { ticked: string[] }) {
  // Controlled, so ticks survive the form reset React performs after an action.
  const [on, setOn] = useState(ticked);
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">Pages they can see</legend>
      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4">
        {ADMIN_PAGES.map((p) => (
          <label key={p.key} className="flex min-h-11 items-center gap-3 py-1">
            <input type="checkbox" name="page" value={p.key} checked={on.includes(p.key)} onChange={(e) => setOn(e.target.checked ? [...on, p.key] : on.filter((k) => k !== p.key))} className="size-5 shrink-0 accent-primary" />
            <span className="min-w-0"><span className="block text-sm font-semibold">{p.label}</span><span className="block text-xs text-muted max-sm:hidden">{p.hint}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A visible password box with a generator, so the admin can copy it to the employee. */
function NewPassword({ label }: { label: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1 basis-56"><Field label={label} name="password" type="text" autoComplete="off" required minLength={MIN_STAFF_PASSWORD} value={value} onChange={(e) => setValue(e.target.value)} /></div>
      <button type="button" className={quietBtn} onClick={() => setValue(generate())}>Generate</button>
    </div>
  );
}

export function NewEmployee() {
  const [state, action, pending] = useActionState<FormState, FormData>(createEmployee, {});
  return (
    <form action={action} className={card} aria-labelledby="new-h">
      <h2 id="new-h" className="text-lg font-bold">Add an employee</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" name="name" required autoComplete="off" />
        <Field label="Email" name="email" type="email" required autoComplete="off" />
      </div>
      <NewPassword label="Password" />
      <p className="text-[13px] text-muted">Copy the password before you create the login. It can&apos;t be shown again.</p>
      <Pages ticked={[]} />
      <Result state={state} />
      <button className={`${primaryBtn} self-start`} disabled={pending}>{pending ? "Creating…" : "Create employee login"}</button>
    </form>
  );
}

export function Employee({ id, name, email, pages }: { id: string; name: string; email: string; pages: string[] }) {
  const [access, saveAction, saving] = useActionState<FormState, FormData>(saveAccess, {});
  const [pw, pwAction, changing] = useActionState<FormState, FormData>(resetPassword, {});
  const [gone, removeAction, removing] = useActionState<FormState, FormData>(removeEmployee, {});
  return (
    <section className={card} aria-label={name || email}>
      <div className="min-w-0"><h2 className="truncate text-lg font-bold">{name || "Employee"}</h2><p className="truncate text-sm text-muted">{email} · {pages.length} of {ADMIN_PAGES.length} pages</p></div>
      <details className="rounded-input border border-border">
        <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold">Pages they can see</summary>
        <form action={saveAction} className="flex flex-col gap-3 border-t border-border p-3">
          <input type="hidden" name="id" value={id} />
          <Pages ticked={pages} />
          <Result state={access} />
          <button className={`${primaryBtn} self-start`} disabled={saving}>{saving ? "Saving…" : "Save access"}</button>
        </form>
      </details>
      <details className="rounded-input border border-border">
        <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold">Change password</summary>
        <form action={pwAction} className="flex flex-col gap-3 border-t border-border p-3">
          <input type="hidden" name="id" value={id} />
          <NewPassword label="New password" />
          <Result state={pw} />
          <button className={`${primaryBtn} self-start`} disabled={changing}>{changing ? "Changing…" : "Set new password"}</button>
        </form>
      </details>
      <form action={removeAction} onSubmit={(e) => { if (!confirm(`Remove ${name || email}? They will no longer be able to sign in.`)) e.preventDefault(); }} className="flex flex-col gap-2">
        <input type="hidden" name="id" value={id} />
        <Result state={gone} />
        <button className={`${quietBtn} self-start text-danger`} disabled={removing}>{removing ? "Removing…" : "Remove employee"}</button>
      </form>
    </section>
  );
}

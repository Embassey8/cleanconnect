"use client";

import { useActionState } from "react";
import { MIN_STAFF_PASSWORD } from "@cleanconnect/shared";
import { Field, Result, primaryBtn } from "@/components/admin/Fields";
import { changeMyPassword, type FormState } from "./actions";

export default function MyPassword() {
  const [state, action, pending] = useActionState<FormState, FormData>(changeMyPassword, {});
  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-[22px]">
      <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
      <Field label="New password" name="next" type="password" autoComplete="new-password" required minLength={MIN_STAFF_PASSWORD} note={`At least ${MIN_STAFF_PASSWORD} characters, with a letter and a number.`} />
      <Field label="New password again" name="again" type="password" autoComplete="new-password" required />
      <Result state={state} />
      <button className={primaryBtn} disabled={pending}>{pending ? "Changing…" : "Change password"}</button>
    </form>
  );
}

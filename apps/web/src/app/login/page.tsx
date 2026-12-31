import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { googleEnabled } from "@/lib/auth/google";
import { signIn } from "./actions";

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next, confirmed, error } = await searchParams;
  const google = await googleEnabled();
  return (
    <div className="space-y-4">
      {confirmed === "1" && (
        <p role="status" className="mx-auto w-full max-w-sm rounded-input bg-primary-tint px-3 py-2 text-sm font-semibold text-primary">
          Email confirmed. Sign in to continue.
        </p>
      )}
      {error === "google" && (
        <p role="alert" className="mx-auto w-full max-w-sm rounded-input bg-danger-bg px-3 py-2 text-sm text-danger">
          Google sign-in didn&apos;t finish. Please try again.
        </p>
      )}
      <AuthForm google={google} mode="login" action={signIn} next={typeof next === "string" ? next : undefined} />
    </div>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to book, track orders and manage your wallet."><Suspense><Form searchParams={props.searchParams} /></Suspense></AuthLayout>
  );
}

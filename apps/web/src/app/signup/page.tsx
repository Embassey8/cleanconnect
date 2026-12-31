import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { googleEnabled } from "@/lib/auth/google";
import { signUp } from "@/app/login/actions";

async function Form({ searchParams }: { searchParams: PageProps<"/signup">["searchParams"] }) {
  const { next } = await searchParams;
  const google = await googleEnabled();
  return <AuthForm google={google} mode="signup" action={signUp} next={typeof next === "string" ? next : undefined} />;
}

export default function SignupPage(props: PageProps<"/signup">) {
  return (
    <AuthLayout title="Join CleanConnect" subtitle="Book verified cleaners, laundry shops and car wash, all from one wallet."><Suspense><Form searchParams={props.searchParams} /></Suspense></AuthLayout>
  );
}

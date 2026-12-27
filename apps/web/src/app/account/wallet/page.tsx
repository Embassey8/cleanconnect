import { Suspense } from "react";
import Link from "next/link";
import { WalletView } from "@/components/wallet/WalletView";
import { CleanLoader } from "@/components/shell/CleanLoader";

export default function WalletPage() {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
      <Link href="/account" className="tap text-sm font-semibold text-primary">← My account</Link>
      <h1 className="mb-6 mt-2 text-2xl font-extrabold">Wallet</h1>
      <Suspense fallback={<CleanLoader />}><WalletView /></Suspense>
    </main>
  );
}

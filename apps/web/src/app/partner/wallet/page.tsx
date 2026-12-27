import { Suspense } from "react";
import { WalletView } from "@/components/wallet/WalletView";
import { CleanLoader } from "@/components/shell/CleanLoader";

export default function PartnerWallet() {
  return (
    <div className="max-w-5xl">
      <h1 className="mb-6 text-2xl font-extrabold">Payouts</h1>
      <p className="mb-6 text-sm text-text-2">Completed jobs are set aside as &ldquo;on hold&rdquo; and released to your available balance every Friday.</p>
      <Suspense fallback={<CleanLoader />}><WalletView heldLabel="Paid out on Friday" /></Suspense>
    </div>
  );
}

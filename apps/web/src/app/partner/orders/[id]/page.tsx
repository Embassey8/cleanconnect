import { Suspense } from "react";
import { OrderView } from "@/components/orders/OrderView";

async function Inner({ params }: { params: PageProps<"/partner/orders/[id]">["params"] }) {
  const { id } = await params;
  return <OrderView id={id} viewer="provider" back={{ href: "/partner", label: "Jobs" }} />;
}

export default function PartnerOrderPage(props: PageProps<"/partner/orders/[id]">) {
  return (
    <div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}><Inner params={props.params} /></Suspense>
    </div>
  );
}

import { PageGate } from "@/components/admin/PageGate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PageGate page="requests">{children}</PageGate>;
}

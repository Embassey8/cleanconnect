import { PageGate } from "@/components/admin/PageGate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PageGate page="registrations">{children}</PageGate>;
}

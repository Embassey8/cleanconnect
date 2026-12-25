import { STATUS_LABEL, providerStatusLabel, type OrderStatus } from "@cleanconnect/shared";

/** Status wording for staff: no "your approval" and no "your confirmation". */
export const adminLabel = (status: OrderStatus): string => (status === "requested" ? STATUS_LABEL.requested : providerStatusLabel(status, STATUS_LABEL[status]));

export function statusPill(status: OrderStatus): { text: string; cls: string } {
  const text = adminLabel(status);
  if (status === "completed") return { text, cls: "bg-primary-tint text-primary" };
  if (status === "disputed") return { text, cls: "bg-danger-bg text-danger" };
  if (["cancelled", "declined", "expired"].includes(status)) return { text, cls: "bg-bg-admin text-muted" };
  if (["out_for_delivery", "delivered", "en_route", "arrived", "assigned"].includes(status)) return { text, cls: "bg-carwash-bg text-carwash" };
  return { text, cls: "bg-warning-bg text-warning" };
}

export const ESCROW_PILL: Record<string, { text: string; cls: string }> = {
  unpaid: { text: "Unpaid", cls: "bg-bg-admin text-muted" },
  held: { text: "Held in escrow", cls: "bg-warning-bg text-warning" },
  released: { text: "Paid out", cls: "bg-primary-tint text-primary" },
  refunded: { text: "Refunded", cls: "bg-carwash-bg text-carwash" },
};

export type OrderGroup = "attention" | "active" | "completed" | "closed";
export const ORDER_GROUPS: { id: OrderGroup; label: string }[] = [
  { id: "attention", label: "Needs attention" }, { id: "active", label: "Active" }, { id: "completed", label: "Completed" }, { id: "closed", label: "Cancelled" },
];

/** Disputes and car wash requests nobody has picked up need an admin; everything else is just in flight. */
export function orderGroup(o: { service: string; status: OrderStatus }): OrderGroup {
  if (o.status === "disputed" || (o.service === "carwash" && o.status === "requested")) return "attention";
  if (o.status === "completed") return "completed";
  if (["cancelled", "declined", "expired"].includes(o.status)) return "closed";
  return "active";
}

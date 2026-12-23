import type { OrderService, OrderStatus } from "./orders";
import type { EscrowStatus } from "./wallet";

export type CustomerAction = "pay" | "approve" | "confirm";

export interface NextStep {
  /** One plain sentence telling the customer where the order is and what happens next. */
  text: string;
  /** Set when the order is waiting on the customer. */
  action?: CustomerAction;
  /** Button label for the action. */
  actionLabel?: string;
}

const TEXT: Partial<Record<OrderStatus, string>> = {
  requested: "Waiting for the provider to accept. You're refunded in full if they can't.",
  assigning: "We're finding a partner for you.",
  assigned: "A partner has been assigned to your car.",
  en_route: "Your partner is on the way.",
  arrived: "Your partner has arrived.",
  condition_checked: "Your car's condition has been checked.",
  washing: "Your car is being washed.",
  accepted: "Booked. The provider will start on the day.",
  upcoming: "Booked. The provider will start on the day.",
  in_progress: "The job is under way.",
  pickup_scheduled: "Pickup is scheduled.",
  received: "The shop has your items and is counting them.",
  cleaning: "Your clothes are being cleaned.",
  ironing: "Your clothes are being ironed.",
  ready: "Your order is ready. Delivery is next.",
  out_for_delivery: "On its way to you.",
  disputed: "You reported a problem. CleanConnect support is reviewing it.",
};

/**
 * What the customer should know, and do, for an order in this state. Terminal states other than
 * "disputed" return null (the order page explains those).
 */
export function nextStep(service: OrderService, status: OrderStatus, escrow: EscrowStatus): NextStep | null {
  if (["completed", "cancelled", "declined", "expired"].includes(status)) return null;
  // Same rule the order page uses: car wash is only charged once a partner is assigned.
  const canPay = escrow === "unpaid" && (service === "carwash" ? status === "assigning" : ["requested", "accepted"].includes(status));
  if (canPay) return { text: "Pay to confirm your booking. The provider can accept once you've paid.", action: "pay", actionLabel: "Pay now" };
  if (status === "awaiting_price_approval") {
    return { text: "The shop counted your items and the total changed. Approve it to continue.", action: "approve", actionLabel: "Review new total" };
  }
  if (["awaiting_confirmation", "delivered", "awaiting_signoff"].includes(status)) {
    return { text: "The job is done. Confirm it to release payment, or report a problem.", action: "confirm", actionLabel: "Confirm or report" };
  }
  const text = TEXT[status];
  return text ? { text } : null;
}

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

/** Status names written for the provider, where the customer-facing label would read wrongly ("your approval"). */
const PROVIDER_LABEL: Partial<Record<OrderStatus, string>> = {
  requested: "New request",
  awaiting_price_approval: "Waiting for the customer to approve",
  awaiting_confirmation: "Waiting for the customer to confirm",
  delivered: "Delivered, waiting for confirmation",
};
export const providerStatusLabel = (status: OrderStatus, customerLabel: string): string => PROVIDER_LABEL[status] ?? customerLabel;

export interface ProviderNext {
  text: string;
  /** "waiting" means the ball is in the customer's court; "you" means the provider has to act. */
  who: "you" | "waiting";
}

/** What the provider should do next on an order. Null for finished orders. */
export function providerNextStep(service: OrderService, status: OrderStatus, escrow: EscrowStatus, proposedTotal?: number | null): ProviderNext | null {
  if (["completed", "cancelled", "declined", "expired", "disputed"].includes(status)) return null;
  if (status === "requested") {
    return escrow === "held"
      ? { who: "you", text: "The customer has paid. Accept or decline this request before the timer runs out." }
      : { who: "waiting", text: "Waiting for the customer to pay. You can accept once their money is held in escrow." };
  }
  if (status === "awaiting_price_approval") {
    return { who: "waiting", text: proposedTotal ? `The customer is reviewing the new total of ₦${proposedTotal.toLocaleString("en-NG")}.` : "The customer is reviewing the new total." };
  }
  if (["awaiting_confirmation", "delivered", "awaiting_signoff"].includes(status)) {
    return { who: "waiting", text: "Waiting for the customer to confirm. Your payout is released once they do." };
  }
  if (service === "carwash") {
    const CW: Partial<Record<OrderStatus, string>> = {
      assigning: "This job is offered to you. Accept it or decline.",
      assigned: "Accepted. Tap \u201cI'm on my way\u201d when you set off.",
      en_route: "Tap \u201cI've arrived\u201d when you get there.",
      arrived: "Check the car's condition and take photos before you start.",
      condition_checked: "Start washing when you're ready.",
      washing: "Ask for sign-off when the wash is done.",
    };
    return CW[status] ? { who: "you", text: CW[status]! } : null;
  }
  if (service === "laundry" && status === "received") return { who: "you", text: "Count the items and confirm the price, then start cleaning." };
  if (status === "in_progress") return { who: "you", text: "Mark the job finished when the work is done." };
  if (["accepted", "upcoming", "pickup_scheduled"].includes(status)) return { who: "you", text: "Accepted. Move it forward when you start." };
  if (["cleaning", "ironing", "ready", "out_for_delivery"].includes(status)) return { who: "you", text: "Move the order forward as you finish each stage." };
  return null;
}

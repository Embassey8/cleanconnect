"use server";

import { revalidatePath } from "next/cache";
import { disputeReasonLabel, validateDispute, type OrderStatus } from "@cleanconnect/shared";
import { createClient } from "@/lib/supabase/server";
import { friendlyMoneyError } from "@/lib/money";

export async function advanceOrder(orderId: string, status: OrderStatus): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("advance_order", { p_order: orderId, p_status: status });
  if (error) return { error: error.message };
  revalidatePath("/account", "layout");
  revalidatePath("/provider", "layout");
  revalidatePath("/partner", "layout");
  return {};
}

/** Customer answers a new total proposed after the shop counted their items. */
export async function respondPriceChange(orderId: string, approve: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_price_change", { p_order: orderId, p_approve: approve });
  if (error) return { error: friendlyMoneyError(error.message) };
  revalidatePath("/account", "layout");
  revalidatePath("/provider", "layout");
  return {};
}

/**
 * Customer reports a problem: the order moves to "disputed" (money stays in escrow) and the reason
 * goes to support as a ticket linked to the order, so an admin can decide with the full story.
 */
export async function reportProblem(orderId: string, reason: string, details: string): Promise<{ error?: string; warning?: string }> {
  const invalid = validateDispute(reason, details);
  if (invalid) return { error: invalid };
  const supabase = await createClient();
  const { error } = await supabase.rpc("advance_order", { p_order: orderId, p_status: "disputed" });
  if (error) return { error: error.message };
  const label = disputeReasonLabel(reason) ?? "Problem";
  const { error: ticketError } = await supabase.rpc("create_ticket", {
    p_subject: `Dispute: ${label}`, p_body: `Reason: ${label}\n\n${details.trim()}`, p_category: "dispute", p_order: orderId,
  });
  revalidatePath("/account", "layout");
  revalidatePath("/admin", "layout");
  if (ticketError) return { warning: "Your report was recorded, but we couldn't attach your details. Please message support so we can help." };
  return {};
}

"use server";

import { revalidatePath } from "next/cache";
import { isMainAdmin, settingsProblem, type CarwashRate, type PlatformSettings } from "@cleanconnect/shared";
import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export interface FormState { error?: string; ok?: string }

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const me = await getSessionUser();
  if (!me || !isMainAdmin(me)) return { error: "Only the main admin can change settings." };
  // Blank is not zero: an emptied box must be rejected.
  const num = (k: string) => { const v = String(form.get(k) ?? "").trim(); return v === "" ? NaN : Number(v); };
  const s: PlatformSettings = {
    feePercent: num("feePercent"), serviceFee: num("serviceFee"), mobileBonus: num("mobileBonus"), autoConfirmHours: num("autoConfirmHours"),
    vipPrice: num("vipPrice"), vipPeriodDays: num("vipPeriodDays"), vipPayoutHours: num("vipPayoutHours"), standardPayoutHours: num("standardPayoutHours"),
    minFunding: num("minFunding"), maxFunding: num("maxFunding"), minWithdrawal: num("minWithdrawal"),
  };
  const rates: CarwashRate[] = form.getAll("rate").map(String).map((key) => {
    const [pkg, vehicle] = key.split("/");
    return { package: pkg, vehicle, customerPrice: num(`price:${key}`), partnerPayout: num(`payout:${key}`) };
  });
  const problem = settingsProblem(s, rates);
  if (problem) return { error: problem };

  // The signed-in user's own client, so the database rules apply.
  const supabase = await createClient();
  const money = await supabase.from("money_settings").update({
    commission_rate: Math.round(s.feePercent * 10) / 1000, auto_confirm_hours: s.autoConfirmHours, vip_price: s.vipPrice, vip_period_days: s.vipPeriodDays,
    vip_payout_eta_hours: s.vipPayoutHours, standard_payout_eta_hours: s.standardPayoutHours, min_funding: s.minFunding, max_funding: s.maxFunding, min_withdrawal: s.minWithdrawal,
  }).eq("id", true).select("id");
  if (money.error || !money.data?.length) return { error: "Nothing was saved. Check your access and try again." };
  const wash = await supabase.from("carwash_settings").update({ service_fee: s.serviceFee, mobile_bonus: s.mobileBonus }).not("service_fee", "is", null).select("service_fee");
  if (wash.error || !wash.data?.length) return { error: "Fees saved, but the car wash fees were not. Try again." };
  for (const r of rates) {
    const { data, error } = await supabase.from("carwash_rates").update({ customer_price: r.customerPrice, partner_payout: r.partnerPayout }).eq("package", r.package).eq("vehicle", r.vehicle).select("package");
    if (error || !data?.length) return { error: "Some car wash rates were not saved. Check them and save again." };
  }
  revalidatePath("/admin/settings");
  return { ok: "Settings saved. New orders use these values." };
}

import { describe, expect, it } from "vitest";
import { canSeeAdminPage, cleanAdminPages, isMainAdmin, passwordProblem, settingsProblem, type PlatformSettings } from "./access";

const main = { role: "admin" };
const staff = { role: "admin", adminPages: ["chat"] };

describe("admin access", () => {
  it("gives the main admin everything", () => {
    expect(isMainAdmin(main)).toBe(true);
    expect(canSeeAdminPage(main, "payouts")).toBe(true);
    expect(canSeeAdminPage(main, "main")).toBe(true);
  });
  it("limits an employee to ticked pages", () => {
    expect(canSeeAdminPage(staff, "chat")).toBe(true);
    expect(canSeeAdminPage(staff, "payouts")).toBe(false);
    expect(canSeeAdminPage(staff, "main")).toBe(false);
    expect(canSeeAdminPage({ role: "admin", adminPages: [] }, "overview")).toBe(false);
  });
  it("refuses non-admins", () => expect(canSeeAdminPage({ role: "customer" }, "chat")).toBe(false));
  it("drops unknown page keys", () => expect(cleanAdminPages(["chat", "settings", "chat", "nope"])).toEqual(["chat"]));
  it("checks passwords", () => {
    expect(passwordProblem("short1")).not.toBeNull();
    expect(passwordProblem("onlyletterslong")).not.toBeNull();
    expect(passwordProblem("long-enough-1")).toBeNull();
  });
});

describe("settings", () => {
  const ok: PlatformSettings = { feePercent: 15, serviceFee: 500, mobileBonus: 1000, autoConfirmHours: 48, vipPrice: 20000, vipPeriodDays: 30,
    vipPayoutHours: 24, standardPayoutHours: 72, minFunding: 100, maxFunding: 5000000, minWithdrawal: 1000 };
  it("accepts the defaults", () => expect(settingsProblem(ok, [])).toBeNull());
  it("accepts one decimal in the fee", () => expect(settingsProblem({ ...ok, feePercent: 12.5 }, [])).toBeNull());
  it("rejects bad values", () => {
    expect(settingsProblem({ ...ok, feePercent: 60 }, [])).not.toBeNull();
    expect(settingsProblem({ ...ok, vipPrice: 10.5 }, [])).not.toBeNull();
    expect(settingsProblem({ ...ok, minFunding: 10, maxFunding: 5 }, [])).not.toBeNull();
    expect(settingsProblem({ ...ok, serviceFee: NaN }, [])).not.toBeNull();
    expect(settingsProblem(ok, [{ package: "full", vehicle: "suv", customerPrice: 100, partnerPayout: 200 }])).not.toBeNull();
  });
});

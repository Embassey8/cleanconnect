import { describe, expect, it } from "vitest";
import { nextStep } from "./tracking";

describe("nextStep", () => {
  it("asks for payment on an unpaid cleaning request", () => {
    expect(nextStep("cleaning", "requested", "unpaid")?.action).toBe("pay");
  });
  it("does not ask for payment on a car wash until a partner is assigned", () => {
    expect(nextStep("carwash", "requested", "unpaid")?.action).toBeUndefined();
    expect(nextStep("carwash", "assigning", "unpaid")?.action).toBe("pay");
  });
  it("does not ask for payment once the money is held", () => {
    expect(nextStep("cleaning", "requested", "held")?.action).toBeUndefined();
  });
  it("flags a price change for approval", () => {
    expect(nextStep("laundry", "awaiting_price_approval", "held")?.action).toBe("approve");
  });
  it("asks the customer to confirm finished jobs in each service", () => {
    expect(nextStep("cleaning", "awaiting_confirmation", "held")?.action).toBe("confirm");
    expect(nextStep("laundry", "delivered", "held")?.action).toBe("confirm");
    expect(nextStep("carwash", "awaiting_signoff", "held")?.action).toBe("confirm");
  });
  it("explains disputes and stays quiet on finished orders", () => {
    expect(nextStep("cleaning", "disputed", "held")?.text).toMatch(/support/i);
    for (const s of ["completed", "cancelled", "declined", "expired"] as const) expect(nextStep("cleaning", s, "released")).toBeNull();
  });
  it("describes ordinary in-progress states without an action", () => {
    const n = nextStep("laundry", "ironing", "held");
    expect(n?.text).toMatch(/ironed/);
    expect(n?.action).toBeUndefined();
  });
});

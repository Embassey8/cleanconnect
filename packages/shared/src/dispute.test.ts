import { describe, expect, it } from "vitest";
import { DISPUTE_DETAILS_MAX, disputeReasonLabel, validateDispute } from "./dispute";

describe("validateDispute", () => {
  it("accepts a known reason with enough detail", () => {
    expect(validateDispute("quality", "The kitchen was not cleaned properly.")).toBeNull();
  });
  it("rejects an unknown reason", () => {
    expect(validateDispute("made_up", "Long enough details here.")).toMatch(/what went wrong/i);
  });
  it("rejects missing or too-short details, ignoring surrounding spaces", () => {
    expect(validateDispute("other", "")).not.toBeNull();
    expect(validateDispute("other", "   short   ")).not.toBeNull();
  });
  it("rejects overlong details", () => {
    expect(validateDispute("other", "x".repeat(DISPUTE_DETAILS_MAX + 1))).not.toBeNull();
  });
  it("looks up labels", () => {
    expect(disputeReasonLabel("no_show")).toBe("The provider didn't show up");
    expect(disputeReasonLabel("nope")).toBeUndefined();
  });
});

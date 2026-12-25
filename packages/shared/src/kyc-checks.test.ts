import { describe, expect, it } from "vitest";
import { missingChecks, approvalChecks } from "./kyc";

describe("approvalChecks", () => {
  it("follows the build brief, without the selfie", () => {
    expect(approvalChecks("business", "laundry")).toEqual(["cac"]);
    expect(approvalChecks("individual", "cleaning")).toEqual(["nin"]);
    expect(approvalChecks("individual", "laundry")).toEqual(["nin", "bvn"]);
  });
});

describe("missingChecks", () => {
  it("ignores checks that are not required", () => {
    const checks = [{ kind: "nin", status: "verified" }, { kind: "bvn", status: "pending" }];
    expect(missingChecks("individual", "cleaning", checks)).toEqual([]);
    expect(missingChecks("individual", "laundry", checks)).toEqual(["bvn"]);
  });
  it("counts a check that was never started as missing", () => {
    expect(missingChecks("business", "cleaning", [])).toEqual(["cac"]);
  });
});

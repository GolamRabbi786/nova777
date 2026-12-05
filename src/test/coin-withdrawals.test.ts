import { describe, expect, it } from "vitest";
import { isWithdrawalTransaction, withdrawalAmountError } from "@/lib/coin-withdrawals";

describe("virtual withdrawal request rules", () => {
  it("allows only one pending withdrawal", () => {
    expect(withdrawalAmountError(500, 1000, true)).toBe(
      "You already have a pending withdrawal request",
    );
    expect(withdrawalAmountError(500, 1000, false)).toBeNull();
  });
  it("cannot hold more than the available balance", () => {
    expect(withdrawalAmountError(1001, 1000, false)).toBe("Insufficient virtual coin balance");
    expect(withdrawalAmountError(1000, 1000, false)).toBeNull();
  });
  it("rejects invalid, zero, negative, and sub-cent amounts", () => {
    for (const value of [NaN, Infinity, 0, -500, 0.001])
      expect(withdrawalAmountError(value, 1000, false)).not.toBeNull();
    expect(withdrawalAmountError(0.5, 1000, false)).toBeNull();
    expect(withdrawalAmountError(0.29, 1000, false)).toBeNull();
  });
  it("includes holds and refunds only in withdrawal history", () => {
    expect(isWithdrawalTransaction("withdraw_request")).toBe(true);
    expect(isWithdrawalTransaction("withdraw_refund")).toBe(true);
    expect(isWithdrawalTransaction("topup")).toBe(false);
    expect(isWithdrawalTransaction("promo")).toBe(false);
  });
});

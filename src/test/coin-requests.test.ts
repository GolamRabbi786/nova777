import { describe, expect, it } from "vitest";
import { coinRequestAmountError } from "@/lib/coin-requests";

describe("virtual coin request rules", () => {
  it("allows only one pending request per player", () => {
    expect(coinRequestAmountError(500, 100, 25000, true)).toBe(
      "You already have a pending request",
    );
    expect(coinRequestAmountError(500, 100, 25000, false)).toBeNull();
  });

  it("keeps requested amounts inside the configured virtual coin limits", () => {
    expect(coinRequestAmountError(99, 100, 25000, false)).toBe(
      "Amount must be between 100 and 25000",
    );
    expect(coinRequestAmountError(25001, 100, 25000, false)).toBe(
      "Amount must be between 100 and 25000",
    );
    expect(coinRequestAmountError(100, 100, 25000, false)).toBeNull();
    expect(coinRequestAmountError(25000, 100, 25000, false)).toBeNull();
  });
});

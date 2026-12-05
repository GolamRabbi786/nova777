export function withdrawalAmountError(
  amount: number,
  balance: number,
  hasPending: boolean,
): string | null {
  if (hasPending) return "You already have a pending withdrawal request";
  if (!Number.isFinite(amount) || amount <= 0 || Math.abs(Math.round(amount * 100) - amount * 100) > 0.000001)
    return "Enter a valid amount with up to 2 decimal places";
  if (amount > balance) return "Insufficient virtual coin balance";
  return null;
}

export function isWithdrawalTransaction(kind: string): boolean {
  return kind === "withdraw_request" || kind === "withdraw_refund";
}

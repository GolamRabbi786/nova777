export const COIN_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type CoinRequestStatus = (typeof COIN_REQUEST_STATUSES)[number];

export function coinRequestAmountError(
  amount: number,
  min: number,
  max: number,
  hasPending: boolean,
): string | null {
  if (hasPending) return "You already have a pending request";
  if (!Number.isFinite(amount) || amount <= 0) return "Enter a valid coin amount";
  if (amount < min || amount > max) return `Amount must be between ${min} and ${max}`;
  return null;
}

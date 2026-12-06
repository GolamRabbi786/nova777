import type { Tables } from "@/integrations/supabase/types";
export type PlayRow = Tables<"game_plays">;
export type CoinRow = Tables<"coin_transactions">;
export const transactionLabels: Record<string, string> = {
  welcome: "Welcome bonus",
  topup: "Free coin deposit",
  checkin: "Daily bonus",
  promo: "Promo code",
  request: "Approved coin deposit",
  admin: "Admin adjustment",
  withdraw_request: "Withdrawal hold",
  withdraw_refund: "Withdrawal refund",
};
export function gameSummaries(rows: PlayRow[]) {
  const groups = new Map<
    string,
    {
      key: string;
      title: string;
      provider: string;
      thumbnail: string | null;
      type: string;
      launches: number;
      players: Set<string>;
      last: string;
      rounds: null;
      win: null;
      loss: null;
      turnover: null;
    }
  >();
  for (const row of rows) {
    const key =
      row.game_key ?? (row.game_id == null ? `${row.provider}:${row.title}` : String(row.game_id));
    let game = groups.get(key);
    if (!game) {
      game = {
        key,
        title: row.title,
        provider: row.provider,
        thumbnail: row.thumbnail,
        type: row.game_type,
        launches: 0,
        players: new Set(),
        last: row.created_at,
        rounds: null,
        win: null,
        loss: null,
        turnover: null,
      };
      groups.set(key, game);
    }
    game.launches++;
    game.players.add(row.user_id);
    if (row.created_at > game.last) game.last = row.created_at;
  }
  return [...groups.values()].sort(
    (a, b) => b.launches - a.launches || b.last.localeCompare(a.last),
  );
}
export function coinTotals(rows: CoinRow[]) {
  let credited = 0,
    debited = 0,
    deposits = 0,
    holds = 0,
    refunds = 0;
  for (const row of rows) {
    const amount = Number(row.amount);
    if (amount > 0) credited += amount;
    if (amount < 0) debited += -amount;
    if (row.kind === "topup" || row.kind === "request") deposits += amount;
    if (row.kind === "withdraw_request") holds += Math.abs(amount);
    if (row.kind === "withdraw_refund") refunds += amount;
  }
  return {
    credited,
    debited,
    deposits,
    holds,
    refunds,
    net: credited - debited,
    movement: credited + debited,
  };
}
export function transactionInTab(row: CoinRow, tab: string) {
  if (tab === "all") return true;
  if (tab === "topup") return row.kind === "topup" || row.kind === "request";
  if (tab === "withdraw") return row.kind === "withdraw_request" || row.kind === "withdraw_refund";
  return ["welcome", "checkin", "promo"].includes(row.kind);
}
export function periodStart(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days + 1);
  return date.toISOString();
}

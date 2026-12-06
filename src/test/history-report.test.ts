import { describe, it, expect } from "vitest";
import {
  coinTotals,
  gameSummaries,
  transactionInTab,
  type PlayRow,
  type CoinRow,
} from "@/lib/history-report";
const play = (key: string, user: string): PlayRow => ({
  id: `${key}-${user}`,
  game_id: null,
  game_key: key,
  user_id: user,
  title: "Game",
  provider: "Provider",
  game_type: "slot",
  thumbnail: null,
  created_at: "2026-12-05T01:00:00Z",
});
const coin = (kind: string, amount: number): CoinRow => ({
  id: kind,
  user_id: "user",
  kind,
  amount,
  balance_after: 1000,
  note: null,
  created_at: "2026-12-05T01:00:00Z",
});
describe("history reporting", () => {
  it("counts launches separately for each provider game key", () => {
    const groups = gameSummaries([
      play("a:7", "u1"),
      play("a:7", "u1"),
      play("a:7", "u2"),
      play("b:7", "u1"),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.launches).toBe(3);
    expect(groups[0]?.players.size).toBe(2);
    expect(groups[1]?.launches).toBe(1);
  });
  it("does not invent demo rounds, win, loss or wagering turnover", () => {
    const game = gameSummaries([play("7", "u1")])[0];
    expect(game?.rounds).toBeNull();
    expect(game?.win).toBeNull();
    expect(game?.loss).toBeNull();
    expect(game?.turnover).toBeNull();
  });
  it("reports held coins and full refunds without treating them as cash payouts", () => {
    expect(
      coinTotals([
        coin("topup", 1000),
        coin("withdraw_request", -500),
        coin("withdraw_refund", 500),
      ]),
    ).toEqual({
      credited: 1500,
      debited: 500,
      deposits: 1000,
      holds: 500,
      refunds: 500,
      net: 1000,
      movement: 2000,
    });
  });
  it("includes admin-approved deposits and excludes them from bonus records", () => {
    expect(transactionInTab(coin("request", 500), "topup")).toBe(true);
    expect(transactionInTab(coin("request", 500), "bonus")).toBe(false);
    expect(transactionInTab(coin("withdraw_refund", 500), "withdraw")).toBe(true);
    expect(transactionInTab(coin("admin", 500), "bonus")).toBe(false);
  });
});

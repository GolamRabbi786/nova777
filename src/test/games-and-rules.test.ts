import { describe, expect, it } from "vitest";
import { filterGames, type Game } from "@/lib/game-types";
import { COIN_LIMITS, isValidPhone, phoneToEmail } from "@/lib/brand";

const games: Game[] = [
  { id: "1", title: "Big Bass", provider: "Pragmatic", category: "Pragmatic", thumbnail: null, gameType: "slot" },
  { id: "2", title: "Aviator", provider: "Spribe", category: "Spribe", thumbnail: null, gameType: "crash" },
  { id: "3", title: "Roulette", provider: "Iconic21", category: "Iconic21", thumbnail: null, gameType: "live" },
];

describe("game filtering", () => {
  it("returns only crash games for the crash tab", () => {
    expect(filterGames(games, { gameType: "crash" }).items.map((g) => g.id)).toEqual(["2"]);
  });
  it("search ignores spaces and case", () => {
    expect(filterGames(games, { q: "bigbass" }).items.map((g) => g.id)).toEqual(["1"]);
  });
});

describe("account rules", () => {
  it("free coin top-up range is 100 to 25,000", () => {
    expect(COIN_LIMITS).toEqual({ min: 100, max: 25000 });
  });
  it("phone login accepts digits only", () => {
    expect(isValidPhone("01980254353")).toBe(true);
    expect(isValidPhone("0198-025")).toBe(false);
    expect(phoneToEmail("01980254353")).toBe("01980254353@player.nova777.app");
  });
});

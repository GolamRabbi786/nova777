import { describe, expect, it } from "vitest";
import { authParts, fillTemplate, getPath, joinUrl } from "@/lib/custom-api";
import { filterGames, makeGameKey, parseGameKey, toGameType, type Game } from "@/lib/game-types";

describe("game keys across APIs", () => {
  it("BigBang keeps plain numeric ids so old favourites still open", () => {
    expect(makeGameKey("bigbang", 1234)).toBe("1234");
    expect(parseGameKey("1234")).toEqual({ source: "bigbang", rawId: "1234" });
  });
  it("other APIs are prefixed with their short name", () => {
    expect(makeGameKey("stargames", "abc-9")).toBe("stargames:abc-9");
    expect(parseGameKey("stargames:abc-9")).toEqual({ source: "stargames", rawId: "abc-9" });
  });
  it("rejects malformed keys", () => {
    expect(parseGameKey("")).toBeNull();
    expect(parseGameKey("abc")).toBeNull();
    expect(parseGameKey("Bad Slug:1")).toBeNull();
  });
});

describe("custom API mapping", () => {
  it("reads nested list paths", () => {
    const reply = { data: { games: [{ id: 7, meta: { title: "Fire" } }] } };
    expect(getPath(reply, "data.games.0.meta.title")).toBe("Fire");
    expect(getPath([1, 2], "")).toEqual([1, 2]);
  });
  it("fills launch placeholders and keeps numeric game ids numeric", () => {
    const body = fillTemplate({ game_id: "{{game_id}}", lang: "{{language}}", demo: true }, { game_id: "42", language: "bn" });
    expect(body).toEqual({ game_id: 42, lang: "bn", demo: true });
    expect(fillTemplate("/games/{{game_id}}/launch", { game_id: "x1" })).toBe("/games/x1/launch");
  });
  it("sends the key the way the admin chose", () => {
    expect(authParts({ auth_type: "bearer", auth_name: "", apiKey: "k" }).headers).toEqual({ Authorization: "Bearer k" });
    expect(authParts({ auth_type: "header", auth_name: "X-Token", apiKey: "k" }).headers).toEqual({ "X-Token": "k" });
    expect(authParts({ auth_type: "query", auth_name: "key", apiKey: "k" }).query).toEqual({ key: "k" });
    expect(authParts({ auth_type: "none", auth_name: "", apiKey: "k" })).toEqual({ headers: {}, query: {} });
    expect(joinUrl("https://a.com/v1/", "/games", { key: "k" })).toBe("https://a.com/v1/games?key=k");
  });
  it("maps provider type labels to lobby tabs", () => {
    expect(toGameType("Live Casino")).toBe("live");
    expect(toGameType("crash")).toBe("crash");
    expect(toGameType("video-slots")).toBe("slot");
  });
});

describe("featured games", () => {
  it("featured games come first in the hot list", () => {
    const games: Game[] = [
      { id: "1", title: "A", provider: "Pragmatic", category: "Pragmatic", thumbnail: null, gameType: "slot" },
      { id: "s:2", title: "B", provider: "Other", category: "Other", thumbnail: null, gameType: "slot", featured: true },
    ];
    expect(filterGames(games, { section: "hot" }).items[0]!.id).toBe("s:2");
  });
});

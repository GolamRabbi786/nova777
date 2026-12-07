import { describe, expect, it } from "vitest";
import type { Provider } from "@/lib/game-types";
import { applyProviderSettings, isProviderHidden, type ProviderSetting } from "@/lib/provider-settings";

const providers: Provider[] = [
  { slug: "Pragmatic", name: "Pragmatic Play", logo: "https://cdn.example/pragmatic.png", games: 20 },
  { slug: "JILI", name: "JILI", logo: null, games: 10 },
];

function setting(overrides: Partial<ProviderSetting> = {}): ProviderSetting {
  return { logo_url: null, hidden: false, featured: false, sort_order: 0, ...overrides };
}

describe("provider catalog controls", () => {
  it("removes a hidden provider from public lists but keeps it for admins", () => {
    const settings = new Map([["JILI", setting({ hidden: true })]]);
    expect(applyProviderSettings(providers, settings).map((p) => p.slug)).toEqual(["Pragmatic"]);
    expect(applyProviderSettings(providers, settings, true).map((p) => p.slug)).toHaveLength(2);
    expect(isProviderHidden(settings, "JILI")).toBe(true);
    expect(isProviderHidden(settings, "Pragmatic")).toBe(false);
  });

  it("uses the admin logo override and puts featured providers first", () => {
    const settings = new Map([
      ["Pragmatic", setting({ sort_order: -5 })],
      ["JILI", setting({ featured: true, logo_url: "https://cdn.example/jili.png" })],
    ]);
    const result = applyProviderSettings(providers, settings);
    expect(result[0]?.slug).toBe("JILI");
    expect(result[0]?.logo).toBe("https://cdn.example/jili.png");
    expect(result[0]?.logoOverride).toBe("https://cdn.example/jili.png");
  });

  it("merges duplicate provider slugs and retains a real API logo", () => {
    const duplicate = { slug: "JILI", name: "JILI", logo: "https://cdn.example/jili-api.png", games: 5 };
    const result = applyProviderSettings([...providers, duplicate], new Map());
    expect(result.find((p) => p.slug === "JILI")).toMatchObject({ games: 15, logo: "https://cdn.example/jili-api.png" });
  });

  it("uses display order before game count when providers are not featured", () => {
    const settings = new Map([["JILI", setting({ sort_order: -1 })]]);
    expect(applyProviderSettings(providers, settings)[0]?.slug).toBe("JILI");
  });
});

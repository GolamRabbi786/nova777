import type { Provider } from "./game-types";

export type ProviderSetting = {
  logo_url: string | null;
  hidden: boolean;
  featured: boolean;
  sort_order: number;
};

/** Merge duplicate provider slugs across APIs, then apply the admin's presentation rules. */
export function applyProviderSettings(
  providers: Provider[],
  settings: ReadonlyMap<string, ProviderSetting>,
  includeHidden = false,
): Provider[] {
  const merged = new Map<string, Provider>();
  for (const provider of providers) {
    const current = merged.get(provider.slug);
    merged.set(provider.slug, {
      ...provider,
      logo: current?.logo ?? provider.logo,
      games: (current?.games ?? 0) + provider.games,
    });
  }

  return [...merged.values()]
    .map((provider) => {
      const setting = settings.get(provider.slug);
      return {
        ...provider,
        logo: setting?.logo_url || provider.logo,
        logoOverride: setting?.logo_url ?? null,
        hidden: setting?.hidden ?? false,
        featured: setting?.featured ?? false,
        sortOrder: setting?.sort_order ?? 0,
      };
    })
    .filter((provider) => includeHidden || !provider.hidden)
    .sort(
      (a, b) =>
        Number(!!b.featured) - Number(!!a.featured) ||
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
        b.games - a.games ||
        a.name.localeCompare(b.name),
    );
}

export function isProviderHidden(
  settings: ReadonlyMap<string, ProviderSetting>,
  providerSlug: string,
): boolean {
  return settings.get(providerSlug)?.hidden ?? false;
}

// Change the site name here; every page reads it from this file.
export const BRAND = {
  name: "Nova777",
  short: "N7",
  tagline: "Play 3,800+ slots, live tables and crash games with free virtual coins.",
};

export const COIN_LIMITS = { min: 100, max: 25000 };
export const QUICK_AMOUNTS = [100, 400, 500, 1000, 3000, 5000, 10000, 25000];

export function formatCoins(n: number | string | null | undefined): string {
  const v = Number(n ?? 0);
  return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Phone numbers are the login name; the auth system needs an email, so we derive one. */
export function phoneToEmail(phone: string): string {
  return `${phone.trim()}@player.nova777.app`;
}

export function isValidPhone(phone: string): boolean {
  return /^\d{8,15}$/.test(phone.trim());
}

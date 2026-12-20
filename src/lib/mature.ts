import type { Anime } from "@/types/anime";

// The admin's content switch controls all age-restricted titles.
type Rated = Pick<Anime, "rating" | "genres">;

const has = (a: Rated, ...names: string[]) =>
  (a.genres || []).some((g) => names.includes(g.toLowerCase()));

export function isExplicit(a: Rated): boolean {
  return /^rx/i.test(a.rating || "") || has(a, "hentai", "erotica");
}

export function isMature(a: Rated): boolean {
  return /^r\+/i.test(a.rating || "") || has(a, "ecchi");
}

export function allowAnime(a: Rated, adultAllowed: boolean): boolean {
  return adultAllowed || (!isExplicit(a) && !isMature(a));
}
